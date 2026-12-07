import { Suspense } from "react";
import { PurchaseDetail } from "@/components/mock/student-purchases";

export default function Page({ params }: { params: Promise<{ purchaseId: string }> }) {
  return (
    <Suspense fallback={<p className="px-4 py-6 text-sm text-muted">Carregando…</p>}>
      <PurchaseDetail params={params} />
    </Suspense>
  );
}
