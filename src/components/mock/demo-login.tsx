"use client";

import { useRouter } from "next/navigation";
import { useMock } from "@/lib/mock/provider";

export function DemoLogin() {
  const { enter, reset } = useMock();
  const router = useRouter();

  function open(role: "student" | "admin") {
    enter(role);
    router.push(role === "student" ? "/aluno" : "/admin");
  }

  return (
    <div className="grid gap-4">
      <button
        type="button"
        onClick={() => open("student")}
        className="rounded-[24px] border border-white/10 bg-card p-5 text-left"
      >
        <p className="text-xs font-semibold tracking-[0.16em] text-court">CONTRATANTE</p>
        <p className="mt-2 text-xl font-semibold">Entrar como Marina Alves</p>
        <p className="mt-2 text-sm leading-6 text-muted">
          Já tem pacote individual, uma aula marcada, um pedido em aberto e um Pix de dupla em análise.
        </p>
      </button>
      <button
        type="button"
        onClick={() => open("admin")}
        className="rounded-[24px] border border-white/10 bg-card p-5 text-left"
      >
        <p className="text-xs font-semibold tracking-[0.16em] text-court">PROFESSOR</p>
        <p className="mt-2 text-xl font-semibold">Entrar como administrador</p>
        <p className="mt-2 text-sm leading-6 text-muted">
          Confere o Pix, confirma aulas, vê alunos, pacotes e a duração de 60 minutos.
        </p>
      </button>
      <button
        type="button"
        onClick={() => {
          reset();
          router.refresh();
        }}
        className="text-sm text-muted"
      >
        Recomeçar os dados fictícios
      </button>
    </div>
  );
}

export function DemoContinue({ slug }: { slug: string }) {
  const { enter, createPurchase } = useMock();
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => {
        enter("student");
        const id = createPurchase(slug);
        router.push(`/aluno/compras/${id}`);
      }}
      className="inline-flex h-12 items-center justify-center rounded-full bg-court px-6 text-sm font-semibold text-court-ink"
    >
      Continuar como Marina
    </button>
  );
}
