import Link from "next/link";
import { formatBrl } from "@/lib/format";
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

  const { data: profile } = await supabase
    .from("pfb_profiles")
    .select("full_name, phone")
    .eq("id", user.id)
    .maybeSingle();

  const { data: purchases } = await supabase
    .from("pfb_purchases")
    .select("id, package_name, price_cents, created_at, pfb_payments(status)")
    .eq("buyer_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const firstName = profile?.full_name?.split(" ")[0] ?? "Olá";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Olá, {firstName}</h1>
        <p className="mt-1 text-sm text-muted">
          Conta vinculada ao telefone {profile?.phone || "não informado"}.
        </p>
      </header>

      <section className="rounded-[24px] border border-white/10 bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">Suas compras</h2>
          <Link href="/aluno/compras" className="text-sm text-court">
            Ver todas
          </Link>
        </div>
        <div className="mt-3 grid gap-3">
          {(purchases ?? []).map((purchase) => {
            const payment = Array.isArray(purchase.pfb_payments)
              ? purchase.pfb_payments[0]
              : purchase.pfb_payments;
            return (
              <Link key={purchase.id} href={`/aluno/compras/${purchase.id}`} className="flex items-center justify-between gap-3 text-sm">
                <span>
                  {purchase.package_name} · {formatBrl(purchase.price_cents)}
                </span>
                <span className="text-muted">{paymentLabel[payment?.status ?? ""] ?? payment?.status ?? "—"}</span>
              </Link>
            );
          })}
          {(purchases ?? []).length === 0 ? (
            <p className="text-sm text-muted">Nenhuma compra ainda.</p>
          ) : null}
        </div>
      </section>

      <Link
        href="/aluno/compras/nova"
        className="inline-flex h-12 items-center justify-center rounded-full bg-court px-5 text-sm font-semibold text-court-ink"
      >
        Contratar pacote
      </Link>
    </div>
  );
}
