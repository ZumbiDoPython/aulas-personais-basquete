"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { BackLink, Card, GhostButton, PrimaryButton, Screen, StatusPill } from "@/components/app/bits";
import { formatWhen } from "@/lib/format";
import { useMock } from "@/lib/mock/provider";

export function AgendaList() {
  const { data, viewerId } = useMock();
  const bookings = data.bookings
    .filter((item) => item.buyerId === viewerId)
    .sort((a, b) => (b.scheduledStart ?? b.requestedStart).localeCompare(a.scheduledStart ?? a.requestedStart));

  return (
    <Screen title="Agenda" subtitle="O pedido não reserva crédito. A reserva acontece quando o professor confirma.">
      <div className="flex flex-wrap gap-3">
        <Link href="/aluno/agenda/nova" className="inline-flex h-12 items-center justify-center rounded-full bg-court px-5 text-sm font-semibold text-court-ink">
          Pedir horário
        </Link>
        <Link href="/aluno/participantes" className="inline-flex h-12 items-center justify-center rounded-full border border-white/15 px-5 text-sm font-semibold">
          Participantes
        </Link>
      </div>
      {bookings.map((booking) => (
        <Link key={booking.id} href={`/aluno/agenda/${booking.id}`} className="block">
          <Card>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{formatWhen(booking.scheduledStart ?? booking.proposedStart ?? booking.requestedStart)}</p>
                <p className="mt-1 text-sm text-muted">{booking.participants.map((person) => person.name).join(", ")}</p>
              </div>
              <StatusPill status={booking.status} kind="booking" />
            </div>
          </Card>
        </Link>
      ))}
    </Screen>
  );
}

export function NewAgenda() {
  const { data, viewerId, createBooking } = useMock();
  const router = useRouter();
  const wallets = data.wallets.filter((item) => item.buyerId === viewerId && item.status === "ACTIVE" && item.available > 0);
  const people = data.participants.filter((item) => item.ownerId === viewerId);
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? "");
  const [selected, setSelected] = useState<string[]>([]);
  const [extra, setExtra] = useState("");
  const [start, setStart] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const wallet = wallets.find((item) => item.id === walletId);

  function toggle(name: string) {
    setSelected((current) => (current.includes(name) ? current.filter((item) => item !== name) : [...current, name]));
  }

  return (
    <Screen title="Pedir horário" subtitle={wallet ? `Esta carteira pede ${wallet.people} participante(s).` : "Nenhuma carteira com crédito livre."}>
      <BackLink href="/aluno/agenda">Voltar</BackLink>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const names = [...selected, extra.trim()].filter(Boolean);
          const result = createBooking({
            walletId,
            start: `${start}:00-03:00`,
            participantNames: names,
            notes,
          });
          if (result.error || !result.id) {
            setError(result.error ?? "Não foi possível pedir.");
            return;
          }
          router.push(`/aluno/agenda/${result.id}`);
        }}
      >
        <label className="grid gap-2 text-sm">
          Carteira
          <select value={walletId} onChange={(event) => setWalletId(event.target.value)} className="h-12 rounded-2xl border border-white/10 bg-card px-3">
            {wallets.map((item) => (
              <option key={item.id} value={item.id}>
                {item.packageName} · {item.available} livres · até {item.validUntil.split("-").reverse().join("/")}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="grid gap-2 text-sm">
          <legend>Participantes salvos</legend>
          {people.map((person) => (
            <label key={person.id} className="flex items-center gap-2 rounded-2xl border border-white/10 px-3 py-3">
              <input type="checkbox" checked={selected.includes(person.name)} onChange={() => toggle(person.name)} />
              {person.name}
              {person.notes ? <span className="text-muted">· {person.notes}</span> : null}
            </label>
          ))}
        </fieldset>
        <label className="grid gap-2 text-sm">
          Outro nome, se não estiver na lista
          <input value={extra} onChange={(event) => setExtra(event.target.value)} className="h-12 rounded-2xl border border-white/10 bg-card px-3" />
        </label>
        <label className="grid gap-2 text-sm">
          Data e hora de Brasília
          <input required type="datetime-local" value={start} onChange={(event) => setStart(event.target.value)} className="h-12 rounded-2xl border border-white/10 bg-card px-3" />
        </label>
        <label className="grid gap-2 text-sm">
          Observação
          <textarea value={notes} onChange={(event) => setNotes(event.target.value)} className="min-h-24 rounded-2xl border border-white/10 bg-card px-3 py-3" />
        </label>
        {error ? <p className="text-sm text-red-300">{error}</p> : null}
        <PrimaryButton type="submit">Enviar pedido</PrimaryButton>
      </form>
    </Screen>
  );
}

export function AgendaDetail({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = use(params);
  const { data, cancelBooking, acceptProposal } = useMock();
  const [feedback, setFeedback] = useState<string | null>(null);
  const booking = data.bookings.find((item) => item.id === bookingId);
  const wallet = data.wallets.find((item) => item.id === booking?.walletId);

  if (!booking) {
    return <Screen title="Aula"><p className="text-sm text-muted">Aula não encontrada.</p></Screen>;
  }

  const when = booking.scheduledStart ?? booking.requestedStart;
  const canCancel = booking.status === "PENDING" || booking.status === "CONFIRMED" || booking.status === "RESCHEDULE_REQUESTED";

  return (
    <Screen title="Aula" subtitle={wallet?.packageName}>
      <BackLink href="/aluno/agenda">Voltar à agenda</BackLink>
      <StatusPill status={booking.status} kind="booking" />
      <Card>
        <p className="text-lg font-semibold">{formatWhen(when)}</p>
        {booking.proposedStart ? <p className="mt-2 text-sm text-court">Sugestão: {formatWhen(booking.proposedStart)}</p> : null}
        <p className="mt-3 text-sm text-muted">{booking.participants.map((person) => person.name).join(", ")}</p>
        <p className="mt-2 text-sm text-muted">{booking.durationMinutes} minutos</p>
        {booking.studentNotes ? <p className="mt-3 text-sm">{booking.studentNotes}</p> : null}
        {booking.rejectionReason ? <p className="mt-3 text-sm text-red-300">{booking.rejectionReason}</p> : null}
      </Card>
      {booking.status === "RESCHEDULE_REQUESTED" ? (
        <PrimaryButton
          onClick={() => {
            const result = acceptProposal(booking.id);
            setFeedback(result.error ?? "Horário aceito. Um crédito foi reservado.");
          }}
        >
          Aceitar horário sugerido
        </PrimaryButton>
      ) : null}
      {canCancel ? (
        <GhostButton
          onClick={() => {
            const result = cancelBooking(booking.id, "student");
            setFeedback(result.error ?? result.message ?? "Cancelada.");
          }}
        >
          Cancelar
        </GhostButton>
      ) : null}
      {feedback ? <p className="text-sm text-muted">{feedback}</p> : null}
    </Screen>
  );
}

export function PeoplePage() {
  const { data, viewerId } = useMock();
  const people = data.participants.filter((item) => item.ownerId === viewerId);

  return (
    <Screen title="Participantes" subtitle="Pessoas salvas para reutilizar. Elas não têm conta nem carteira.">
      {people.map((person) => (
        <Card key={person.id}>
          <h2 className="font-semibold">{person.name}</h2>
          <p className="mt-1 text-sm text-muted">{person.phone ?? "Sem telefone"}</p>
          {person.notes ? <p className="mt-1 text-sm text-muted">{person.notes}</p> : null}
        </Card>
      ))}
    </Screen>
  );
}

export function NoticesPage() {
  const { data } = useMock();
  const notices = data.notices.filter((item) => item.audience === "student");

  return (
    <Screen title="Avisos">
      {notices.map((notice) => (
        <Link key={notice.id} href={notice.href} className="block">
          <Card>
            <p className="font-semibold">{notice.title}</p>
            <p className="mt-1 text-sm text-muted">{notice.body}</p>
          </Card>
        </Link>
      ))}
    </Screen>
  );
}
