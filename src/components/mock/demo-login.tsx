"use client";

import { useActionState } from "react";
import { loginProfessor } from "@/app/entrar/actions";

export function DemoLogin() {
  const [state, action, pending] = useActionState(loginProfessor, null);

  return (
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
  );
}
