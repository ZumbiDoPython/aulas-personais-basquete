"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { loginProfessor } from "@/app/entrar/actions";
import { useMock } from "@/lib/mock/provider";

export function DemoLogin() {
  const { enter, reset } = useMock();
  const router = useRouter();
  const [state, action, pending] = useActionState(loginProfessor, null);

  return (
    <div className="grid gap-4">
      <button
        type="button"
        onClick={() => {
          enter("student");
          router.push("/aluno");
        }}
        className="rounded-[24px] border border-white/10 bg-card p-5 text-left"
      >
        <p className="text-xs font-semibold tracking-[0.16em] text-court">CONTRATANTE</p>
        <p className="mt-2 text-xl font-semibold">Entrar como Marina Alves</p>
        <p className="mt-2 text-sm leading-6 text-muted">
          Já tem pacote individual, uma aula marcada, um pedido em aberto e um Pix de dupla em análise.
        </p>
      </button>
      <form action={action} className="grid gap-3 rounded-[24px] border border-white/10 bg-card p-5">
        <p className="text-xs font-semibold tracking-[0.16em] text-court">PROFESSOR</p>
        <p className="text-xl font-semibold">Entrar na administração</p>
        <p className="text-sm text-muted">Use o usuário professor e a senha configurada no ambiente.</p>
        <label className="grid gap-2 text-sm">
          Usuário
          <input
            name="username"
            autoComplete="username"
            required
            defaultValue="professor"
            className="h-12 rounded-2xl border border-white/10 bg-background px-3"
          />
        </label>
        <label className="grid gap-2 text-sm">
          Senha
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="h-12 rounded-2xl border border-white/10 bg-background px-3"
          />
        </label>
        {state?.error ? <p className="text-sm text-red-300">{state.error}</p> : null}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-12 items-center justify-center rounded-full bg-court px-5 text-sm font-semibold text-court-ink disabled:opacity-50"
        >
          {pending ? "Entrando…" : "Entrar"}
        </button>
      </form>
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
