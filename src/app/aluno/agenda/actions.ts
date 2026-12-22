"use server";

import { redirect } from "next/navigation";
import { bookingErrorMessage, peopleByModality } from "@/lib/booking";
import { createClient } from "@/lib/supabase/server";

export type BookingRequestState = { error?: string } | null;

export async function requestBooking(
  _state: BookingRequestState,
  formData: FormData,
): Promise<BookingRequestState> {
  const walletId = String(formData.get("walletId") ?? "").trim();
  const localStart = String(formData.get("localStart") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  const names = formData
    .getAll("participant")
    .map((item) => String(item).trim())
    .filter(Boolean);

  if (!walletId || !localStart) {
    return { error: "Escolha a carteira, a data e a hora." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Faça login de novo." };

  const { data: wallet } = await supabase
    .from("pfb_package_wallets")
    .select("modality")
    .eq("id", walletId)
    .eq("buyer_id", user.id)
    .maybeSingle();

  if (!wallet) return { error: "Carteira não encontrada." };

  const needed = peopleByModality[wallet.modality as keyof typeof peopleByModality] ?? 1;
  if (names.length !== needed) {
    return { error: `Informe exatamente ${needed} participante${needed === 1 ? "" : "s"}.` };
  }

  const { data: bookingId, error } = await supabase.rpc("pfb_create_booking", {
    p_wallet_id: walletId,
    p_local_start: localStart.replace("T", " "),
    p_participant_names: names,
    p_notes: notes || null,
  });

  if (error || !bookingId) {
    return { error: bookingErrorMessage(error?.message) };
  }

  redirect(`/aluno/agenda/${bookingId}`);
}
