import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { DEMO_MODE, DEMO_USER } from "./demo-mode";

function apikeyFetch(key: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(init?.headers);
    if (headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  };
}

/**
 * Resolves who is acting. A valid signed-in session is always honoured (RLS applies).
 * Without one, demo mode acts as the synthetic demo user through the server-only client;
 * with AUTH_REQUIRED = true, unauthenticated calls are rejected exactly as before.
 */
export const requireActor = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const { isLocalDemo, privilegedClient } = await import("./backend.server");
  // No Cloud connection: isolated, nonpersistent synthetic demo store. It never reaches Cloud data.
  if (isLocalDemo()) return next({ context: { supabase: await privilegedClient(), userId: DEMO_USER.id as string, demo: true, local: true } });
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const auth = getRequest()?.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (token.split(".").length === 3) {
    const supabase = createClient<Database>(url, key, {
      global: { fetch: apikeyFetch(key), headers: { Authorization: `Bearer ${token}` } },
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.auth.getClaims(token);
    if (!error && data?.claims?.sub) return next({ context: { supabase: supabase as SupabaseClient<Database>, userId: data.claims.sub, demo: false, local: false } });
    if (!DEMO_MODE) throw new Error("Unauthorized: Invalid token");
  }
  if (!DEMO_MODE) throw new Error("Unauthorized: No authorization header provided");
  return next({ context: { supabase: await privilegedClient(), userId: DEMO_USER.id as string, demo: true, local: false } });
});
