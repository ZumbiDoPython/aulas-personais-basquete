"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getPackage } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";

export type ReportPaymentState = { error?: string; ok?: boolean } | null;

const allowedMime = new Set(["application/pdf", "image/jpeg", "image/png"]);

const slugToModality = {
  individual: "INDIVIDUAL",
  dupla: "DUO",
  trio: "TRIO",
} as const;

export async function startPurchase(formData: FormData) {
  const slug = String(formData.get("slug") ?? "").trim();
  const selected = getPackage(slug);
  if (!selected) redirect("/aluno/compras/nova");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/cadastro?pacote=${selected.slug}`);

  const { data: isAdmin } = await supabase.rpc("pfb_is_admin");
  if (isAdmin) redirect("/admin");

  const modality = slugToModality[selected.slug];
  const { data: pack } = await supabase
    .from("pfb_packages_public")
    .select("id")
    .eq("modality", modality)
    .order("sort_order", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!pack) redirect("/aluno/compras/nova");

  const { data: purchaseId, error } = await supabase.rpc("pfb_create_purchase", {
    p_package_id: pack.id,
  });

  if (error || !purchaseId) {
    redirect("/aluno/compras/nova?erro=1");
  }

  redirect(`/aluno/compras/${purchaseId}`);
}

export async function reportPayment(
  _state: ReportPaymentState,
  formData: FormData,
): Promise<ReportPaymentState> {
  const paymentId = String(formData.get("paymentId") ?? "");
  const purchaseId = String(formData.get("purchaseId") ?? "");
  const file = formData.get("receipt");

  if (!paymentId || !purchaseId) {
    return { error: "Pagamento não encontrado." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Faça login de novo." };

  let storagePath: string | null = null;
  let originalName: string | null = null;
  let mimeType: string | null = null;
  let sizeBytes: number | null = null;

  if (file instanceof File && file.size > 0) {
    if (!allowedMime.has(file.type)) {
      return { error: "Envie PDF, JPG ou PNG." };
    }
    if (file.size > 5 * 1024 * 1024) {
      return { error: "O comprovante pode ter no máximo 5 MB." };
    }

    const extension =
      file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : "jpg";
    storagePath = `${user.id}/${purchaseId}/${crypto.randomUUID()}.${extension}`;
    originalName = file.name || `comprovante.${extension}`;
    mimeType = file.type;
    sizeBytes = file.size;

    const bytes = Buffer.from(await file.arrayBuffer());
    const { error: uploadError } = await supabase.storage
      .from("pfb-payment-receipts")
      .upload(storagePath, bytes, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return { error: "Não foi possível enviar o comprovante. Tente de novo." };
    }
  }

  const { error } = await supabase.rpc("pfb_report_payment", {
    p_payment_id: paymentId,
    p_storage_path: storagePath,
    p_original_name: originalName,
    p_mime_type: mimeType,
    p_size_bytes: sizeBytes,
  });

  if (error) {
    return { error: "Não foi possível informar o pagamento. Confira o status da compra." };
  }

  revalidatePath(`/aluno/compras/${purchaseId}`);
  revalidatePath("/aluno/compras");
  revalidatePath("/aluno");
  return { ok: true };
}
