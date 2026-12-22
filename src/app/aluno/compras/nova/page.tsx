import Link from "next/link";
import { Suspense } from "react";
import { StartPurchaseForm } from "@/components/aluno/start-purchase-form";
import {
  getPackage,
  mapPublicPackages,
  packages as fallbackPackages,
  trainingRules,
  type CatalogPackage,
} from "@/lib/catalog";
import { formatBrl } from "@/lib/format";
import { listPublicPackages } from "@/lib/queries/packages";

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ pacote?: string; erro?: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-4 py-6 text-sm text-muted">Carregando…</p>}>
      <NovaCompraContent searchParams={searchParams} />
    </Suspense>
  );
}

async function NovaCompraContent({
  searchParams,
}: {
  searchParams: Promise<{ pacote?: string; erro?: string }>;
}) {
  const { pacote, erro } = await searchParams;
  let catalog: CatalogPackage[] = [...fallbackPackages];
  try {
    catalog = mapPublicPackages(await listPublicPackages());
  } catch {
    // Mantém o catálogo local se o banco não responder.
  }

  const selected = pacote ? getPackage(pacote) : undefined;
  const selectedFromCatalog = selected
    ? catalog.find((item) => item.slug === selected.slug) ?? selected
    : undefined;

  if (selectedFromCatalog) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
        <Link href="/aluno/compras/nova" className="text-sm text-muted hover:text-foreground">
          Escolher outro pacote
        </Link>
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">{selectedFromCatalog.name}</h1>
          <p className="mt-1 text-sm text-muted">{formatBrl(selectedFromCatalog.priceCents)}</p>
        </header>
        <section className="rounded-[24px] border border-white/10 bg-card p-5 text-sm text-muted">
          <p>{selectedFromCatalog.summary}</p>
          <p className="mt-2">
            {selectedFromCatalog.people} {selectedFromCatalog.people === 1 ? "pessoa" : "pessoas"} por sessão ·{" "}
            {trainingRules.sessionDurationMinutes} min · {trainingRules.validityMonths} meses
          </p>
          <p className="mt-3">
            A compra fica na sua conta. Depois do Pix, você informa o pagamento e o professor confirma.
          </p>
        </section>
        {erro ? (
          <p className="text-sm text-red-300">Não foi possível abrir a compra. Tente de novo.</p>
        ) : null}
        <StartPurchaseForm slug={selectedFromCatalog.slug} />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Nova compra</h1>
        <p className="mt-1 text-sm text-muted">Escolha o pacote. A compra fica vinculada à sua conta.</p>
      </header>
      {catalog.map((item) => (
        <section key={item.slug} className="rounded-[24px] border border-white/10 bg-card p-5">
          <h2 className="font-semibold">{item.name}</h2>
          <p className="mt-2 text-2xl font-semibold">{formatBrl(item.priceCents)}</p>
          <p className="mt-1 text-sm text-muted">{item.summary}</p>
          <Link
            href={`/aluno/compras/nova?pacote=${item.slug}`}
            className="mt-4 inline-flex h-12 items-center justify-center rounded-full bg-court px-5 text-sm font-semibold text-court-ink"
          >
            Contratar
          </Link>
        </section>
      ))}
    </div>
  );
}
