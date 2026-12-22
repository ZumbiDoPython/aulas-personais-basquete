"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginStudent } from "@/app/entrar/student-actions";

export function StudentLoginForm({ packageSlug }: { packageSlug?: string }) {
  const [state, action, pending] = useActionState(loginStudent, null);

  return (
    <form action={action} className="grid gap-3 rounded-[24px] border border-white/10 bg-card p-5">
      {packageSlug ? <input type="hidden" name="packageSlug" value={packageSlug} /> : null}
      <p className="text-xs font-semibold tracking-[0.16em] text-court">ALUNO</p>
      <p className="text-xl font-semibold">Entrar na sua conta</p>
      <label className="grid gap-2 text-sm">
        E-mail
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className="h-12 rounded-2xl border border-white/10 bg-background px-3"
        />
      </label>
      <label className="grid gap-2 text-sm">
        Senha
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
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
      <Link
        href={packageSlug ? `/cadastro?pacote=${packageSlug}` : "/cadastro"}
        className="text-sm text-muted hover:text-foreground"
      >
        Ainda não tenho conta
      </Link>
    </form>
  );
}
