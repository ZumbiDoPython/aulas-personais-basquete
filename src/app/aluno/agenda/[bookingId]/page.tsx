import { Suspense } from "react";
import { AgendaDetail } from "@/components/mock/student-agenda";

export default function Page({ params }: { params: Promise<{ bookingId: string }> }) {
  return (
    <Suspense fallback={<p className="px-4 py-6 text-sm text-muted">Carregando…</p>}>
      <AgendaDetail params={params} />
    </Suspense>
  );
}
