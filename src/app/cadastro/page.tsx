import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SiteFrame } from "@/components/landing/site-chrome";
import { CadastroForm } from "@/components/auth/cadastro-form";
import { getPackage } from "@/lib/catalog";
import { getStudentSession } from "@/lib/session";

export default function CadastroPage({
  searchParams,
}: {
  searchParams: Promise<{ pacote?: string }>;
}) {
  return (
    <SiteFrame>
      <Suspense fallback={<p className="px-5 py-14 text-sm text-muted">Carregando…</p>}>
        <CadastroContent searchParams={searchParams} />
      </Suspense>
    </SiteFrame>
  );
}

async function CadastroContent({
  searchParams,
}: {
  searchParams: Promise<{ pacote?: string }>;
}) {
  const { pacote } = await searchParams;
  const session = await getStudentSession();
  if (session?.isAdmin) redirect("/admin");
  if (session) {
    const selected = pacote ? getPackage(pacote) : undefined;
    redirect(selected ? `/aluno/compras/nova?pacote=${selected.slug}` : "/aluno/compras/nova");
  }
  const selected = pacote ? getPackage(pacote) : undefined;

  return (
    <section className="mx-auto flex max-w-lg flex-col px-5 py-14">
      <p className="text-xs font-semibold tracking-[0.22em] text-court">CADASTRO</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">Crie sua conta</h1>
      <p className="mt-4 text-sm leading-6 text-muted">
        Para contratar, você precisa de uma conta com nome, telefone e e-mail.
        O telefone fica vinculado ao seu usuário.
      </p>
      <div className="mt-8">
        <CadastroForm packageSlug={selected?.slug} packageName={selected?.name} />
      </div>
      <p className="mt-6 text-sm text-muted">
        Já tem conta?{" "}
        <Link href={pacote ? `/entrar?pacote=${pacote}` : "/entrar"} className="text-court">
          Entrar
        </Link>
      </p>
    </section>
  );
}
