import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function Page() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: wallets } = await supabase
    .from("pfb_package_wallets")
    .select("id, modality, available_credits, reserved_credits, consumed_credits, total_credits, valid_until, status, pfb_packages(name)")
    .eq("buyer_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Carteiras</h1>
        <p className="mt-1 text-sm text-muted">Cada compra gera a própria carteira.</p>
      </header>
      {(wallets ?? []).map((wallet) => {
        const pack = Array.isArray(wallet.pfb_packages) ? wallet.pfb_packages[0] : wallet.pfb_packages;
        return (
          <section key={wallet.id} className="rounded-[24px] border border-white/10 bg-card p-5">
            <h2 className="font-semibold">{pack?.name ?? wallet.modality}</h2>
            <p className="mt-2 text-sm text-muted">
              {wallet.available_credits} livres · {wallet.reserved_credits} reservados · {wallet.consumed_credits} usados
            </p>
            <p className="mt-1 text-xs text-muted">
              Validade {formatDate(wallet.valid_until)} · {wallet.status}
            </p>
          </section>
        );
      })}
      {(wallets ?? []).length === 0 ? (
        <p className="text-sm text-muted">Nenhuma carteira ativa. O crédito aparece depois da confirmação do Pix.</p>
      ) : null}
    </div>
  );
}
