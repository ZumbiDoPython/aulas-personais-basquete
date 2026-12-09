import Link from "next/link";
import { SiteFrame } from "@/components/landing/site-chrome";
import { DemoLogin } from "@/components/mock/demo-login";

export default function EntrarPage() {
  return (
    <SiteFrame>
      <section className="mx-auto flex max-w-lg flex-col px-5 py-14">
        <p className="text-xs font-semibold tracking-[0.22em] text-court">ACESSO</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">Entrar</h1>
        <p className="mt-4 text-sm leading-6 text-muted">
          Área do professor para conferir Pix, aulas, alunos e pacotes. O acesso do aluno
          contratante entra em seguida.
        </p>
        <div className="mt-8">
          <DemoLogin />
        </div>
        <Link href="/" className="mt-6 text-sm text-muted hover:text-foreground">
          Voltar para a divulgação
        </Link>
      </section>
    </SiteFrame>
  );
}
