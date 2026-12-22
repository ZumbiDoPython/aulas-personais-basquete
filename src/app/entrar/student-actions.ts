"use server";

import { redirect } from "next/navigation";
import { getPackage } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";

export type StudentLoginState = { error?: string } | null;

export async function loginStudent(_state: StudentLoginState, formData: FormData): Promise<StudentLoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Informe e-mail e senha." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "E-mail ou senha incorretos." };

  const { data: isAdmin } = await supabase.rpc("pfb_is_admin");
  if (isAdmin) redirect("/admin");

  const selected = getPackage(String(formData.get("packageSlug") ?? "").trim());
  redirect(selected ? `/aluno/compras/nova?pacote=${selected.slug}` : "/aluno");
}

export async function logoutStudent() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/entrar");
}
