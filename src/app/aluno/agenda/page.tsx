import Link from "next/link";
import { bookingLabel } from "@/lib/booking";
import { formatDate, formatWhen } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function Page() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: bookings } = await supabase
    .from("pfb_bookings")
    .select("id, status, requested_start, scheduled_start, proposed_start, pfb_booking_participants(full_name)")
    .eq("buyer_id", user.id)
    .order("requested_start", { ascending: false });

  const { data: closedDays } = await supabase.rpc("pfb_closed_days");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Agenda</h1>
        <p className="mt-1 text-sm text-muted">
          O pedido não reserva crédito. A reserva acontece quando o professor confirma.
        </p>
      </header>
      <Link
        href="/aluno/agenda/nova"
        className="inline-flex h-12 items-center justify-center rounded-full bg-court px-5 text-sm font-semibold text-court-ink"
      >
        Pedir horário
      </Link>
      {(closedDays ?? []).length > 0 ? (
        <p className="text-sm text-muted">
          Dias fechados: {(closedDays ?? []).map((item: { day: string }) => formatDate(String(item.day).slice(0, 10))).join(", ")}
        </p>
      ) : null}
      {(bookings ?? []).map((booking) => {
        const people = Array.isArray(booking.pfb_booking_participants)
          ? booking.pfb_booking_participants
          : [];
        return (
          <Link
            key={booking.id}
            href={`/aluno/agenda/${booking.id}`}
            className="block rounded-[24px] border border-white/10 bg-card p-5"
          >
            <p className="font-semibold">
              {formatWhen(booking.scheduled_start ?? booking.proposed_start ?? booking.requested_start)}
            </p>
            <p className="mt-1 text-sm text-muted">{people.map((person) => person.full_name).join(", ")}</p>
            <p className="mt-2 text-xs text-muted">{bookingLabel[booking.status] ?? booking.status}</p>
          </Link>
        );
      })}
      {(bookings ?? []).length === 0 ? (
        <p className="text-sm text-muted">Nenhum pedido ainda.</p>
      ) : null}
    </div>
  );
}
