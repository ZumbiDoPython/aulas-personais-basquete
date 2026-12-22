import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { bookingLabel } from "@/lib/booking";
import { formatWhen } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default function Page({ params }: { params: Promise<{ bookingId: string }> }) {
  return (
    <Suspense fallback={<p className="px-4 py-6 text-sm text-muted">Carregando…</p>}>
      <BookingDetails params={params} />
    </Suspense>
  );
}

async function BookingDetails({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: booking } = await supabase
    .from("pfb_bookings")
    .select(
      "id, status, requested_start, scheduled_start, proposed_start, duration_minutes, student_notes, rejection_reason, pfb_booking_participants(full_name)",
    )
    .eq("id", bookingId)
    .eq("buyer_id", user.id)
    .maybeSingle();

  if (!booking) notFound();

  const people = Array.isArray(booking.pfb_booking_participants)
    ? booking.pfb_booking_participants
    : [];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
      <Link href="/aluno/agenda" className="text-sm text-muted hover:text-foreground">
        Voltar à agenda
      </Link>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Aula</h1>
        <p className="mt-1 text-sm text-muted">{bookingLabel[booking.status] ?? booking.status}</p>
      </header>
      <section className="rounded-[24px] border border-white/10 bg-card p-5">
        <p className="text-lg font-semibold">
          {formatWhen(booking.scheduled_start ?? booking.proposed_start ?? booking.requested_start)}
        </p>
        <p className="mt-3 text-sm text-muted">{people.map((person) => person.full_name).join(", ")}</p>
        <p className="mt-2 text-sm text-muted">{booking.duration_minutes} minutos</p>
        {booking.student_notes ? <p className="mt-3 text-sm">{booking.student_notes}</p> : null}
        {booking.rejection_reason ? <p className="mt-3 text-sm text-red-300">{booking.rejection_reason}</p> : null}
      </section>
    </div>
  );
}
