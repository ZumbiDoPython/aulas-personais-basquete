import { Suspense } from "react";
import { WalletDetail } from "@/components/mock/student-wallet";

export default function Page({ params }: { params: Promise<{ walletId: string }> }) {
  return (
    <Suspense fallback={<p className="px-4 py-6 text-sm text-muted">Carregando…</p>}>
      <WalletDetail params={params} />
    </Suspense>
  );
}
