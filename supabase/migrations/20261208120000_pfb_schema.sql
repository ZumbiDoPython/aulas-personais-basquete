-- Personal Flex Basquete
-- Esquema no projeto Supabase compartilhado.
-- Prefixo pfb_ para não colidir com bookings, is_admin e as tabelas dos outros sistemas.

create extension if not exists btree_gist;

do $$ begin
  create type public.pfb_user_role as enum ('ADMIN', 'STUDENT');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.pfb_modality as enum ('INDIVIDUAL', 'DUO', 'TRIO');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.pfb_pix_key_type as enum ('CPF', 'CNPJ', 'EMAIL', 'PHONE', 'RANDOM');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.pfb_payment_status as enum ('AWAITING_PAYMENT', 'PAYMENT_REPORTED', 'CONFIRMED', 'REJECTED', 'CANCELLED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.pfb_wallet_status as enum ('ACTIVE', 'DEPLETED', 'EXPIRED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.pfb_booking_status as enum ('PENDING', 'CONFIRMED', 'REJECTED', 'RESCHEDULE_REQUESTED', 'COMPLETED', 'CANCELLED', 'NO_SHOW');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.pfb_credit_tx_type as enum ('ISSUED', 'RESERVE', 'RELEASE', 'CONSUME', 'EXPIRE', 'FORFEIT');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.pfb_block_kind as enum ('BLOCK', 'VACATION');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.pfb_notification_type as enum (
    'PURCHASE_CREATED', 'PAYMENT_REPORTED', 'PAYMENT_CONFIRMED', 'PAYMENT_REJECTED',
    'BOOKING_REQUESTED', 'BOOKING_CONFIRMED', 'BOOKING_REJECTED', 'BOOKING_CHANGE_PROPOSED', 'BOOKING_CANCELLED'
  );
exception when duplicate_object then null; end $$;

create or replace function public.pfb_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.pfb_add_months(activated_at timestamptz, months integer)
returns date
language sql
immutable
as $$
  select ((activated_at at time zone 'America/Sao_Paulo')::date + make_interval(months => months))::date;
$$;

create table if not exists public.pfb_profiles (
  id uuid primary key references auth.users (id) on delete restrict,
  full_name text not null,
  phone text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pfb_user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.pfb_profiles (id) on delete cascade,
  role public.pfb_user_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create table if not exists public.pfb_coaches (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.pfb_profiles (id) on delete restrict,
  display_name text not null default '',
  bio text not null default '',
  phone text not null default '',
  email text not null default '',
  photo_path text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pfb_business_settings (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null unique references public.pfb_coaches (id) on delete restrict,
  pix_holder_name text not null default '',
  pix_key_type public.pfb_pix_key_type,
  pix_key text not null default '',
  bank_name text not null default '',
  pix_instructions text not null default '',
  min_booking_lead_hours integer not null default 24 check (min_booking_lead_hours >= 0),
  cancel_refund_lead_hours integer not null default 12 check (cancel_refund_lead_hours >= 0),
  default_validity_months integer not null default 6 check (default_validity_months > 0),
  expiry_warning_days integer not null default 30 check (expiry_warning_days >= 0),
  session_duration_minutes integer not null default 60 check (session_duration_minutes > 0),
  buffer_minutes integer not null default 0 check (buffer_minutes >= 0),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.pfb_profiles (id)
);

create table if not exists public.pfb_packages (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.pfb_coaches (id) on delete restrict,
  name text not null,
  modality public.pfb_modality not null,
  price_cents integer not null check (price_cents > 0),
  credit_quantity integer not null check (credit_quantity > 0),
  validity_months integer not null check (validity_months > 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pfb_purchases (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.pfb_profiles (id) on delete restrict,
  coach_id uuid not null references public.pfb_coaches (id) on delete restrict,
  package_id uuid not null references public.pfb_packages (id) on delete restrict,
  package_name text not null,
  modality public.pfb_modality not null,
  price_cents integer not null check (price_cents > 0),
  credit_quantity integer not null check (credit_quantity > 0),
  validity_months integer not null check (validity_months > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.pfb_payments (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null unique references public.pfb_purchases (id) on delete restrict,
  status public.pfb_payment_status not null default 'AWAITING_PAYMENT',
  reported_at timestamptz,
  confirmed_at timestamptz,
  confirmed_by uuid references public.pfb_profiles (id),
  rejected_at timestamptz,
  rejected_by uuid references public.pfb_profiles (id),
  rejection_reason text,
  cancelled_at timestamptz,
  cancelled_by uuid references public.pfb_profiles (id)
);

create index if not exists pfb_payments_queue_idx
  on public.pfb_payments (status, reported_at);

create table if not exists public.pfb_payment_receipts (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.pfb_payments (id) on delete restrict,
  storage_path text not null unique,
  original_name text not null,
  mime_type text not null check (mime_type in ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  uploaded_by uuid not null references public.pfb_profiles (id),
  uploaded_at timestamptz not null default now(),
  is_current boolean not null default true
);

create unique index if not exists pfb_payment_receipts_one_current_idx
  on public.pfb_payment_receipts (payment_id)
  where is_current;

create table if not exists public.pfb_package_wallets (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null unique references public.pfb_purchases (id) on delete restrict,
  buyer_id uuid not null references public.pfb_profiles (id) on delete restrict,
  coach_id uuid not null references public.pfb_coaches (id) on delete restrict,
  package_id uuid not null references public.pfb_packages (id) on delete restrict,
  modality public.pfb_modality not null,
  total_credits integer not null check (total_credits > 0),
  available_credits integer not null check (available_credits >= 0),
  reserved_credits integer not null check (reserved_credits >= 0),
  consumed_credits integer not null check (consumed_credits >= 0),
  expired_credits integer not null check (expired_credits >= 0),
  activated_at timestamptz not null,
  valid_until date not null,
  status public.pfb_wallet_status not null,
  created_at timestamptz not null default now(),
  constraint pfb_wallet_balance_check check (
    available_credits + reserved_credits + consumed_credits + expired_credits = total_credits
  )
);

create table if not exists public.pfb_authorized_participants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.pfb_profiles (id) on delete cascade,
  full_name text not null,
  phone text,
  notes text,
  created_at timestamptz not null default now(),
  archived_at timestamptz
);

create table if not exists public.pfb_bookings (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.pfb_package_wallets (id) on delete restrict,
  buyer_id uuid not null references public.pfb_profiles (id) on delete restrict,
  coach_id uuid not null references public.pfb_coaches (id) on delete restrict,
  modality public.pfb_modality not null,
  status public.pfb_booking_status not null default 'PENDING',
  requested_start timestamptz not null,
  requested_end timestamptz not null,
  proposed_start timestamptz,
  proposed_end timestamptz,
  scheduled_start timestamptz,
  scheduled_end timestamptz,
  blocks_until timestamptz,
  duration_minutes integer not null check (duration_minutes > 0),
  student_notes text,
  admin_notes text,
  rejection_reason text,
  cancel_reason text,
  cancelled_at timestamptz,
  cancelled_by uuid references public.pfb_profiles (id),
  confirmed_at timestamptz,
  confirmed_by uuid references public.pfb_profiles (id),
  completed_at timestamptz,
  no_show_at timestamptz,
  created_at timestamptz not null default now(),
  constraint pfb_bookings_requested_range check (requested_end > requested_start)
);

create index if not exists pfb_bookings_buyer_idx
  on public.pfb_bookings (buyer_id, created_at desc);

create index if not exists pfb_bookings_coach_schedule_idx
  on public.pfb_bookings (coach_id, scheduled_start)
  where status = 'CONFIRMED';

create index if not exists pfb_bookings_coach_queue_idx
  on public.pfb_bookings (coach_id, status, requested_start);

do $$ begin
  alter table public.pfb_bookings
    add constraint pfb_bookings_no_overlap
    exclude using gist (
      coach_id with =,
      tstzrange(scheduled_start, blocks_until, '[)') with &&
    )
    where (status = 'CONFIRMED');
exception
  when duplicate_object then null;
  when duplicate_table then null;
end $$;

create table if not exists public.pfb_booking_participants (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.pfb_bookings (id) on delete cascade,
  saved_participant_id uuid references public.pfb_authorized_participants (id),
  full_name text not null,
  phone text,
  notes text
);

create table if not exists public.pfb_credit_transactions (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.pfb_package_wallets (id) on delete restrict,
  booking_id uuid references public.pfb_bookings (id) on delete restrict,
  payment_id uuid references public.pfb_payments (id) on delete restrict,
  type public.pfb_credit_tx_type not null,
  quantity integer not null check (quantity > 0),
  idempotency_key text not null unique,
  actor_id uuid references public.pfb_profiles (id),
  description text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.pfb_coach_availability (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.pfb_coaches (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  created_at timestamptz not null default now(),
  constraint pfb_availability_range check (end_time > start_time)
);

create table if not exists public.pfb_coach_blocked_slots (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.pfb_coaches (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  kind public.pfb_block_kind not null,
  reason text,
  created_by uuid references public.pfb_profiles (id),
  created_at timestamptz not null default now(),
  constraint pfb_blocked_range check (ends_at > starts_at)
);

create index if not exists pfb_blocked_slots_range_idx
  on public.pfb_coach_blocked_slots using gist (tstzrange(starts_at, ends_at, '[)'));

create table if not exists public.pfb_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.pfb_profiles (id) on delete cascade,
  type public.pfb_notification_type not null,
  title text not null,
  body text not null,
  entity_type text,
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  channel text not null default 'IN_APP'
);

create index if not exists pfb_notifications_user_idx
  on public.pfb_notifications (user_id, created_at desc);

create table if not exists public.pfb_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.pfb_profiles (id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.pfb_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.pfb_user_roles
    where user_id = auth.uid()
      and role = 'ADMIN'
  );
$$;

drop trigger if exists pfb_profiles_updated_at on public.pfb_profiles;
create trigger pfb_profiles_updated_at
  before update on public.pfb_profiles
  for each row execute function public.pfb_set_updated_at();

drop trigger if exists pfb_coaches_updated_at on public.pfb_coaches;
create trigger pfb_coaches_updated_at
  before update on public.pfb_coaches
  for each row execute function public.pfb_set_updated_at();

drop trigger if exists pfb_packages_updated_at on public.pfb_packages;
create trigger pfb_packages_updated_at
  before update on public.pfb_packages
  for each row execute function public.pfb_set_updated_at();

drop trigger if exists pfb_settings_updated_at on public.pfb_business_settings;
create trigger pfb_settings_updated_at
  before update on public.pfb_business_settings
  for each row execute function public.pfb_set_updated_at();

create or replace function public.pfb_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.pfb_profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, 'aluno'), '@', 1)),
    coalesce(new.raw_user_meta_data->>'phone', '')
  )
  on conflict (id) do nothing;

  insert into public.pfb_user_roles (user_id, role)
  values (new.id, 'STUDENT')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

drop trigger if exists pfb_on_auth_user_created on auth.users;
create trigger pfb_on_auth_user_created
  after insert on auth.users
  for each row execute function public.pfb_handle_new_user();

insert into public.pfb_profiles (id, full_name, phone)
select
  users.id,
  coalesce(users.raw_user_meta_data->>'full_name', split_part(coalesce(users.email, 'aluno'), '@', 1)),
  coalesce(users.raw_user_meta_data->>'phone', '')
from auth.users as users
on conflict (id) do nothing;

insert into public.pfb_user_roles (user_id, role)
select profiles.id, 'STUDENT'
from public.pfb_profiles as profiles
on conflict (user_id, role) do nothing;

create or replace view public.pfb_packages_public as
select
  packages.id,
  packages.name,
  packages.modality,
  packages.price_cents,
  packages.credit_quantity,
  packages.validity_months,
  packages.sort_order
from public.pfb_packages as packages
join public.pfb_coaches as coaches on coaches.id = packages.coach_id
where packages.is_active
  and coaches.is_active;

create or replace view public.pfb_coach_public as
select
  coaches.id,
  coaches.display_name,
  coaches.bio,
  coaches.phone,
  coaches.email,
  coaches.photo_path,
  settings.min_booking_lead_hours,
  settings.cancel_refund_lead_hours,
  settings.default_validity_months,
  settings.session_duration_minutes
from public.pfb_coaches as coaches
left join public.pfb_business_settings as settings on settings.coach_id = coaches.id
where coaches.is_active;

revoke all on table
  public.pfb_profiles,
  public.pfb_user_roles,
  public.pfb_coaches,
  public.pfb_business_settings,
  public.pfb_packages,
  public.pfb_purchases,
  public.pfb_payments,
  public.pfb_payment_receipts,
  public.pfb_package_wallets,
  public.pfb_credit_transactions,
  public.pfb_authorized_participants,
  public.pfb_bookings,
  public.pfb_booking_participants,
  public.pfb_coach_availability,
  public.pfb_coach_blocked_slots,
  public.pfb_notifications,
  public.pfb_audit_logs
from public, anon, authenticated;

grant select on public.pfb_profiles to authenticated;
grant update (full_name, phone) on public.pfb_profiles to authenticated;
grant select on public.pfb_user_roles to authenticated;
grant select on public.pfb_business_settings to authenticated;
grant select on public.pfb_purchases to authenticated;
grant select on public.pfb_payments to authenticated;
grant select on public.pfb_payment_receipts to authenticated;
grant select on public.pfb_package_wallets to authenticated;
grant select on public.pfb_credit_transactions to authenticated;
grant select, insert, update on public.pfb_authorized_participants to authenticated;
grant select on public.pfb_bookings to authenticated;
grant select on public.pfb_booking_participants to authenticated;
grant select, update (read_at) on public.pfb_notifications to authenticated;

grant select on public.pfb_packages_public, public.pfb_coach_public to anon, authenticated;
grant execute on function public.pfb_is_admin() to authenticated;
grant execute on function public.pfb_add_months(timestamptz, integer) to anon, authenticated;

alter table public.pfb_profiles enable row level security;
alter table public.pfb_user_roles enable row level security;
alter table public.pfb_coaches enable row level security;
alter table public.pfb_business_settings enable row level security;
alter table public.pfb_packages enable row level security;
alter table public.pfb_purchases enable row level security;
alter table public.pfb_payments enable row level security;
alter table public.pfb_payment_receipts enable row level security;
alter table public.pfb_package_wallets enable row level security;
alter table public.pfb_credit_transactions enable row level security;
alter table public.pfb_authorized_participants enable row level security;
alter table public.pfb_bookings enable row level security;
alter table public.pfb_booking_participants enable row level security;
alter table public.pfb_coach_availability enable row level security;
alter table public.pfb_coach_blocked_slots enable row level security;
alter table public.pfb_notifications enable row level security;
alter table public.pfb_audit_logs enable row level security;

drop policy if exists pfb_profiles_select on public.pfb_profiles;
create policy pfb_profiles_select on public.pfb_profiles
  for select to authenticated
  using (id = auth.uid() or public.pfb_is_admin());

drop policy if exists pfb_profiles_update on public.pfb_profiles;
create policy pfb_profiles_update on public.pfb_profiles
  for update to authenticated
  using (id = auth.uid() or public.pfb_is_admin())
  with check (id = auth.uid() or public.pfb_is_admin());

drop policy if exists pfb_roles_select on public.pfb_user_roles;
create policy pfb_roles_select on public.pfb_user_roles
  for select to authenticated
  using (user_id = auth.uid() or public.pfb_is_admin());

drop policy if exists pfb_settings_select on public.pfb_business_settings;
create policy pfb_settings_select on public.pfb_business_settings
  for select to authenticated
  using (true);

drop policy if exists pfb_purchases_select on public.pfb_purchases;
create policy pfb_purchases_select on public.pfb_purchases
  for select to authenticated
  using (buyer_id = auth.uid() or public.pfb_is_admin());

drop policy if exists pfb_payments_select on public.pfb_payments;
create policy pfb_payments_select on public.pfb_payments
  for select to authenticated
  using (
    public.pfb_is_admin()
    or exists (
      select 1 from public.pfb_purchases
      where pfb_purchases.id = pfb_payments.purchase_id
        and pfb_purchases.buyer_id = auth.uid()
    )
  );

drop policy if exists pfb_receipts_select on public.pfb_payment_receipts;
create policy pfb_receipts_select on public.pfb_payment_receipts
  for select to authenticated
  using (
    public.pfb_is_admin()
    or exists (
      select 1
      from public.pfb_payments
      join public.pfb_purchases on pfb_purchases.id = pfb_payments.purchase_id
      where pfb_payments.id = pfb_payment_receipts.payment_id
        and pfb_purchases.buyer_id = auth.uid()
    )
  );

drop policy if exists pfb_wallets_select on public.pfb_package_wallets;
create policy pfb_wallets_select on public.pfb_package_wallets
  for select to authenticated
  using (buyer_id = auth.uid() or public.pfb_is_admin());

drop policy if exists pfb_credits_select on public.pfb_credit_transactions;
create policy pfb_credits_select on public.pfb_credit_transactions
  for select to authenticated
  using (
    public.pfb_is_admin()
    or exists (
      select 1 from public.pfb_package_wallets
      where pfb_package_wallets.id = pfb_credit_transactions.wallet_id
        and pfb_package_wallets.buyer_id = auth.uid()
    )
  );

drop policy if exists pfb_people_select on public.pfb_authorized_participants;
create policy pfb_people_select on public.pfb_authorized_participants
  for select to authenticated
  using (owner_id = auth.uid() or public.pfb_is_admin());

drop policy if exists pfb_people_insert on public.pfb_authorized_participants;
create policy pfb_people_insert on public.pfb_authorized_participants
  for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists pfb_people_update on public.pfb_authorized_participants;
create policy pfb_people_update on public.pfb_authorized_participants
  for update to authenticated
  using (owner_id = auth.uid() or public.pfb_is_admin())
  with check (owner_id = auth.uid() or public.pfb_is_admin());

drop policy if exists pfb_bookings_select on public.pfb_bookings;
create policy pfb_bookings_select on public.pfb_bookings
  for select to authenticated
  using (buyer_id = auth.uid() or public.pfb_is_admin());

drop policy if exists pfb_booking_people_select on public.pfb_booking_participants;
create policy pfb_booking_people_select on public.pfb_booking_participants
  for select to authenticated
  using (
    public.pfb_is_admin()
    or exists (
      select 1 from public.pfb_bookings
      where pfb_bookings.id = pfb_booking_participants.booking_id
        and pfb_bookings.buyer_id = auth.uid()
    )
  );

drop policy if exists pfb_notifications_select on public.pfb_notifications;
create policy pfb_notifications_select on public.pfb_notifications
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists pfb_notifications_update on public.pfb_notifications;
create policy pfb_notifications_update on public.pfb_notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists pfb_audit_select on public.pfb_audit_logs;
create policy pfb_audit_select on public.pfb_audit_logs
  for select to authenticated
  using (public.pfb_is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('pfb-payment-receipts', 'pfb-payment-receipts', false, 5242880, array['application/pdf', 'image/jpeg', 'image/png']),
  ('pfb-coach-media', 'pfb-coach-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists pfb_receipts_storage_insert on storage.objects;
create policy pfb_receipts_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'pfb-payment-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists pfb_receipts_storage_select on storage.objects;
create policy pfb_receipts_storage_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'pfb-payment-receipts'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.pfb_is_admin()
    )
  );

drop policy if exists pfb_coach_media_read on storage.objects;
create policy pfb_coach_media_read on storage.objects
  for select to public
  using (bucket_id = 'pfb-coach-media');
