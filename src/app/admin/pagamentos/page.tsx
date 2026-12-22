import { confirmPayment } from "@/app/admin/pagamentos/actions";
import { formatBrl, formatWhen } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const paymentLabel: Record<string, string> = {
  AWAITING_PAYMENT: "Aguardando Pix",
  PAYMENT_REPORTED: "Em análise",
  CONFIRMED: "Confirmado",
  REJECTED: "Rejeitado",
  CANCELLED: "Cancelado",
};

export default async function Page() {
  const supabase = await createClient();
  const { data: payments } = await supabase
    .from("pfb_payments")
    .select("id, status, reported_at, pfb_purchases(package_name, price_cents, buyer_id, created_at)")
    .order("reported_at", { ascending: false, nullsFirst: false });

  const buyerIds = [
    ...new Set(
      (payments ?? [])
        .map((payment) => {
          const purchase = Array.isArray(payment.pfb_purchases)
            ? payment.pfb_purchases[0]
            : payment.pfb_purchases;
          return purchase?.buyer_id;
        })
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const { data: profiles } = buyerIds.length
    ? await supabase.from("pfb_profiles").select("id, full_name, phone").in("id", buyerIds)
    : { data: [] };
  const profileById = new Map((profiles ?? []).map((item) => [item.id, item]));

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Pagamentos</h1>
        <p className="mt-1 text-sm text-muted">
          Confirme o Pix para liberar os créditos. Sem crédito, o aluno não pede aula.
        </p>
      </header>
      {(payments ?? []).map((payment) => {
        const purchase = Array.isArray(payment.pfb_purchases)
          ? payment.pfb_purchases[0]
          : payment.pfb_purchases;
        const profile = purchase ? profileById.get(purchase.buyer_id) : undefined;
        return (
          <article key={payment.id} className="rounded-[24px] border border-white/10 bg-card p-5">
            <p className="font-semibold">{purchase?.package_name ?? "Pacote"}</p>
            <p className="mt-1 text-sm text-muted">
              {profile?.full_name ?? "Aluno"} · {formatBrl(purchase?.price_cents ?? 0)}
            </p>
            <p className="mt-1 text-xs text-muted">
              {paymentLabel[payment.status] ?? payment.status}
              {payment.reported_at ? ` · informado em ${formatWhen(payment.reported_at)}` : ""}
            </p>
            {payment.status === "PAYMENT_REPORTED" ? (
              <form action={confirmPayment} className="mt-4">
                <input type="hidden" name="paymentId" value={payment.id} />
                <button
                  type="submit"
                  className="inline-flex h-12 items-center justify-center rounded-full bg-court px-5 text-sm font-semibold text-court-ink"
                >
                  Confirmar Pix
                </button>
              </form>
            ) : null}
          </article>
        );
      })}
      {(payments ?? []).length === 0 ? (
        <p className="text-sm text-muted">Nenhum pagamento ainda.</p>
      ) : null}
    </div>
  );
}
