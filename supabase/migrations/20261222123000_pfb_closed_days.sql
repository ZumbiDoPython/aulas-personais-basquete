-- Professor fecha dias da agenda. Pedido de aula nesses dias é recusado.

create or replace function public.pfb_coach_id_for_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_coach uuid;
begin
  if auth.uid() is null or not public.pfb_is_admin() then
    raise exception 'PFB_FORBIDDEN';
  end if;

  select id into v_coach
  from public.pfb_coaches
  where profile_id = auth.uid()
    and is_active
  limit 1;

  if v_coach is null then
    select id into v_coach
    from public.pfb_coaches
    where is_active
    order by created_at
    limit 1;
  end if;

  if v_coach is null then
    raise exception 'PFB_COACH_INACTIVE';
  end if;

  return v_coach;
end;
$$;

create or replace function public.pfb_local_day_bounds(p_day date)
returns tstzrange
language sql
immutable
as $$
  select tstzrange(
    (p_day::timestamp at time zone 'America/Sao_Paulo'),
    ((p_day + 1)::timestamp at time zone 'America/Sao_Paulo'),
    '[)'
  );
$$;

create or replace function public.pfb_day_is_closed(p_coach_id uuid, p_day date)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.pfb_coach_blocked_slots as blocked
    where blocked.coach_id = p_coach_id
      and tstzrange(blocked.starts_at, blocked.ends_at, '[)') && public.pfb_local_day_bounds(p_day)
  );
$$;

create or replace function public.pfb_closed_days()
returns table (
  day date,
  reason text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_coach uuid;
begin
  if auth.uid() is null then
    raise exception 'PFB_UNAUTHENTICATED';
  end if;

  select coaches.id into v_coach
  from public.pfb_coaches as coaches
  where coaches.is_active
  order by coaches.created_at
  limit 1;

  if v_coach is null then
    return;
  end if;

  return query
  select
    (blocked.starts_at at time zone 'America/Sao_Paulo')::date as day,
    case when public.pfb_is_admin() then blocked.reason else null end as reason
  from public.pfb_coach_blocked_slots as blocked
  where blocked.coach_id = v_coach
    and blocked.ends_at > now() - interval '1 day'
  order by 1;
end;
$$;

create or replace function public.pfb_close_day(p_day date, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_coach uuid;
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_bounds tstzrange;
begin
  v_coach := public.pfb_coach_id_for_admin();

  if p_day is null then
    raise exception 'PFB_INVALID_DAY';
  end if;

  if p_day < v_today then
    raise exception 'PFB_DAY_IN_PAST';
  end if;

  v_bounds := public.pfb_local_day_bounds(p_day);

  if public.pfb_day_is_closed(v_coach, p_day) then
    raise exception 'PFB_DAY_ALREADY_CLOSED';
  end if;

  if exists (
    select 1
    from public.pfb_bookings
    where coach_id = v_coach
      and status = 'CONFIRMED'
      and scheduled_start is not null
      and scheduled_end is not null
      and tstzrange(scheduled_start, scheduled_end, '[)') && v_bounds
  ) then
    raise exception 'PFB_DAY_HAS_CLASS';
  end if;

  insert into public.pfb_coach_blocked_slots (
    coach_id, starts_at, ends_at, kind, reason, created_by
  )
  values (
    v_coach,
    lower(v_bounds),
    upper(v_bounds),
    'BLOCK',
    nullif(trim(coalesce(p_reason, '')), ''),
    auth.uid()
  );
end;
$$;

create or replace function public.pfb_open_day(p_day date)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_coach uuid;
  v_bounds tstzrange;
  v_deleted integer;
begin
  v_coach := public.pfb_coach_id_for_admin();

  if p_day is null then
    raise exception 'PFB_INVALID_DAY';
  end if;

  v_bounds := public.pfb_local_day_bounds(p_day);

  delete from public.pfb_coach_blocked_slots
  where coach_id = v_coach
    and tstzrange(starts_at, ends_at, '[)') && v_bounds;

  get diagnostics v_deleted = row_count;
  if v_deleted = 0 then
    raise exception 'PFB_DAY_NOT_CLOSED';
  end if;
end;
$$;

create or replace function public.pfb_create_booking(
  p_wallet_id uuid,
  p_local_start text,
  p_participant_names text[],
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_wallet public.pfb_package_wallets%rowtype;
  v_settings public.pfb_business_settings%rowtype;
  v_start timestamptz;
  v_end timestamptz;
  v_day date;
  v_people integer;
  v_needed integer;
  v_name text;
  v_booking_id uuid;
  v_admin uuid;
begin
  if v_user is null then
    raise exception 'PFB_UNAUTHENTICATED';
  end if;

  select * into v_wallet
  from public.pfb_package_wallets
  where id = p_wallet_id
  for update;

  if not found or v_wallet.buyer_id <> v_user then
    raise exception 'PFB_WALLET_NOT_FOUND';
  end if;

  if v_wallet.status <> 'ACTIVE' or (now() at time zone 'America/Sao_Paulo')::date > v_wallet.valid_until then
    raise exception 'PFB_WALLET_INACTIVE';
  end if;

  if v_wallet.available_credits < 1 then
    raise exception 'PFB_INSUFFICIENT_CREDITS';
  end if;

  begin
    v_start := (trim(p_local_start)::timestamp at time zone 'America/Sao_Paulo');
  exception when others then
    raise exception 'PFB_INVALID_START';
  end;

  select * into v_settings
  from public.pfb_business_settings
  where coach_id = v_wallet.coach_id;

  if not found then
    raise exception 'PFB_SETTINGS_MISSING';
  end if;

  if v_start < now() + make_interval(hours => v_settings.min_booking_lead_hours) then
    raise exception 'PFB_LEAD_TIME';
  end if;

  v_day := (v_start at time zone 'America/Sao_Paulo')::date;
  if public.pfb_day_is_closed(v_wallet.coach_id, v_day) then
    raise exception 'PFB_DAY_CLOSED';
  end if;

  v_needed := case v_wallet.modality
    when 'INDIVIDUAL' then 1
    when 'DUO' then 2
    else 3
  end;

  v_people := coalesce(array_length(p_participant_names, 1), 0);
  if v_people <> v_needed then
    raise exception 'PFB_PARTICIPANT_COUNT';
  end if;

  foreach v_name in array p_participant_names loop
    if length(trim(v_name)) = 0 then
      raise exception 'PFB_PARTICIPANT_NAME';
    end if;
  end loop;

  v_end := v_start + make_interval(mins => v_settings.session_duration_minutes);

  insert into public.pfb_bookings (
    wallet_id, buyer_id, coach_id, modality, status,
    requested_start, requested_end, duration_minutes, student_notes
  )
  values (
    v_wallet.id, v_user, v_wallet.coach_id, v_wallet.modality, 'PENDING',
    v_start, v_end, v_settings.session_duration_minutes, nullif(trim(coalesce(p_notes, '')), '')
  )
  returning id into v_booking_id;

  insert into public.pfb_booking_participants (booking_id, full_name)
  select v_booking_id, trim(name)
  from unnest(p_participant_names) as name;

  insert into public.pfb_notifications (user_id, type, title, body, entity_type, entity_id)
  values (
    v_user,
    'BOOKING_REQUESTED',
    'Pedido enviado',
    'O horário ainda não reserva crédito. O professor vai analisar.',
    'booking',
    v_booking_id
  );

  for v_admin in
    select user_id from public.pfb_user_roles where role = 'ADMIN'
  loop
    insert into public.pfb_notifications (user_id, type, title, body, entity_type, entity_id)
    values (
      v_admin,
      'BOOKING_REQUESTED',
      'Aula solicitada',
      'Um aluno pediu horário.',
      'booking',
      v_booking_id
    );
  end loop;

  return v_booking_id;
end;
$$;

revoke all on function public.pfb_coach_id_for_admin() from public, anon, authenticated;
revoke all on function public.pfb_local_day_bounds(date) from public, anon;
revoke all on function public.pfb_day_is_closed(uuid, date) from public, anon, authenticated;
revoke all on function public.pfb_closed_days() from public, anon;
revoke all on function public.pfb_close_day(date, text) from public, anon;
revoke all on function public.pfb_open_day(date) from public, anon;
revoke all on function public.pfb_create_booking(uuid, text, text[], text) from public, anon;

grant execute on function public.pfb_closed_days() to authenticated;
grant execute on function public.pfb_close_day(date, text) to authenticated;
grant execute on function public.pfb_open_day(date) to authenticated;
grant execute on function public.pfb_create_booking(uuid, text, text[], text) to authenticated;
