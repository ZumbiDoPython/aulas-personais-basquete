"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatDate, formatWhen, todayInSaoPaulo } from "@/lib/format";
import { useMock } from "@/lib/mock/provider";
import { Card, Screen, StatusPill } from "@/components/app/bits";

function daysUntil(day: string, today: string) {
  const start = new Date(`${today}T00:00:00Z`).getTime();
  const end = new Date(`${day}T00:00:00Z`).getTime();
  return Math.round((end - start) / 86400000);
}

export function StudentHome() {
  const { data, viewerId } = useMock();
  const student = data.students.find((item) => item.id === viewerId);
  const wallets = data.wallets.filter((item) => item.buyerId === viewerId);
  const active = wallets.filter((item) => item.status === "ACTIVE");
  const available = active.reduce((sum, item) => sum + item.available, 0);
  const reserved = active.reduce((sum, item) => sum + item.reserved, 0);
  const [clock, setClock] = useState<{ now: number; today: string } | null>(null);
  useEffect(() => {
    setClock({ now: Date.now(), today: todayInSaoPaulo() });
  }, []);
  const expiring = clock
    ? active.filter((item) => {
        const days = daysUntil(item.validUntil, clock.today);
        return days >= 0 && days <= data.settings.expiryWarningDays && (item.available > 0 || item.reserved > 0);
      })
    : [];
  const next = clock
    ? data.bookings
        .filter((item) => item.buyerId === viewerId && item.status === "CONFIRMED" && item.scheduledStart)
        .sort((a, b) => (a.scheduledStart ?? "").localeCompare(b.scheduledStart ?? ""))
        .find((item) => new Date(item.scheduledStart ?? 0).getTime() >= clock.now)
    : undefined;
  const openRequests = data.bookings.filter(
    (item) => item.buyerId === viewerId && (item.status === "PENDING" || item.status === "RESCHEDULE_REQUESTED"),
  );

  return (
    <Screen title={`Olá, ${student?.name.split(" ")[0]}`} subtitle="Seus pacotes, créditos e próximas aulas.">
      <div className="grid grid-cols-3 gap-2">
        <Card className="p-3">
          <p className="text-2xl font-semibold">{active.length}</p>
          <p className="text-xs text-muted">Pacotes ativos</p>
        </Card>
        <Card className="p-3">
          <p className="text-2xl font-semibold">{available}</p>
          <p className="text-xs text-muted">Disponíveis</p>
        </Card>
        <Card className="p-3">
          <p className="text-2xl font-semibold">{reserved}</p>
          <p className="text-xs text-muted">Reservados</p>
        </Card>
      </div>

      {expiring.map((wallet) => (
        <Card key={wallet.id} className="border-court/40">
          <p className="text-sm font-semibold text-court">Perto do vencimento</p>
          <p className="mt-1 text-sm">
            {wallet.packageName} vence em {formatDate(wallet.validUntil)}.{" "}
            {wallet.available === 1
              ? "Resta 1 crédito disponível."
              : `Restam ${wallet.available} créditos disponíveis.`}
          </p>
        </Card>
      ))}

      <Card>
        <p className="text-xs font-semibold tracking-[0.16em] text-muted">PRÓXIMA AULA</p>
        {next?.scheduledStart ? (
          <Link href={`/aluno/agenda/${next.id}`} className="mt-2 block">
            <p className="text-lg font-semibold">{formatWhen(next.scheduledStart)}</p>
            <p className="mt-1 text-sm text-muted">
              {next.participants.map((person) => person.name).join(", ")}
            </p>
          </Link>
        ) : (
          <p className="mt-2 text-sm text-muted">Nenhuma aula confirmada pela frente.</p>
        )}
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">Solicitações abertas</h2>
          <span className="text-sm text-muted">{openRequests.length}</span>
        </div>
        <div className="mt-3 grid gap-3">
          {openRequests.map((booking) => (
            <Link key={booking.id} href={`/aluno/agenda/${booking.id}`} className="flex items-center justify-between gap-3">
              <span className="text-sm">{formatWhen(booking.proposedStart ?? booking.requestedStart)}</span>
              <StatusPill status={booking.status} kind="booking" />
            </Link>
          ))}
          {openRequests.length === 0 ? <p className="text-sm text-muted">Nenhum pedido em aberto.</p> : null}
        </div>
      </Card>

      <div className="flex gap-3">
        <Link href="/aluno/agenda/nova" className="inline-flex h-12 flex-1 items-center justify-center rounded-full bg-court text-sm font-semibold text-court-ink">
          Pedir horário
        </Link>
        <Link href="/aluno/compras/nova" className="inline-flex h-12 flex-1 items-center justify-center rounded-full border border-white/15 text-sm font-semibold">
          Nova compra
        </Link>
      </div>
    </Screen>
  );
}
