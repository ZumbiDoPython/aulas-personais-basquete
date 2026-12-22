"use client";

import { useActionState } from "react";
import { closeDay } from "@/app/admin/agenda/actions";

export function CloseDayForm() {
  const [state, action, pending] = useActionState(closeDay, null);

  return (
    <form action={action} className="grid gap-3 rounded-[24px] border border-white/10 bg-card p-5">
      <h2 className="font-semibold">Fechar um dia</h2>
      <p className="text-sm text-muted">
        Nesse dia o aluno não consegue solicitar aula. Aulas já confirmadas impedem o fechamento.
      </p>
      <label className="grid gap-2 text-sm">
        Dia
        <input
          name="day"
          type="date"
          required
          className="h-12 rounded-2xl border border-white/10 bg-background px-3"
        />
      </label>
      <label className="grid gap-2 text-sm">
        Motivo, se quiser
        <input
          name="reason"
          className="h-12 rounded-2xl border border-white/10 bg-background px-3"
        />
      </label>
      {state?.error ? <p className="text-sm text-red-300">{state.error}</p> : null}
      {state?.ok ? <p className="text-sm text-emerald-300">{state.ok}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-12 items-center justify-center rounded-full bg-court px-5 text-sm font-semibold text-court-ink disabled:opacity-50"
      >
        {pending ? "Fechando…" : "Fechar dia"}
      </button>
    </form>
  );
}
