-- Confirma o Pix e libera a carteira para o aluno pedir aula.

create or replace function public.pfb_confirm_payment(p_payment_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_payment public.pfb_payments%rowtype;
  v_purchase public.pfb_purchases%rowtype;
  v_wallet_id uuid;
begin
  if v_user is null then
    raise exception 'PFB_UNAUTHENTICATED';
  end if;

  if not public.pfb_is_admin() then
    raise exception 'PFB_FORBIDDEN';
  end if;

  select * into v_payment
  from public.pfb_payments
  where id = p_payment_id
  for update;

  if not found then
    raise exception 'PFB_PAYMENT_NOT_FOUND';
  end if;

  if v_payment.status <> 'PAYMENT_REPORTED' then
    raise exception 'PFB_INVALID_PAYMENT_STATE';
  end if;

  select * into v_purchase
  from public.pfb_purchases
  where id = v_payment.purchase_id;

  update public.pfb_payments
  set
    status = 'CONFIRMED',
    confirmed_at = now(),
    confirmed_by = v_user
  where id = v_payment.id;

  insert into public.pfb_package_wallets (
    purchase_id, buyer_id, coach_id, package_id, modality,
    total_credits, available_credits, reserved_credits, consumed_credits, expired_credits,
    activated_at, valid_until, status
  )
  values (
    v_purchase.id, v_purchase.buyer_id, v_purchase.coach_id, v_purchase.package_id, v_purchase.modality,
    v_purchase.credit_quantity, v_purchase.credit_quantity, 0, 0, 0,
    now(), public.pfb_add_months(now(), v_purchase.validity_months), 'ACTIVE'
  )
  returning id into v_wallet_id;

  insert into public.pfb_credit_transactions (
    wallet_id, payment_id, type, quantity, idempotency_key, actor_id, description
  )
  values (
    v_wallet_id, v_payment.id, 'ISSUED', v_purchase.credit_quantity,
    'issue:' || v_payment.id::text, v_user, 'Créditos liberados após confirmação do Pix'
  );

  insert into public.pfb_notifications (user_id, type, title, body, entity_type, entity_id)
  values (
    v_purchase.buyer_id,
    'PAYMENT_CONFIRMED',
    'Pix confirmado',
    v_purchase.package_name || ' foi confirmado e os créditos já estão na carteira.',
    'payment',
    v_payment.id
  );

  return v_wallet_id;
end;
$$;

revoke all on function public.pfb_confirm_payment(uuid) from public, anon;
grant execute on function public.pfb_confirm_payment(uuid) to authenticated;
