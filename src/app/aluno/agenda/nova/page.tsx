import Link from "next/link";
import { BookingRequestForm } from "@/components/aluno/booking-request-form";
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
    .select("id, modality, available_credits, valid_until, status")
    .eq("buyer_id", user.id)
    .eq("status", "ACTIVE")
    .gt("available_credits", 0)
    .order("created_at", { ascending: false });

  const { data: closedDays } = await supabase.rpc("pfb_closed_days");

  const options = (wallets ?? []).map((wallet) => {
    const modalityLabel =
      wallet.modality === "DUO" ? "Dupla" : wallet.modality === "TRIO" ? "Trio" : "Individual";
    return {
      id: wallet.id,
      modality: wallet.modality as "INDIVIDUAL" | "DUO" | "TRIO",
      label: `Pacote ${modalityLabel} · ${wallet.available_credits} livres · até ${formatDate(String(wallet.valid_until).slice(0, 10))}`,
    };
  });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
      <Link href="/aluno/agenda" className="text-sm text-muted hover:text-foreground">
        Voltar à agenda
      </Link>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Pedir horário</h1>
        <p className="mt-1 text-sm text-muted">
          Escolha dia e hora. Nos dias fechados pelo professor o pedido não é aceito.
        </p>
      </header>
      <BookingRequestForm
        wallets={options}
        closedDays={(closedDays ?? []).map((item: { day: string }) => String(item.day).slice(0, 10))}
      />
    </div>
  );
}
