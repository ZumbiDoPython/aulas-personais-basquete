"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminCookieName, adminSessionToken, checkProfessor } from "@/lib/admin-session";
import { professorEmail } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error?: string } | null;

export async function loginProfessor(_state: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const result = checkProfessor(username, password);

  if (result === "missing") {
    return { error: "O acesso do professor ainda não foi configurado neste ambiente." };
  }
  if (result !== "ok") {
    return { error: "Usuário ou senha incorretos." };
  }

  const token = adminSessionToken();
  if (!token) {
    return { error: "O acesso do professor ainda não foi configurado neste ambiente." };
  }

  const supabase = await createClient();
  const email = professorEmail();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: "Não foi possível abrir a sessão do professor no banco." };
  }

  const jar = await cookies();
  jar.set(adminCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/admin");
}

export async function logoutProfessor() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const jar = await cookies();
  jar.delete(adminCookieName);
  redirect("/entrar");
}
