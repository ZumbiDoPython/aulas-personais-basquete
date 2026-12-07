import Link from "next/link";
import { SiteFrame } from "@/components/landing/site-chrome";
import { DemoLogin } from "@/components/mock/demo-login";

export default function EntrarPage() {
  return (
    <SiteFrame>
      <section className="mx-auto flex max-w-lg flex-col px-5 py-14">
        <p className="text-xs font-semibold tracking-[0.22em] text-court">DEMONSTRAÇÃO</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">Escolha como entrar</h1>
        <p className="mt-4 text-sm leading-6 text-muted">
          Não há senha nesta prévia. Os dois acessos usam os mesmos dados fictícios,
          para você ver a contratação pelo lado de quem comprou e pelo lado do professor.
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
