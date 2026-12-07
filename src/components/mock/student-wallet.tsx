"use client";

import Link from "next/link";
import { use } from "react";
import { BackLink, Card, Screen, StatusPill } from "@/components/app/bits";
import { formatDate, formatWhen } from "@/lib/format";
import { useMock } from "@/lib/mock/provider";

const entryLabel = {
  ISSUED: "Créditos liberados",
  RESERVE: "Reservado",
  RELEASE: "Devolvido",
  CONSUME: "Consumido",
  FORFEIT: "Encerrado pela validade",
};

export function WalletList() {
  const { data, viewerId } = useMock();
  const wallets = data.wallets.filter((item) => item.buyerId === viewerId);

  return (
    <Screen title="Carteiras" subtitle="Cada compra fica separada, com a própria validade.">
      {wallets.map((wallet) => (
        <Link key={wallet.id} href={`/aluno/carteira/${wallet.id}`} className="block">
          <Card>
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-semibold">{wallet.packageName}</h2>
              <StatusPill status={wallet.status} kind="wallet" />
            </div>
            <dl className="mt-4 grid grid-cols-4 gap-2 text-center text-sm">
              <div>
                <dt className="text-xs text-muted">Total</dt>
                <dd className="text-lg font-semibold">{wallet.total}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Usados</dt>
                <dd className="text-lg font-semibold">{wallet.consumed}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Reservados</dt>
                <dd className="text-lg font-semibold">{wallet.reserved}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Livres</dt>
                <dd className="text-lg font-semibold">{wallet.available}</dd>
              </div>
            </dl>
            <p className="mt-3 text-sm text-muted">Validade {formatDate(wallet.validUntil)}</p>
          </Card>
        </Link>
      ))}
    </Screen>
  );
}

export function WalletDetail({ params }: { params: Promise<{ walletId: string }> }) {
  const { walletId } = use(params);
  const { data } = useMock();
  const wallet = data.wallets.find((item) => item.id === walletId);
  const entries = data.entries
    .filter((item) => item.walletId === walletId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (!wallet) {
    return (
      <Screen title="Carteira">
        <p className="text-sm text-muted">Essa carteira não está na demonstração.</p>
      </Screen>
    );
  }

  return (
    <Screen title={wallet.packageName} subtitle={`Válida até ${formatDate(wallet.validUntil)}`}>
      <BackLink href="/aluno/carteira">Voltar às carteiras</BackLink>
      <div className="flex items-center justify-between">
        <StatusPill status={wallet.status} kind="wallet" />
        <p className="text-sm text-muted">
          {wallet.available} livres · {wallet.reserved} reservados · {wallet.consumed} usados
        </p>
      </div>
      <Card>
        <h2 className="font-semibold">Extrato</h2>
        <ul className="mt-3 divide-y divide-white/10">
          {entries.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 py-3 text-sm">
              <span>
                <span className="block">{entryLabel[item.type]}</span>
                <span className="text-muted">{item.description}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-semibold">{item.quantity}</span>
                <span className="text-xs text-muted">{formatWhen(item.createdAt)}</span>
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </Screen>
  );
}
