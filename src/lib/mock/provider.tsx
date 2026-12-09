"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { todayInSaoPaulo } from "@/lib/format";
import { cloneInitial, demoStudentId } from "./initial";
import type {
  Booking,
  CreditEntry,
  MockData,
  MockSnapshot,
  PaymentStatus,
  Role,
  Wallet,
  WalletStatus,
} from "./types";

const storageKey = "pfb-mock-v2";

type BookingInput = {
  walletId: string;
  start: string;
  participantNames: string[];
  notes?: string;
};

type MockApi = {
  ready: boolean;
  role: Role | null;
  data: MockData;
  viewerId: string;
  roleRef: React.RefObject<Role | null>;
  enter: (role: Role) => void;
  leave: () => void;
  reset: () => void;
  createPurchase: (slug: string) => string;
  reportPayment: (purchaseId: string) => void;
  confirmPayment: (purchaseId: string) => void;
  rejectPayment: (purchaseId: string, reason: string) => void;
  createBooking: (input: BookingInput) => { id?: string; error?: string };
  cancelBooking: (bookingId: string, actor: Role) => { error?: string; message?: string };
  acceptProposal: (bookingId: string) => { error?: string };
  confirmBooking: (bookingId: string) => { error?: string };
  rejectBooking: (bookingId: string, reason: string) => void;
  completeBooking: (bookingId: string) => { error?: string };
  markNoShow: (bookingId: string) => { error?: string };
  updateSettings: (patch: Partial<MockData["settings"]>) => void;
  togglePackage: (slug: string) => void;
};

const MockContext = createContext<MockApi | null>(null);

function walletStatus(wallet: Wallet): WalletStatus {
  if (wallet.available === 0 && wallet.reserved === 0 && wallet.expired === 0) {
    return "DEPLETED";
  }
  if (wallet.available === 0 && wallet.reserved === 0 && wallet.expired > 0) {
    return "EXPIRED";
  }
  if (todayInSaoPaulo() > wallet.validUntil && wallet.reserved === 0) {
    return "EXPIRED";
  }
  return "ACTIVE";
}

function addMonths(day: string, months: number) {
  const [year, month, date] = day.split("-").map(Number);
  const cursor = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 0)).getUTCDate();
  const safeDay = Math.min(date, lastDay);
  const result = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), safeDay));
  return result.toISOString().slice(0, 10);
}

function moveCredit(wallet: Wallet, type: CreditEntry["type"], quantity: number) {
  if (type === "ISSUED") wallet.available += quantity;
  if (type === "RESERVE") {
    wallet.available -= quantity;
    wallet.reserved += quantity;
  }
  if (type === "RELEASE") {
    wallet.reserved -= quantity;
    wallet.available += quantity;
  }
  if (type === "CONSUME") {
    wallet.reserved -= quantity;
    wallet.consumed += quantity;
  }
  if (type === "FORFEIT") {
    wallet.reserved -= quantity;
    wallet.expired += quantity;
  }
  wallet.status = walletStatus(wallet);
}

function entry(
  walletId: string,
  type: CreditEntry["type"],
  quantity: number,
  description: string,
  bookingId?: string,
): CreditEntry {
  return {
    id: crypto.randomUUID(),
    walletId,
    type,
    quantity,
    description,
    createdAt: new Date().toISOString(),
    bookingId,
  };
}

function notice(
  audience: "student" | "admin",
  title: string,
  body: string,
  href: string,
  buyerId?: string,
) {
  return {
    id: crypto.randomUUID(),
    audience,
    buyerId,
    title,
    body,
    createdAt: new Date().toISOString(),
    href,
  };
}

export function MockProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState<Role | null>(null);
  const [data, setData] = useState<MockData>(initialSafe);
  const roleRef = useRef<Role | null>(null);

  function applyRole(next: Role | null) {
    roleRef.current = next;
    setRole(next);
  }

  useEffect(() => {
    const stored = window.sessionStorage.getItem(storageKey);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as MockSnapshot;
        if (parsed.data?.wallets && parsed.data.settings) {
          applyRole(parsed.role);
          setData(parsed.data);
        }
      } catch {
        window.sessionStorage.removeItem(storageKey);
      }
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const snapshot: MockSnapshot = { role, data };
    window.sessionStorage.setItem(storageKey, JSON.stringify(snapshot));
  }, [ready, role, data]);

  const api = useMemo<MockApi>(() => {
    const update = (recipe: (draft: MockData) => void) => {
      setData((current) => {
        const draft = structuredClone(current);
        recipe(draft);
        return draft;
      });
    };

    return {
      ready,
      role,
      data,
      viewerId: demoStudentId,
      roleRef,
      enter: (next) => applyRole(next),
      leave: () => applyRole(null),
      reset: () => {
        applyRole(null);
        setData(cloneInitial());
        window.sessionStorage.removeItem(storageKey);
      },
      createPurchase: (slug) => {
        const id = `p-${crypto.randomUUID().slice(0, 8)}`;
        update((draft) => {
          const pack = draft.packages.find((item) => item.slug === slug && item.active);
          if (!pack) return;
          draft.purchases.unshift({
            id,
            buyerId: demoStudentId,
            packageName: pack.name,
            modality: pack.modality,
            people: pack.people,
            priceCents: pack.priceCents,
            credits: pack.credits,
            validityMonths: pack.validityMonths,
            status: "AWAITING_PAYMENT",
            createdAt: new Date().toISOString(),
          });
          draft.notices.unshift(
            notice("student", "Compra iniciada", `${pack.name} está aguardando o Pix.`, `/aluno/compras/${id}`, demoStudentId),
            notice("admin", "Nova compra", `Marina Alves iniciou ${pack.name}.`, `/admin/pagamentos/${id}`),
          );
        });
        return id;
      },
      reportPayment: (purchaseId) => {
        update((draft) => {
          const purchase = draft.purchases.find((item) => item.id === purchaseId);
          if (!purchase) return;
          if (purchase.status !== "AWAITING_PAYMENT" && purchase.status !== "REJECTED") return;
          purchase.status = "PAYMENT_REPORTED";
          purchase.reportedAt = new Date().toISOString();
          purchase.rejectionReason = undefined;
          purchase.receiptName = purchase.receiptName ?? "comprovante-demo.pdf";
          draft.notices.unshift(
            notice("admin", "Pagamento informado", `${studentName(draft, purchase.buyerId)} informou o Pix de ${purchase.packageName}.`, `/admin/pagamentos/${purchase.id}`),
          );
        });
      },
      confirmPayment: (purchaseId) => {
        update((draft) => {
          const purchase = draft.purchases.find((item) => item.id === purchaseId);
          if (!purchase || purchase.status !== "PAYMENT_REPORTED" || purchase.walletId) return;
          const walletId = `w-${crypto.randomUUID().slice(0, 8)}`;
          const today = todayInSaoPaulo();
          purchase.status = "CONFIRMED" satisfies PaymentStatus;
          purchase.confirmedAt = new Date().toISOString();
          purchase.walletId = walletId;
          const wallet: Wallet = {
            id: walletId,
            purchaseId: purchase.id,
            buyerId: purchase.buyerId,
            packageName: purchase.packageName,
            modality: purchase.modality,
            people: purchase.people,
            total: purchase.credits,
            available: purchase.credits,
            reserved: 0,
            consumed: 0,
            expired: 0,
            activatedAt: purchase.confirmedAt,
            validUntil: addMonths(today, purchase.validityMonths),
            status: "ACTIVE",
          };
          draft.wallets.unshift(wallet);
          draft.entries.unshift(
            entry(walletId, "ISSUED", purchase.credits, "Pagamento confirmado"),
          );
          draft.notices.unshift(
            notice("student", "Pagamento confirmado", `${purchase.packageName}: ${purchase.credits} créditos liberados.`, `/aluno/carteira/${walletId}`, purchase.buyerId),
          );
        });
      },
      rejectPayment: (purchaseId, reason) => {
        update((draft) => {
          const purchase = draft.purchases.find((item) => item.id === purchaseId);
          if (!purchase || purchase.status !== "PAYMENT_REPORTED") return;
          purchase.status = "REJECTED";
          purchase.rejectionReason = reason.trim() || "Pagamento não localizado.";
          draft.notices.unshift(
            notice("student", "Pagamento rejeitado", purchase.rejectionReason, `/aluno/compras/${purchase.id}`, purchase.buyerId),
          );
        });
      },
      createBooking: (input) => {
        const wallet = data.wallets.find((item) => item.id === input.walletId);
        if (!wallet || wallet.buyerId !== demoStudentId) return { error: "Carteira indisponível." };
        if (wallet.status !== "ACTIVE" || todayInSaoPaulo() > wallet.validUntil) {
          return { error: "Essa carteira não aceita novos pedidos." };
        }
        if (wallet.available < 1) return { error: "Sem crédito disponível nessa carteira." };
        if (input.participantNames.length !== wallet.people) {
          return { error: `Informe exatamente ${wallet.people} participante(s).` };
        }
        const start = new Date(input.start);
        if (Number.isNaN(start.getTime())) return { error: "Data inválida." };
        const leadMs = data.settings.minBookingLeadHours * 60 * 60 * 1000;
        if (start.getTime() - Date.now() < leadMs) {
          return { error: `Peça com pelo menos ${data.settings.minBookingLeadHours} horas de antecedência.` };
        }
        const id = `b-${crypto.randomUUID().slice(0, 8)}`;
        update((draft) => {
          const people = draft.participants.filter((item) => input.participantNames.includes(item.name) && item.ownerId === demoStudentId);
          const participants = input.participantNames.map((name) => {
            const saved = people.find((item) => item.name === name);
            return { name, phone: saved?.phone };
          });
          const booking: Booking = {
            id,
            walletId: input.walletId,
            buyerId: demoStudentId,
            status: "PENDING",
            requestedStart: input.start,
            durationMinutes: draft.settings.sessionDurationMinutes,
            participants,
            studentNotes: input.notes?.trim() || undefined,
          };
          draft.bookings.unshift(booking);
          draft.notices.unshift(
            notice("admin", "Aula solicitada", `Marina Alves pediu um horário em ${booking.participants.map((item) => item.name).join(", ")}.`, "/admin/agenda"),
            notice("student", "Pedido enviado", "O horário ainda não reserva crédito. O professor vai analisar.", `/aluno/agenda/${id}`, demoStudentId),
          );
        });
        return { id };
      },
      cancelBooking: (bookingId, actor) => {
        let message = "Pedido cancelado.";
        let error: string | undefined;
        update((draft) => {
          const booking = draft.bookings.find((item) => item.id === bookingId);
          const wallet = booking && draft.wallets.find((item) => item.id === booking.walletId);
          if (!booking || !wallet) {
            error = "Aula não encontrada.";
            return;
          }
          if (booking.status === "PENDING" || booking.status === "RESCHEDULE_REQUESTED") {
            booking.status = "CANCELLED";
            message = "Pedido cancelado. Nenhum crédito foi mexido.";
            return;
          }
          if (booking.status !== "CONFIRMED" || !booking.scheduledStart) {
            error = "Essa aula não pode ser cancelada.";
            return;
          }
          const hours = (new Date(booking.scheduledStart).getTime() - Date.now()) / 36e5;
          const refundByTime = hours >= draft.settings.cancelRefundLeadHours;
          const refund = actor === "admin" ? true : refundByTime;
          const expired = todayInSaoPaulo() > wallet.validUntil;
          booking.status = "CANCELLED";
          if (refund && expired) {
            moveCredit(wallet, "FORFEIT", 1);
            draft.entries.unshift(entry(wallet.id, "FORFEIT", 1, "Reserva encerrada porque a carteira já venceu", booking.id));
            message = "Aula cancelada. A carteira já venceu, então o crédito não voltou.";
          } else if (refund) {
            moveCredit(wallet, "RELEASE", 1);
            draft.entries.unshift(entry(wallet.id, "RELEASE", 1, actor === "admin" ? "Professor cancelou e devolveu o crédito" : "Cancelamento no prazo", booking.id));
            message = "Aula cancelada e crédito devolvido.";
          } else {
            moveCredit(wallet, "CONSUME", 1);
            draft.entries.unshift(entry(wallet.id, "CONSUME", 1, "Cancelamento com menos de 12 horas", booking.id));
            message = "Aula cancelada. O crédito foi consumido por falta de antecedência.";
          }
          const audience = actor === "admin" ? "student" : "admin";
          draft.notices.unshift(
            notice(audience, "Aula cancelada", message, actor === "admin" ? `/aluno/agenda/${booking.id}` : "/admin/agenda", booking.buyerId),
          );
        });
        return { error, message: error ? undefined : message };
      },
      acceptProposal: (bookingId) => {
        let error: string | undefined;
        update((draft) => {
          const booking = draft.bookings.find((item) => item.id === bookingId);
          const wallet = booking && draft.wallets.find((item) => item.id === booking.walletId);
          if (!booking || !wallet || booking.status !== "RESCHEDULE_REQUESTED" || !booking.proposedStart) {
            error = "Não há sugestão para aceitar.";
            return;
          }
          if (wallet.available < 1 || todayInSaoPaulo() > wallet.validUntil) {
            error = "A carteira não tem crédito disponível dentro da validade.";
            return;
          }
          booking.status = "CONFIRMED";
          booking.scheduledStart = booking.proposedStart;
          moveCredit(wallet, "RESERVE", 1);
          draft.entries.unshift(entry(wallet.id, "RESERVE", 1, "Sugestão aceita e crédito reservado", booking.id));
          draft.notices.unshift(
            notice("admin", "Horário aceito", "Marina Alves aceitou o horário sugerido.", "/admin/agenda"),
          );
        });
        return { error };
      },
      confirmBooking: (bookingId) => {
        let error: string | undefined;
        update((draft) => {
          const booking = draft.bookings.find((item) => item.id === bookingId);
          const wallet = booking && draft.wallets.find((item) => item.id === booking.walletId);
          if (!booking || !wallet || booking.status !== "PENDING") {
            error = "Esse pedido não está aguardando análise.";
            return;
          }
          if (wallet.available < 1) {
            error = "Sem crédito disponível para confirmar.";
            return;
          }
          if (todayInSaoPaulo() > wallet.validUntil) {
            error = "A carteira venceu. Não dá para confirmar.";
            return;
          }
          booking.status = "CONFIRMED";
          booking.scheduledStart = booking.requestedStart;
          moveCredit(wallet, "RESERVE", 1);
          draft.entries.unshift(entry(wallet.id, "RESERVE", 1, "Aula confirmada", booking.id));
          draft.notices.unshift(
            notice("student", "Aula confirmada", "O horário foi confirmado e um crédito ficou reservado.", `/aluno/agenda/${booking.id}`, booking.buyerId),
          );
        });
        return { error };
      },
      rejectBooking: (bookingId, reason) => {
        update((draft) => {
          const booking = draft.bookings.find((item) => item.id === bookingId);
          if (!booking || (booking.status !== "PENDING" && booking.status !== "RESCHEDULE_REQUESTED")) return;
          booking.status = "REJECTED";
          booking.rejectionReason = reason.trim() || "Horário indisponível.";
          draft.notices.unshift(
            notice("student", "Aula recusada", booking.rejectionReason, `/aluno/agenda/${booking.id}`, booking.buyerId),
          );
        });
      },
      completeBooking: (bookingId) => settle(update, bookingId, "COMPLETED", "Aula realizada"),
      markNoShow: (bookingId) => settle(update, bookingId, "NO_SHOW", "Falta sem aviso"),
      updateSettings: (patch) => {
        update((draft) => {
          draft.settings = { ...draft.settings, ...patch };
          if (draft.settings.sessionDurationMinutes < 1) draft.settings.sessionDurationMinutes = 1;
        });
      },
      togglePackage: (slug) => {
        update((draft) => {
          const pack = draft.packages.find((item) => item.slug === slug);
          if (pack) pack.active = !pack.active;
        });
      },
    };
  }, [ready, role, data]);

  return <MockContext.Provider value={api}>{children}</MockContext.Provider>;
}

function settle(
  update: (recipe: (draft: MockData) => void) => void,
  bookingId: string,
  status: "COMPLETED" | "NO_SHOW",
  description: string,
) {
  let error: string | undefined;
  update((draft) => {
    const booking = draft.bookings.find((item) => item.id === bookingId);
    const wallet = booking && draft.wallets.find((item) => item.id === booking.walletId);
    if (!booking || !wallet || booking.status !== "CONFIRMED") {
      error = "Só uma aula confirmada pode ser encerrada.";
      return;
    }
    booking.status = status;
    moveCredit(wallet, "CONSUME", 1);
    draft.entries.unshift(entry(wallet.id, "CONSUME", 1, description, booking.id));
    draft.notices.unshift(
      notice("student", description, "O crédito reservado foi consumido.", `/aluno/agenda/${booking.id}`, booking.buyerId),
    );
  });
  return { error };
}

function studentName(data: MockData, buyerId: string) {
  return data.students.find((item) => item.id === buyerId)?.name ?? "Aluno";
}

const initialSafe = cloneInitial();

export function useMock() {
  const context = useContext(MockContext);
  if (!context) throw new Error("useMock fora do provedor");
  return context;
}
