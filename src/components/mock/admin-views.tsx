"use client";

import Link from "next/link";
import { use, useState } from "react";
import { BackLink, Card, GhostButton, PrimaryButton, Screen, StatusPill } from "@/components/app/bits";
import { formatBrl, formatDate, formatWhen } from "@/lib/format";
import { useMock } from "@/lib/mock/provider";

export function AdminHome() {
  const { data } = useMock();
  const confirmed = data.purchases.filter((item) => item.status === "CONFIRMED");
  const revenue = confirmed.reduce((sum, item) => sum + item.priceCents, 0);
  const waiting = data.purchases.filter((item) => item.status === "PAYMENT_REPORTED");
  const requested = data.bookings.filter((item) => item.status === "PENDING" || item.status === "RESCHEDULE_REQUESTED");
  const confirmedClasses = data.bookings.filter((item) => item.status === "CONFIRMED");
  const done = data.bookings.filter((item) => item.status === "COMPLETED");
  const cancelled = data.bookings.filter((item) => item.status === "CANCELLED" || item.status === "NO_SHOW");
  const circulating = data.wallets
    .filter((item) => item.status === "ACTIVE")
    .reduce((sum, item) => sum + item.available + item.reserved, 0);

  const stats = [
    ["Alunos", String(data.students.length)],
    ["Compras", String(data.purchases.length)],
    ["Receita confirmada", formatBrl(revenue)],
    ["Pix em análise", String(waiting.length)],
    ["Aulas pedidas", String(requested.length)],
    ["Aulas confirmadas", String(confirmedClasses.length)],
    ["Aulas realizadas", String(done.length)],
    ["Canceladas ou faltas", String(cancelled.length)],
    ["Créditos em circulação", String(circulating)],
  ];

  return (
    <Screen title="Painel" subtitle="Números desta demonstração. Eles mudam quando você confirma um Pix ou uma aula.">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        {stats.map(([label, value]) => (
          <Card key={label} className="p-3">
            <p className="text-lg font-semibold">{value}</p>
            <p className="text-xs text-muted">{label}</p>
          </Card>
        ))}
      </div>
      {waiting[0] ? (
        <Link href={`/admin/pagamentos/${waiting[0].id}`} className="block">
          <Card className="border-court/40">
            <p className="text-sm font-semibold text-court">Pagamento para conferir</p>
            <p className="mt-1">{waiting[0].packageName} · {formatBrl(waiting[0].priceCents)}</p>
          </Card>
        </Link>
      ) : (
        <Card><p className="text-sm text-muted">Nenhum Pix aguardando conferência.</p></Card>
      )}
    </Screen>
  );
}

export function PaymentList() {
  const { data } = useMock();
  const queue = data.purchases.filter((item) => item.status === "PAYMENT_REPORTED" || item.status === "CONFIRMED" || item.status === "REJECTED");

  return (
    <Screen title="Pagamentos" subtitle="O comprovante não confirma o banco. Só você confirma o recebimento.">
      {queue.map((purchase) => {
        const buyer = data.students.find((item) => item.id === purchase.buyerId);
        return (
          <Link key={purchase.id} href={`/admin/pagamentos/${purchase.id}`} className="block">
            <Card>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{buyer?.name}</h2>
                  <p className="mt-1 text-sm text-muted">{purchase.packageName} · {formatBrl(purchase.priceCents)}</p>
                  {purchase.reportedAt ? <p className="mt-1 text-xs text-muted">Informado em {formatWhen(purchase.reportedAt)}</p> : null}
                </div>
                <StatusPill status={purchase.status} kind="payment" />
              </div>
            </Card>
          </Link>
        );
      })}
    </Screen>
  );
}

export function PaymentDetail({ params }: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = use(params);
  const { data, confirmPayment, rejectPayment } = useMock();
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const purchase = data.purchases.find((item) => item.id === paymentId);
  const buyer = data.students.find((item) => item.id === purchase?.buyerId);

  if (!purchase) return <Screen title="Pagamento"><p className="text-sm text-muted">Não encontrado.</p></Screen>;

  return (
    <Screen title={buyer?.name ?? "Pagamento"} subtitle={purchase.packageName}>
      <BackLink href="/admin/pagamentos">Voltar</BackLink>
      <StatusPill status={purchase.status} kind="payment" />
      <Card>
        <p className="text-3xl font-semibold">{formatBrl(purchase.priceCents)}</p>
        <p className="mt-2 text-sm text-muted">Pedido em {formatWhen(purchase.createdAt)}</p>
        {purchase.reportedAt ? <p className="text-sm text-muted">Pix informado em {formatWhen(purchase.reportedAt)}</p> : null}
        <p className="mt-3 text-sm">Comprovante: {purchase.receiptName ?? "não anexado"}</p>
        <div className="mt-4 rounded-2xl border border-dashed border-white/15 p-6 text-sm text-muted">
          Visualização fictícia do comprovante. Confira o recebimento como se estivesse olhando o extrato do banco.
        </div>
      </Card>
      {purchase.status === "PAYMENT_REPORTED" ? (
        <div className="grid gap-3">
          <PrimaryButton
            onClick={() => {
              confirmPayment(purchase.id);
              setFeedback("Pagamento confirmado e carteira ativada.");
            }}
          >
            Confirmar recebimento
          </PrimaryButton>
          <label className="grid gap-2 text-sm">
            Motivo da rejeição
            <textarea value={reason} onChange={(event) => setReason(event.target.value)} className="min-h-20 rounded-2xl border border-white/10 bg-card px-3 py-3" />
          </label>
          <GhostButton
            onClick={() => {
              rejectPayment(purchase.id, reason);
              setFeedback("Pagamento rejeitado. A aluna pode enviar outro comprovante.");
            }}
          >
            Rejeitar
          </GhostButton>
        </div>
      ) : null}
      {feedback ? <p className="text-sm text-muted">{feedback}</p> : null}
    </Screen>
  );
}

export function StudentList() {
  const { data } = useMock();
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const students = data.students.filter((student) => {
    if (!normalized) return true;
    return student.name.toLowerCase().includes(normalized) || student.phone.includes(normalized.replace(/\D/g, "") || normalized);
  });

  return (
    <Screen title="Alunos">
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Buscar por nome ou telefone"
        className="h-12 rounded-2xl border border-white/10 bg-card px-4"
      />
      {students.map((student) => (
        <Link key={student.id} href={`/admin/alunos/${student.id}`} className="block">
          <Card>
            <h2 className="font-semibold">{student.name}</h2>
            <p className="mt-1 text-sm text-muted">{student.phone}</p>
          </Card>
        </Link>
      ))}
    </Screen>
  );
}

export function StudentDetail({ params }: { params: Promise<{ studentId: string }> }) {
  const { studentId } = use(params);
  const { data } = useMock();
  const student = data.students.find((item) => item.id === studentId);
  if (!student) return <Screen title="Aluno"><p className="text-sm text-muted">Não encontrado.</p></Screen>;

  const wallets = data.wallets.filter((item) => item.buyerId === student.id);
  const purchases = data.purchases.filter((item) => item.buyerId === student.id);
  const bookings = data.bookings.filter((item) => item.buyerId === student.id);
  const people = data.participants.filter((item) => item.ownerId === student.id);

  return (
    <Screen title={student.name} subtitle={`${student.phone} · ${student.email}`}>
      <BackLink href="/admin/alunos">Voltar</BackLink>
      <Card>
        <h2 className="font-semibold">Carteiras</h2>
        {wallets.map((wallet) => (
          <p key={wallet.id} className="mt-2 text-sm">
            {wallet.packageName}: {wallet.available} livres, {wallet.reserved} reservados, até {formatDate(wallet.validUntil)}
          </p>
        ))}
      </Card>
      <Card>
        <h2 className="font-semibold">Compras</h2>
        {purchases.map((purchase) => (
          <p key={purchase.id} className="mt-2 flex items-center justify-between gap-3 text-sm">
            <span>{purchase.packageName}</span>
            <StatusPill status={purchase.status} kind="payment" />
          </p>
        ))}
      </Card>
      <Card>
        <h2 className="font-semibold">Participantes usados</h2>
        {people.map((person) => (
          <p key={person.id} className="mt-2 text-sm">{person.name}</p>
        ))}
      </Card>
      <Card>
        <h2 className="font-semibold">Aulas</h2>
        {bookings.map((booking) => (
          <p key={booking.id} className="mt-2 flex items-center justify-between gap-3 text-sm">
            <span>{formatWhen(booking.scheduledStart ?? booking.requestedStart)}</span>
            <StatusPill status={booking.status} kind="booking" />
          </p>
        ))}
      </Card>
    </Screen>
  );
}
