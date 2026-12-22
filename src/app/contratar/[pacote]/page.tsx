import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { SiteFrame } from "@/components/landing/site-chrome";
import { getPackage, packages, trainingRules } from "@/lib/catalog";
import { formatBrl } from "@/lib/format";
import { getStudentSession } from "@/lib/session";

export function generateStaticParams() {
  return packages.map((item) => ({ pacote: item.slug }));
}

export default function ContratarPage(props: PageProps<"/contratar/[pacote]">) {
  return (
    <SiteFrame>
      <Suspense fallback={<ContratarFallback />}>
        <ContratarDetails params={props.params} />
      </Suspense>
    </SiteFrame>
  );
}

function ContratarFallback() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-14">
      <p className="text-sm text-muted">Carregando pacote…</p>
    </section>
  );
}

async function ContratarDetails({
  params,
}: {
  params: PageProps<"/contratar/[pacote]">["params"];
}) {
  const { pacote } = await params;
  const selected = getPackage(pacote);

  if (!selected) {
    notFound();
  }

  const session = await getStudentSession();
  if (session?.isAdmin) redirect("/admin");
  if (session) redirect(`/aluno/compras/nova?pacote=${selected.slug}`);

  return (
    <section className="mx-auto grid max-w-3xl gap-8 px-5 py-14">
      <div>
        <p className="text-xs font-semibold tracking-[0.22em] text-court">CONTRATAÇÃO</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">{selected.name}</h1>
        <p className="mt-4 text-4xl font-semibold">{formatBrl(selected.priceCents)}</p>
        <p className="mt-3 text-muted">{selected.summary}</p>
      </div>
      <dl className="grid gap-4 rounded-[24px] border border-white/10 bg-card p-6 text-sm md:grid-cols-3">
        <div>
          <dt className="text-muted">Pessoas na sessão</dt>
          <dd className="mt-1 text-lg font-semibold">{selected.people}</dd>
        </div>
        <div>
          <dt className="text-muted">Duração</dt>
          <dd className="mt-1 text-lg font-semibold">
            {trainingRules.sessionDurationMinutes} min
          </dd>
        </div>
        <div>
          <dt className="text-muted">Validade</dt>
          <dd className="mt-1 text-lg font-semibold">
            {trainingRules.validityMonths} meses
          </dd>
        </div>
      </dl>
      <div className="rounded-[24px] border border-white/10 p-6">
        <h2 className="text-lg font-semibold">Pagamento via Pix</h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          Depois da contratação, o pagamento é feito por Pix. Os créditos só entram quando o
          professor confirma o recebimento.
        </p>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-muted">
          <li>A compra fica pendente.</li>
          <li>Você faz o Pix e pode anexar o comprovante.</li>
          <li>O professor confirma o recebimento na própria conta.</li>
          <li>A carteira de {selected.credits} créditos é ativada.</li>
        </ol>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href="/#pacotes"
          className="inline-flex h-12 items-center justify-center rounded-full border border-white/15 px-6 text-sm font-semibold"
        >
          Escolher outro pacote
        </Link>
        <Link
          href={`/cadastro?pacote=${selected.slug}`}
          className="inline-flex h-12 items-center justify-center rounded-full bg-court px-6 text-sm font-semibold text-court-ink"
        >
          Criar conta e contratar
        </Link>
      </div>
      <p className="text-sm text-muted">
        Já tem conta?{" "}
        <Link href={`/entrar?pacote=${selected.slug}`} className="text-court">
          Entrar e contratar
        </Link>
      </p>
    </section>
  );
}
