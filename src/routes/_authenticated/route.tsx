import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AUTH_REQUIRED } from "@/lib/access/demo-mode";
import { HAS_CLOUD_ENV } from "@/lib/access/cloud-env";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    // Demo mode skips the sign-in gate; set AUTH_REQUIRED = true to restore it.
    if (!AUTH_REQUIRED || !HAS_CLOUD_ENV) return;
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: () => <Outlet />,
});
