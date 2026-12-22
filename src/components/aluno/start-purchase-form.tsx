"use client";

import { useFormStatus } from "react-dom";
import { startPurchase } from "@/app/aluno/compras/actions";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-12 w-full items-center justify-center rounded-full bg-court px-6 text-sm font-semibold text-court-ink disabled:opacity-50 sm:w-auto"
    >
      {pending ? "Abrindo compra…" : label}
    </button>
  );
}

export function StartPurchaseForm({
  slug,
  label = "Contratar agora",
}: {
  slug: string;
  label?: string;
}) {
  return (
    <form action={startPurchase}>
      <input type="hidden" name="slug" value={slug} />
      <SubmitButton label={label} />
    </form>
  );
}
