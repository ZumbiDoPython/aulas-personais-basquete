"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { BackLink, Card, PrimaryButton, Screen, StatusPill } from "@/components/app/bits";
import { formatBrl, formatWhen } from "@/lib/format";
import { useMock } from "@/lib/mock/provider";

export function PurchaseList() {
  const { data, viewerId } = useMock();
  const purchases = data.purchases.filter((item) => item.buyerId === viewerId);

  return (
    <Screen title="Compras" subtitle="O crédito só aparece depois que o professor confirma o Pix.">
      <Link href="/aluno/compras/nova" className="inline-flex h-12 items-center justify-center rounded-full bg-court px-5 text-sm font-semibold text-court-ink">
        Nova compra
      </Link>
      {purchases.map((purchase) => (
        <Link key={purchase.id} href={`/aluno/compras/${purchase.id}`} className="block">
          <Card>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">{purchase.packageName}</h2>
                <p className="mt-1 text-sm text-muted">{formatBrl(purchase.priceCents)}</p>
              </div>
              <StatusPill status={purchase.status} kind="payment" />
            </div>
          </Card>
        </Link>
      ))}
    </Screen>
  );
}

export function NewPurchase() {
  const { data, createPurchase } = useMock();
  const router = useRouter();
  const packages = data.packages.filter((item) => item.active);

  return (
    <Screen title="Nova compra" subtitle="Escolha o pacote. O Pix desta demonstração não movimenta dinheiro real.">
      <BackLink href="/aluno/compras">Voltar</BackLink>
      {packages.map((pack) => (
        <Card key={pack.slug} className="grid gap-3">
          <h2 className="font-semibold">{pack.name}</h2>
          <p className="mt-2 text-2xl font-semibold">{formatBrl(pack.priceCents)}</p>
          <p className="mt-1 text-sm text-muted">{pack.credits} créditos · {pack.people} {pack.people === 1 ? "pessoa" : "pessoas"} por sessão</p>
          <PrimaryButton
            onClick={() => {
              const id = createPurchase(pack.slug);
              router.push(`/aluno/compras/${id}`);
            }}
          >
            Contratar
          </PrimaryButton>
        </Card>
      ))}
    </Screen>
  );
}

export function PurchaseDetail({ params }: { params: Promise<{ purchaseId: string }> }) {
  const { purchaseId } = use(params);
  const { data, reportPayment } = useMock();
  const [feedback, setFeedback] = useState<string | null>(null);
  const purchase = data.purchases.find((item) => item.id === purchaseId);

  if (!purchase) {
    return <Screen title="Compra"><p className="text-sm text-muted">Compra não encontrada.</p></Screen>;
  }

  const canReport = purchase.status === "AWAITING_PAYMENT" || purchase.status === "REJECTED";

  return (
    <Screen title={purchase.packageName} subtitle={formatBrl(purchase.priceCents)}>
      <BackLink href="/aluno/compras">Voltar às compras</BackLink>
      <StatusPill status={purchase.status} kind="payment" />
      {purchase.rejectionReason ? (
        <Card>
          <p className="text-sm font-semibold">Motivo da rejeição</p>
          <p className="mt-1 text-sm text-muted">{purchase.rejectionReason}</p>
        </Card>
      ) : null}
      <Card>
        <h2 className="font-semibold">Pix do professor</h2>
        <dl className="mt-3 grid gap-2 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-muted">Titular</dt><dd>{data.settings.pixHolder}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">Tipo</dt><dd>{data.settings.pixKeyType}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">Chave</dt><dd>{data.settings.pixKey}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">Banco</dt><dd>{data.settings.bankName}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-muted">Chave fictícia, só para a demonstração.</p>
      </Card>
      {purchase.receiptName ? (
        <Card>
          <p className="text-sm font-semibold">Comprovante</p>
          <p className="mt-1 text-sm text-muted">{purchase.receiptName}</p>
          {purchase.reportedAt ? <p className="mt-1 text-xs text-muted">Informado em {formatWhen(purchase.reportedAt)}</p> : null}
          <div className="mt-4 rounded-2xl border border-dashed border-white/15 p-6 text-sm text-muted">
            Pré-visualização de demonstração. Nenhum arquivo real foi enviado.
          </div>
        </Card>
      ) : null}
      {purchase.walletId ? (
        <Link href={`/aluno/carteira/${purchase.walletId}`} className="text-sm text-court">
          Abrir carteira de créditos
        </Link>
      ) : null}
      {canReport ? (
        <PrimaryButton
          onClick={() => {
            reportPayment(purchase.id);
            setFeedback("Pagamento informado. O professor confere na conta dele antes de liberar os créditos.");
          }}
        >
          Já fiz o Pix
        </PrimaryButton>
      ) : null}
      {feedback ? <p className="text-sm text-muted">{feedback}</p> : null}
    </Screen>
  );
}
