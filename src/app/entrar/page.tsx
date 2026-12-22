import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SiteFrame } from "@/components/landing/site-chrome";
import { StudentLoginForm } from "@/components/auth/student-login-form";
import { DemoLogin } from "@/components/mock/demo-login";
import { getPackage } from "@/lib/catalog";
import { getStudentSession } from "@/lib/session";

export default function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{ pacote?: string }>;
}) {
  return (
    <SiteFrame>
      <Suspense fallback={<p className="px-5 py-14 text-sm text-muted">Carregando…</p>}>
        <EntrarContent searchParams={searchParams} />
      </Suspense>
    </SiteFrame>
  );
}

async function EntrarContent({
  searchParams,
}: {
  searchParams: Promise<{ pacote?: string }>;
}) {
  const { pacote } = await searchParams;
  const session = await getStudentSession();
  if (session?.isAdmin) redirect("/admin");
  if (session) {
    const selected = pacote ? getPackage(pacote) : undefined;
    redirect(selected ? `/aluno/compras/nova?pacote=${selected.slug}` : "/aluno");
  }

  return (
    <section className="mx-auto flex max-w-lg flex-col px-5 py-14">
      <p className="text-xs font-semibold tracking-[0.22em] text-court">ACESSO</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">Entrar</h1>
      <p className="mt-4 text-sm leading-6 text-muted">
        Aluno entra com e-mail e senha. Professor usa o acesso de administração.
      </p>
      <div className="mt-8 grid gap-4">
        <StudentLoginForm packageSlug={pacote} />
        <DemoLogin />
      </div>
      <Link href="/" className="mt-6 text-sm text-muted hover:text-foreground">
        Voltar para a divulgação
      </Link>
    </section>
  );
}
