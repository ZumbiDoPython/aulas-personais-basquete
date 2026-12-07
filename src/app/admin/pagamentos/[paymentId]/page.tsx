import { Suspense } from "react";
import { PaymentDetail } from "@/components/mock/admin-views";

export default function Page({ params }: { params: Promise<{ paymentId: string }> }) {
  return (
    <Suspense fallback={<p className="px-4 py-6 text-sm text-muted">Carregando…</p>}>
      <PaymentDetail params={params} />
    </Suspense>
  );
}
