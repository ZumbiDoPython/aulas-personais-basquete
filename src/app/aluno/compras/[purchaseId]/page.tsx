import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReportPaymentForm } from "@/components/aluno/report-payment-form";
import { formatBrl, formatWhen } from "@/lib/format";
import { formatPhoneDisplay } from "@/lib/phone";
import { createClient } from "@/lib/supabase/server";

const pixTypeLabel: Record<string, string> = {
  CPF: "CPF",
  CNPJ: "CNPJ",
  EMAIL: "E-mail",
  PHONE: "Telefone",
  RANDOM: "Chave aleatória",
};

const paymentLabel: Record<string, string> = {
  AWAITING_PAYMENT: "Aguardando Pix",
  PAYMENT_REPORTED: "Em análise",
  CONFIRMED: "Confirmado",
  REJECTED: "Rejeitado",
  CANCELLED: "Cancelado",
};

export default function Page({ params }: { params: Promise<{ purchaseId: string }> }) {
  return (
    <Suspense fallback={<p className="px-4 py-6 text-sm text-muted">Carregando…</p>}>
      <PurchaseDetails params={params} />
    </Suspense>
  );
}

async function PurchaseDetails({ params }: { params: Promise<{ purchaseId: string }> }) {
  const { purchaseId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: purchase } = await supabase
    .from("pfb_purchases")
    .select(
      "id, package_name, price_cents, credit_quantity, created_at, coach_id, pfb_payments(id, status, reported_at, rejection_reason)",
    )
    .eq("id", purchaseId)
    .eq("buyer_id", user.id)
    .maybeSingle();

  if (!purchase) notFound();

  const payment = Array.isArray(purchase.pfb_payments)
    ? purchase.pfb_payments[0]
    : purchase.pfb_payments;

  if (!payment) notFound();

  const status = payment.status ?? "AWAITING_PAYMENT";
  const canReport = status === "AWAITING_PAYMENT" || status === "REJECTED";

  const { data: settings } = await supabase
    .from("pfb_business_settings")
    .select("pix_holder_name, pix_key_type, pix_key, bank_name, pix_instructions")
    .eq("coach_id", purchase.coach_id)
    .maybeSingle();

  const { data: receipt } = await supabase
    .from("pfb_payment_receipts")
    .select("original_name, uploaded_at")
    .eq("payment_id", payment.id)
    .eq("is_current", true)
    .maybeSingle();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
      <Link href="/aluno/compras" className="text-sm text-muted hover:text-foreground">
        Voltar às compras
      </Link>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{purchase.package_name}</h1>
        <p className="mt-1 text-sm text-muted">{formatBrl(purchase.price_cents)}</p>
      </header>
      <span className="inline-flex w-fit rounded-full bg-white/8 px-2.5 py-1 text-xs text-zinc-300">
        {paymentLabel[status] ?? status}
      </span>
      {payment.rejection_reason ? (
        <section className="rounded-[24px] border border-red-400/30 bg-card p-5">
          <p className="text-sm font-semibold text-red-300">Pagamento rejeitado</p>
          <p className="mt-1 text-sm text-muted">{payment.rejection_reason}</p>
          <p className="mt-2 text-xs text-muted">Você pode enviar outro comprovante.</p>
        </section>
      ) : null}
      <section className="rounded-[24px] border border-white/10 bg-card p-5">
        <h2 className="font-semibold">Pix do professor</h2>
        <dl className="mt-3 grid gap-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Titular</dt>
            <dd>{settings?.pix_holder_name || "—"}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Tipo</dt>
            <dd>{settings?.pix_key_type ? pixTypeLabel[settings.pix_key_type] ?? settings.pix_key_type : "—"}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Chave</dt>
            <dd className="break-all">
              {settings?.pix_key
                ? settings.pix_key_type === "PHONE"
                  ? formatPhoneDisplay(settings.pix_key)
                  : settings.pix_key
                : "—"}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Banco</dt>
            <dd>{settings?.bank_name || "—"}</dd>
          </div>
        </dl>
        {settings?.pix_instructions ? (
          <p className="mt-3 text-sm text-muted">{settings.pix_instructions}</p>
        ) : null}
        <p className="mt-3 text-xs text-muted">
          Pedido em {formatWhen(purchase.created_at)}. Depois da confirmação, entram{" "}
          {purchase.credit_quantity} créditos.
        </p>
      </section>
      <ReportPaymentForm
        paymentId={payment.id}
        purchaseId={purchase.id}
        canReport={canReport}
        receiptName={receipt?.original_name}
        reportedAt={payment.reported_at ? formatWhen(payment.reported_at) : null}
      />
    </div>
  );
}
