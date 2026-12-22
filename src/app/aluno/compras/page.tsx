import Link from "next/link";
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
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: purchases } = await supabase
    .from("pfb_purchases")
    .select("id, package_name, price_cents, created_at, pfb_payments(status)")
    .eq("buyer_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Compras</h1>
        <p className="mt-1 text-sm text-muted">O crédito só aparece depois da confirmação do Pix.</p>
        <Link
          href="/aluno/compras/nova"
          className="mt-4 inline-flex h-12 items-center justify-center rounded-full bg-court px-5 text-sm font-semibold text-court-ink"
        >
          Nova compra
        </Link>
      </header>
      {(purchases ?? []).map((purchase) => {
        const payment = Array.isArray(purchase.pfb_payments)
          ? purchase.pfb_payments[0]
          : purchase.pfb_payments;
        const status = payment?.status ?? "AWAITING_PAYMENT";
        return (
          <Link key={purchase.id} href={`/aluno/compras/${purchase.id}`} className="block rounded-[24px] border border-white/10 bg-card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">{purchase.package_name}</h2>
                <p className="mt-1 text-sm text-muted">{formatBrl(purchase.price_cents)}</p>
                <p className="mt-1 text-xs text-muted">{formatWhen(purchase.created_at)}</p>
              </div>
              <span className="rounded-full bg-white/8 px-2.5 py-1 text-xs text-zinc-300">
                {paymentLabel[status] ?? status}
              </span>
            </div>
          </Link>
        );
      })}
      {(purchases ?? []).length === 0 ? (
        <p className="text-sm text-muted">Nenhuma compra ainda.</p>
      ) : null}
    </div>
  );
}
