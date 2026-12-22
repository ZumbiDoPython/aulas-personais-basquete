import { CloseDayForm } from "@/components/admin/close-day-form";
import { openDay } from "@/app/admin/agenda/actions";
import { bookingLabel } from "@/lib/booking";
import { formatDate, formatWhen } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function Page() {
  const supabase = await createClient();
  const { data: closedDays } = await supabase.rpc("pfb_closed_days");
  const { data: bookings } = await supabase
    .from("pfb_bookings")
    .select("id, status, requested_start, scheduled_start, student_notes, buyer_id, pfb_booking_participants(full_name)")
    .order("requested_start", { ascending: true });

  const buyerIds = [...new Set((bookings ?? []).map((item) => item.buyer_id))];
  const { data: profiles } = buyerIds.length
    ? await supabase.from("pfb_profiles").select("id, full_name").in("id", buyerIds)
    : { data: [] };
  const nameById = new Map((profiles ?? []).map((item) => [item.id, item.full_name]));

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Agenda</h1>
        <p className="mt-1 text-sm text-muted">
          Feche os dias em que você não quer receber pedido de aula.
        </p>
      </header>

      <CloseDayForm />

      <section className="rounded-[24px] border border-white/10 bg-card p-5">
        <h2 className="font-semibold">Dias fechados</h2>
        <div className="mt-3 grid gap-3">
          {(closedDays ?? []).map((item: { day: string; reason: string | null }) => {
            const day = String(item.day).slice(0, 10);
            return (
            <div key={day} className="flex items-center justify-between gap-3 text-sm">
              <div>
                <p className="font-medium">{formatDate(day)}</p>
                {item.reason ? <p className="text-muted">{item.reason}</p> : null}
              </div>
              <form action={openDay}>
                <input type="hidden" name="day" value={day} />
                <button type="submit" className="text-court">
                  Reabrir
                </button>
              </form>
            </div>
            );
          })}
          {(closedDays ?? []).length === 0 ? (
            <p className="text-sm text-muted">Nenhum dia fechado.</p>
          ) : null}
        </div>
      </section>

      <section className="grid gap-3">
        <h2 className="font-semibold">Pedidos e aulas</h2>
        {(bookings ?? []).map((booking) => {
          const people = Array.isArray(booking.pfb_booking_participants)
            ? booking.pfb_booking_participants
            : [];
          return (
            <article key={booking.id} className="rounded-[24px] border border-white/10 bg-card p-5">
              <p className="font-semibold">{formatWhen(booking.scheduled_start ?? booking.requested_start)}</p>
              <p className="mt-1 text-sm text-muted">
                {nameById.get(booking.buyer_id) ?? "Aluno"} · {people.map((person) => person.full_name).join(", ")}
              </p>
              <p className="mt-2 text-xs text-muted">{bookingLabel[booking.status] ?? booking.status}</p>
              {booking.student_notes ? <p className="mt-2 text-sm">{booking.student_notes}</p> : null}
            </article>
          );
        })}
        {(bookings ?? []).length === 0 ? (
          <p className="text-sm text-muted">Nenhum pedido ainda.</p>
        ) : null}
      </section>
    </div>
  );
}
