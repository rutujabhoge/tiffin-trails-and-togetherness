import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { checkTiffinAdmin } from "@/lib/tiffinhub-admin.functions";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const isAdmin = await checkTiffinAdmin();
    if (!isAdmin) throw redirect({ to: "/" });
    return { staffEmail: data.user.email ?? "" };
  },
  component: () => <Outlet />,
});