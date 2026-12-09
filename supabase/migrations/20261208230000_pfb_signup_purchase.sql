-- Cadastro e primeira compra do aluno.

create unique index if not exists pfb_profiles_phone_unique_idx
  on public.pfb_profiles (phone)
  where phone <> '';

create or replace function public.pfb_create_purchase(p_package_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_pack public.pfb_packages%rowtype;
  v_purchase_id uuid;
begin
  if v_user is null then
    raise exception 'PFB_UNAUTHENTICATED';
  end if;

  select * into v_pack
  from public.pfb_packages
  where id = p_package_id
    and is_active
  for share;

  if not found then
    raise exception 'PFB_PACKAGE_UNAVAILABLE';
  end if;

  if not exists (
    select 1 from public.pfb_coaches
    where id = v_pack.coach_id and is_active
  ) then
    raise exception 'PFB_COACH_INACTIVE';
  end if;

  if not exists (
    select 1
    from public.pfb_business_settings
    where coach_id = v_pack.coach_id
      and pix_key <> ''
      and pix_holder_name <> ''
  ) then
    raise exception 'PFB_PIX_NOT_CONFIGURED';
  end if;

  insert into public.pfb_purchases (
    buyer_id, coach_id, package_id, package_name, modality,
    price_cents, credit_quantity, validity_months
  )
  values (
    v_user, v_pack.coach_id, v_pack.id, v_pack.name, v_pack.modality,
    v_pack.price_cents, v_pack.credit_quantity, v_pack.validity_months
  )
  returning id into v_purchase_id;

  insert into public.pfb_payments (purchase_id, status)
  values (v_purchase_id, 'AWAITING_PAYMENT');

  insert into public.pfb_notifications (user_id, type, title, body, entity_type, entity_id)
  values (
    v_user,
    'PURCHASE_CREATED',
    'Compra iniciada',
    v_pack.name || ' está aguardando o Pix.',
    'purchase',
    v_purchase_id
  );

  return v_purchase_id;
end;
$$;

revoke all on function public.pfb_create_purchase(uuid) from public, anon;
grant execute on function public.pfb_create_purchase(uuid) to authenticated;
