"use client";

import { useActionState } from "react";
import { registerStudent } from "@/app/cadastro/actions";

export function CadastroForm({ packageSlug, packageName }: { packageSlug?: string; packageName?: string }) {
  const [state, action, pending] = useActionState(registerStudent, null);

  return (
    <form action={action} className="grid gap-4 rounded-[24px] border border-white/10 bg-card p-5">
      {packageSlug ? <input type="hidden" name="packageSlug" value={packageSlug} /> : null}
      {packageName ? (
        <p className="text-sm text-muted">
          Você está contratando: <span className="text-foreground">{packageName}</span>
        </p>
      ) : null}
      <label className="grid gap-2 text-sm">
        Nome completo
        <input
          name="fullName"
          required
          autoComplete="name"
          className="h-12 rounded-2xl border border-white/10 bg-background px-3"
        />
      </label>
      <label className="grid gap-2 text-sm">
        Telefone com DDD
        <input
          name="phone"
          required
          inputMode="tel"
          autoComplete="tel"
          placeholder="(61) 98888-7766"
          className="h-12 rounded-2xl border border-white/10 bg-background px-3"
        />
      </label>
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
          minLength={8}
          autoComplete="new-password"
          className="h-12 rounded-2xl border border-white/10 bg-background px-3"
        />
      </label>
      <p className="text-xs text-muted">
        O telefone fica vinculado à sua conta. Ele é o contato que o professor usa para a aula.
      </p>
      {state?.error ? <p className="text-sm text-red-300">{state.error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-12 items-center justify-center rounded-full bg-court px-5 text-sm font-semibold text-court-ink disabled:opacity-50"
      >
        {pending ? "Criando conta…" : "Criar conta e continuar"}
      </button>
    </form>
  );
}
