"use server";

import { revalidatePath } from "next/cache";
import { bookingErrorMessage } from "@/lib/booking";
import { createClient } from "@/lib/supabase/server";

export type AgendaActionState = { error?: string; ok?: string } | null;

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, error: "Faça login de novo." };

  const { data: isAdmin } = await supabase.rpc("pfb_is_admin");
  if (!isAdmin) return { supabase, error: "Só o professor pode fechar a agenda." };

  return { supabase, error: null };
}

export async function closeDay(
  _state: AgendaActionState,
  formData: FormData,
): Promise<AgendaActionState> {
  const day = String(formData.get("day") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    return { error: "Escolha o dia que deseja fechar." };
  }

  const auth = await requireAdmin();
  if (auth.error) return { error: auth.error };

  const { error } = await auth.supabase.rpc("pfb_close_day", {
    p_day: day,
    p_reason: reason || null,
  });
  if (error) return { error: bookingErrorMessage(error.message) };

  revalidatePath("/admin/agenda");
  revalidatePath("/aluno/agenda");
  revalidatePath("/aluno/agenda/nova");
  return { ok: "Dia fechado. Alunos não conseguem pedir aula nessa data." };
}

export async function openDay(formData: FormData) {
  const day = String(formData.get("day") ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return;

  const auth = await requireAdmin();
  if (auth.error) return;

  await auth.supabase.rpc("pfb_open_day", { p_day: day });
  revalidatePath("/admin/agenda");
  revalidatePath("/aluno/agenda");
  revalidatePath("/aluno/agenda/nova");
}
