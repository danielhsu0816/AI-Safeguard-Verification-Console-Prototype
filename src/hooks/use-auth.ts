import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AUTH_REQUIRED as AUTH_FLAG, DEMO_USER } from "@/lib/access/demo-mode";
import { HAS_CLOUD_ENV } from "@/lib/access/cloud-env";

const AUTH_REQUIRED = AUTH_FLAG && HAS_CLOUD_ENV;

export function useAuth() {
  const identity = useQuery({ queryKey: ["identity"], enabled: AUTH_REQUIRED, queryFn: async () => { const { data } = await supabase.auth.getUser(); return data.user; }, staleTime: 60000 });
  const user = identity.data ?? null;
  const roles = useQuery({
    queryKey: ["my_roles", user?.id], enabled: AUTH_REQUIRED && !!user,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
      if (error) throw error;
      return (data ?? []).map((r) => r.role);
    },
  });
  if (!AUTH_REQUIRED) {
    return { user: { id: DEMO_USER.id, email: DEMO_USER.email }, roles: DEMO_USER.roles, isAdmin: true, isReviewer: true, isDemo: true };
  }
  const r = roles.data ?? [];
  return { user, roles: r, isAdmin: r.includes("admin"), isReviewer: r.includes("reviewer") || r.includes("admin"), isDemo: false };
}
