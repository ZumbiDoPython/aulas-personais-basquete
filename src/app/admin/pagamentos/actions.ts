"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function confirmPayment(formData: FormData) {
  const paymentId = String(formData.get("paymentId") ?? "").trim();
  if (!paymentId) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data: isAdmin } = await supabase.rpc("pfb_is_admin");
  if (!isAdmin) return;

  const { error } = await supabase.rpc("pfb_confirm_payment", { p_payment_id: paymentId });
  if (error) return;
  revalidatePath("/admin/pagamentos");
  revalidatePath("/aluno");
  revalidatePath("/aluno/carteira");
  revalidatePath("/aluno/agenda");
  revalidatePath("/aluno/agenda/nova");
}
