"use client";

import { useEffect, useState } from "react";
import { Card, GhostButton, PrimaryButton, Screen, StatusPill } from "@/components/app/bits";
import { formatBrl, formatWhen } from "@/lib/format";
import { useMock } from "@/lib/mock/provider";
export function AdminAgenda() {
  const { data, confirmBooking, rejectBooking, completeBooking, markNoShow, cancelBooking } = useMock();
  const [view, setView] = useState<"dia" | "semana" | "mes">("mes");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reason, setReason] = useState("Horário já ocupado.");
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
  }, []);
  const horizon = view === "dia" ? 1 : view === "semana" ? 7 : 31;
  const limit = now == null ? 0 : now + horizon * 86400000;
  const bookings = data.bookings
    .filter((booking) => {
      if (now == null) return false;
      const when = new Date(booking.scheduledStart ?? booking.proposedStart ?? booking.requestedStart).getTime();
      if (view === "mes") return true;
      return when >= now - 86400000 && when <= limit;
    })
    .sort((a, b) => (a.scheduledStart ?? a.requestedStart).localeCompare(b.scheduledStart ?? b.requestedStart));

  return (
    <Screen title="Agenda" subtitle="Dia, semana ou mês. Confirmar reserva o crédito de novo, na hora.">
      <div className="flex gap-2">
        {(["dia", "semana", "mes"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setView(item)}
            className={`rounded-full px-4 py-2 text-sm ${view === item ? "bg-court text-court-ink" : "border border-white/10"}`}
          >
            {item === "mes" ? "Mês" : item === "dia" ? "Dia" : "Semana"}
          </button>
        ))}
      </div>
      {feedback ? <p className="text-sm text-muted">{feedback}</p> : null}
      {bookings.map((booking) => {
        const buyer = data.students.find((item) => item.id === booking.buyerId);
        const when = booking.scheduledStart ?? booking.proposedStart ?? booking.requestedStart;
        return (
          <Card key={booking.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{formatWhen(when)}</p>
                <p className="mt-1 text-sm text-muted">
                  {buyer?.name} · {booking.participants.map((person) => person.name).join(", ")}
                </p>
                {booking.studentNotes ? <p className="mt-2 text-sm">{booking.studentNotes}</p> : null}
              </div>
              <StatusPill status={booking.status} kind="booking" />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {booking.status === "PENDING" ? (
                <>
                  <PrimaryButton
                    onClick={() => {
                      const result = confirmBooking(booking.id);
                      setFeedback(result.error ?? "Aula confirmada e crédito reservado.");
                    }}
                  >
                    Confirmar
                  </PrimaryButton>
                  <GhostButton
                    onClick={() => {
                      rejectBooking(booking.id, reason);
                      setFeedback("Pedido recusado.");
                    }}
                  >
                    Recusar
                  </GhostButton>
                </>
              ) : null}
              {booking.status === "CONFIRMED" ? (
                <>
                  <PrimaryButton
                    onClick={() => {
                      const result = completeBooking(booking.id);
                      setFeedback(result.error ?? "Aula marcada como realizada.");
                    }}
                  >
                    Realizada
                  </PrimaryButton>
                  <GhostButton
                    onClick={() => {
                      const result = markNoShow(booking.id);
                      setFeedback(result.error ?? "Falta registrada e crédito consumido.");
                    }}
                  >
                    Falta
                  </GhostButton>
                  <GhostButton
                    onClick={() => {
                      const result = cancelBooking(booking.id, "admin");
                      setFeedback(result.error ?? result.message ?? "Cancelada.");
                    }}
                  >
                    Cancelar
                  </GhostButton>
                </>
              ) : null}
            </div>
          </Card>
        );
      })}
      <label className="grid gap-2 text-sm">
        Motivo usado ao recusar
        <input value={reason} onChange={(event) => setReason(event.target.value)} className="h-12 rounded-2xl border border-white/10 bg-card px-3" />
      </label>
    </Screen>
  );
}

export function AdminPackages() {
  const { data, togglePackage } = useMock();

  return (
    <Screen title="Pacotes" subtitle="Desligar um pacote impede compra nova. Carteiras já criadas continuam.">
      {data.packages.map((pack) => (
        <Card key={pack.slug}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">{pack.name}</h2>
              <p className="mt-1 text-sm text-muted">
                {formatBrl(pack.priceCents)} · {pack.credits} créditos · {pack.validityMonths} meses
              </p>
            </div>
            <StatusPill status={pack.active ? "ACTIVE" : "CANCELLED"} kind={pack.active ? "wallet" : "payment"} />
          </div>
          <div className="mt-4">
            <GhostButton onClick={() => togglePackage(pack.slug)}>
              {pack.active ? "Desativar" : "Ativar"}
            </GhostButton>
          </div>
        </Card>
      ))}
    </Screen>
  );
}

export function AdminSettings() {
  const { data, updateSettings, reset } = useMock();
  const [duration, setDuration] = useState(String(data.settings.sessionDurationMinutes));
  const [pixKey, setPixKey] = useState(data.settings.pixKey);
  const [saved, setSaved] = useState(false);

  return (
    <Screen title="Configurações" subtitle="A duração vale para os próximos pedidos. Aulas já marcadas guardam os minutos de antes.">
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const minutes = Number(duration);
          updateSettings({
            sessionDurationMinutes: Number.isFinite(minutes) && minutes > 0 ? minutes : 60,
            pixKey,
          });
          setSaved(true);
        }}
      >
        <label className="grid gap-2 text-sm">
          Duração da aula, em minutos
          <input value={duration} onChange={(event) => setDuration(event.target.value)} inputMode="numeric" className="h-12 rounded-2xl border border-white/10 bg-card px-3" />
        </label>
        <label className="grid gap-2 text-sm">
          Chave Pix de demonstração
          <input value={pixKey} onChange={(event) => setPixKey(event.target.value)} className="h-12 rounded-2xl border border-white/10 bg-card px-3" />
        </label>
        <p className="text-sm text-muted">
          Antecedência mínima: {data.settings.minBookingLeadHours} h. Cancelamento com devolução: {data.settings.cancelRefundLeadHours} h.
        </p>
        <PrimaryButton type="submit">Salvar</PrimaryButton>
        {saved ? <p className="text-sm text-muted">Salvo nesta demonstração.</p> : null}
      </form>
      <GhostButton
        onClick={() => {
          reset();
          window.location.href = "/entrar";
        }}
      >
        Recomeçar demonstração
      </GhostButton>
    </Screen>
  );
}
