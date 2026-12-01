import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Local Synthetic Demo runs only when the server has no Lovable Cloud connection at all. */
export function isLocalDemo() {
  return !process.env["SUPABASE_URL"] || !process.env["SUPABASE_PUBLISHABLE_KEY"];
}

/** Privileged writer: Cloud's server-only client, or the isolated in-memory demo store locally. */
export async function privilegedClient(): Promise<SupabaseClient<Database>> {
  if (isLocalDemo()) {
    const { createLocalDemoClient } = await import("@/lib/local-demo/memory-client.server");
    return createLocalDemoClient() as unknown as SupabaseClient<Database>;
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as SupabaseClient<Database>;
}
