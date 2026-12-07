import { Suspense } from "react";
import { StudentDetail } from "@/components/mock/admin-views";

export default function Page({ params }: { params: Promise<{ studentId: string }> }) {
  return (
    <Suspense fallback={<p className="px-4 py-6 text-sm text-muted">Carregando…</p>}>
      <StudentDetail params={params} />
    </Suspense>
  );
}
