import { redirect } from "next/navigation";
import { StudentAppShell } from "@/components/app/student-shell";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function Layout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  const { data: isAdmin } = await supabase.rpc("pfb_is_admin");
  if (isAdmin) redirect("/admin");

  const { data: profile } = await supabase
    .from("pfb_profiles")
    .select("full_name, phone")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <StudentAppShell name={profile?.full_name ?? "Aluno"}>
      {children}
    </StudentAppShell>
  );
}
