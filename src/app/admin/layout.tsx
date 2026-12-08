import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/app/shells";
import { adminCookieName, adminSessionToken } from "@/lib/admin-session";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function Layout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const token = adminSessionToken();
  if (!token || jar.get(adminCookieName)?.value !== token) {
    redirect("/entrar");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  const { data: isAdmin } = await supabase.rpc("pfb_is_admin");
  if (!isAdmin) redirect("/entrar");

  return <AdminShell>{children}</AdminShell>;
}
