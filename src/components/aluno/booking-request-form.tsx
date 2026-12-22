"use client";

import { useActionState, useMemo, useState } from "react";
import { requestBooking } from "@/app/aluno/agenda/actions";
import { peopleByModality } from "@/lib/booking";
import { formatDate } from "@/lib/format";

type WalletOption = {
  id: string;
  label: string;
  modality: "INDIVIDUAL" | "DUO" | "TRIO";
};

export function BookingRequestForm({
  wallets,
  closedDays,
}: {
  wallets: WalletOption[];
  closedDays: string[];
}) {
  const [state, action, pending] = useActionState(requestBooking, null);
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? "");
  const [localStart, setLocalStart] = useState("");
  const wallet = wallets.find((item) => item.id === walletId) ?? wallets[0];
  const people = wallet ? peopleByModality[wallet.modality] : 1;
  const selectedDay = localStart.slice(0, 10);
  const closed = selectedDay !== "" && closedDays.includes(selectedDay);
  const closedSet = useMemo(() => new Set(closedDays), [closedDays]);

  if (wallets.length === 0) {
    return (
      <p className="text-sm text-muted">
        O pedido de horário abre depois que você tiver crédito confirmado.
      </p>
    );
  }

  return (
    <form action={action} className="grid gap-4 rounded-[24px] border border-white/10 bg-card p-5">
      <label className="grid gap-2 text-sm">
        Carteira
        <select
          name="walletId"
          value={walletId}
          onChange={(event) => setWalletId(event.target.value)}
          className="h-12 rounded-2xl border border-white/10 bg-background px-3"
        >
          {wallets.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      {Array.from({ length: people }, (_, index) => (
        <label key={`${walletId}-${index}`} className="grid gap-2 text-sm">
          Participante {index + 1}
          <input
            name="participant"
            required
            className="h-12 rounded-2xl border border-white/10 bg-background px-3"
          />
        </label>
      ))}
      <label className="grid gap-2 text-sm">
        Data e hora de Brasília
        <input
          name="localStart"
          type="datetime-local"
          required
          value={localStart}
          onChange={(event) => setLocalStart(event.target.value)}
          className="h-12 rounded-2xl border border-white/10 bg-background px-3"
        />
      </label>
      {closed ? (
        <p className="text-sm text-red-300">Esse dia está fechado. Escolha outra data.</p>
      ) : null}
      {closedDays.length > 0 ? (
        <p className="text-sm text-muted">
          Dias fechados: {closedDays.map((day) => formatDate(day)).join(", ")}
        </p>
      ) : null}
      <label className="grid gap-2 text-sm">
        Observação
        <textarea
          name="notes"
          className="min-h-24 rounded-2xl border border-white/10 bg-background px-3 py-3"
        />
      </label>
      {state?.error ? <p className="text-sm text-red-300">{state.error}</p> : null}
      <button
        type="submit"
        disabled={pending || closed || closedSet.has(selectedDay)}
        className="inline-flex h-12 items-center justify-center rounded-full bg-court px-5 text-sm font-semibold text-court-ink disabled:opacity-50"
      >
        {pending ? "Enviando…" : "Enviar pedido"}
      </button>
    </form>
  );
}
