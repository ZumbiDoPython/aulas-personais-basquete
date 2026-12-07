import Link from "next/link";
import type { BookingStatus, PaymentStatus, WalletStatus } from "@/lib/mock/types";

const paymentLabel: Record<PaymentStatus, string> = {
  AWAITING_PAYMENT: "Aguardando Pix",
  PAYMENT_REPORTED: "Em análise",
  CONFIRMED: "Confirmado",
  REJECTED: "Rejeitado",
  CANCELLED: "Cancelado",
};

const bookingLabel: Record<BookingStatus, string> = {
  PENDING: "Aguardando",
  CONFIRMED: "Confirmada",
  REJECTED: "Recusada",
  RESCHEDULE_REQUESTED: "Novo horário",
  COMPLETED: "Realizada",
  CANCELLED: "Cancelada",
  NO_SHOW: "Falta",
};

const walletLabel: Record<WalletStatus, string> = {
  ACTIVE: "Ativa",
  DEPLETED: "Utilizada",
  EXPIRED: "Expirada",
};

function toneFor(status: string) {
  if (status === "CONFIRMED" || status === "ACTIVE" || status === "COMPLETED") {
    return "bg-emerald-400/15 text-emerald-300";
  }
  if (status === "PAYMENT_REPORTED" || status === "PENDING" || status === "RESCHEDULE_REQUESTED") {
    return "bg-court/15 text-court";
  }
  if (status === "REJECTED" || status === "NO_SHOW" || status === "EXPIRED") {
    return "bg-red-400/15 text-red-300";
  }
  return "bg-white/8 text-zinc-300";
}

export function StatusPill({ status, kind }: { status: string; kind: "payment" | "booking" | "wallet" }) {
  const label =
    kind === "payment"
      ? paymentLabel[status as PaymentStatus]
      : kind === "booking"
        ? bookingLabel[status as BookingStatus]
        : walletLabel[status as WalletStatus];
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${toneFor(status)}`}>
      {label}
    </span>
  );
}

export function Screen({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm leading-6 text-muted">{subtitle}</p> : null}
      </header>
      {children}
    </div>
  );
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-[24px] border border-white/10 bg-card p-5 ${className ?? ""}`}>
      {children}
    </section>
  );
}

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-sm text-muted hover:text-foreground">
      {children}
    </Link>
  );
}

export function PrimaryButton({
  children,
  onClick,
  type = "button",
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-12 items-center justify-center rounded-full bg-court px-5 text-sm font-semibold text-court-ink disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  onClick,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className="inline-flex h-12 items-center justify-center rounded-full border border-white/15 px-5 text-sm font-semibold"
    >
      {children}
    </button>
  );
}
