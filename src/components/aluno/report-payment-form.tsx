"use client";

import { useActionState } from "react";
import { reportPayment } from "@/app/aluno/compras/actions";

export function ReportPaymentForm({
  paymentId,
  purchaseId,
  canReport,
  receiptName,
  reportedAt,
}: {
  paymentId: string;
  purchaseId: string;
  canReport: boolean;
  receiptName?: string | null;
  reportedAt?: string | null;
}) {
  const [state, action, pending] = useActionState(reportPayment, null);

  if (!canReport) {
    return (
      <section className="rounded-[24px] border border-white/10 bg-card p-5">
        <h2 className="font-semibold">Comprovante</h2>
        {receiptName ? (
          <p className="mt-2 text-sm text-muted">{receiptName}</p>
        ) : (
          <p className="mt-2 text-sm text-muted">Pagamento informado. Aguarde a conferência do professor.</p>
        )}
        {reportedAt ? (
          <p className="mt-1 text-xs text-muted">Informado em {reportedAt}</p>
        ) : null}
      </section>
    );
  }

  return (
    <form action={action} className="grid gap-4 rounded-[24px] border border-white/10 bg-card p-5">
      <input type="hidden" name="paymentId" value={paymentId} />
      <input type="hidden" name="purchaseId" value={purchaseId} />
      <h2 className="font-semibold">Informar pagamento</h2>
      <p className="text-sm text-muted">
        Depois de fazer o Pix, envie o comprovante se quiser e avise o professor.
      </p>
      <label className="grid gap-2 text-sm">
        Comprovante (opcional)
        <input
          name="receipt"
          type="file"
          accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
          className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-court file:px-4 file:py-2 file:text-sm file:font-semibold file:text-court-ink"
        />
      </label>
      <p className="text-xs text-muted">PDF, JPG ou PNG até 5 MB.</p>
      {state?.error ? <p className="text-sm text-red-300">{state.error}</p> : null}
      {state?.ok ? (
        <p className="text-sm text-emerald-300">Pagamento informado. O professor vai conferir.</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-12 items-center justify-center rounded-full bg-court px-5 text-sm font-semibold text-court-ink disabled:opacity-50"
      >
        {pending ? "Enviando…" : "Já fiz o Pix"}
      </button>
    </form>
  );
}
