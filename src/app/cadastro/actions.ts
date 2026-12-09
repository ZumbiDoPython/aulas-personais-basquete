"use server";

import { redirect } from "next/navigation";
import { normalizePhone } from "@/lib/phone";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type CadastroState = { error?: string } | null;

const slugToModality = {
  individual: "INDIVIDUAL",
  dupla: "DUO",
  trio: "TRIO",
} as const;

export async function registerStudent(_state: CadastroState, formData: FormData): Promise<CadastroState> {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const phoneRaw = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const packageSlug = String(formData.get("packageSlug") ?? "").trim();
  const phone = normalizePhone(phoneRaw);

  if (fullName.length < 3) return { error: "Informe seu nome completo." };
  if (!phone) return { error: "Informe um telefone válido com DDD." };
  if (!email.includes("@")) return { error: "Informe um e-mail válido." };
  if (password.length < 8) return { error: "A senha precisa ter pelo menos 8 caracteres." };

  const admin = createAdminClient();
  const { data: existingPhone } = await admin
    .from("pfb_profiles")
    .select("id")
    .eq("phone", phone)
    .maybeSingle();
  if (existingPhone) {
    return { error: "Esse telefone já está cadastrado. Entre com sua conta." };
  }

  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, phone },
  });
  if (created.error || !created.data.user) {
    const message = created.error?.message ?? "";
    if (message.toLowerCase().includes("already")) {
      return { error: "Esse e-mail já tem conta. Entre para continuar." };
    }
    return { error: "Não foi possível criar a conta. Tente de novo." };
  }

  const userId = created.data.user.id;
  await admin.from("pfb_profiles").upsert({
    id: userId,
    full_name: fullName,
    phone,
  });

  const supabase = await createClient();
  const signed = await supabase.auth.signInWithPassword({ email, password });
  if (signed.error) {
    return { error: "Conta criada, mas o login automático falhou. Entre em /entrar." };
  }

  const modality = slugToModality[packageSlug as keyof typeof slugToModality];
  if (!modality) {
    redirect("/aluno");
  }

  const { data: pack } = await supabase
    .from("pfb_packages_public")
    .select("id")
    .eq("modality", modality)
    .order("sort_order", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!pack) redirect("/aluno");

  const { data: purchaseId, error: purchaseError } = await supabase.rpc("pfb_create_purchase", {
    p_package_id: pack.id,
  });
  if (purchaseError || !purchaseId) {
    redirect("/aluno");
  }

  redirect(`/aluno/compras/${purchaseId}`);
}
