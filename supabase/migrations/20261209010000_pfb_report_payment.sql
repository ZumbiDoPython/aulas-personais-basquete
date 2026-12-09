create or replace function public.pfb_report_payment(
  p_payment_id uuid,
  p_storage_path text default null,
  p_original_name text default null,
  p_mime_type text default null,
  p_size_bytes integer default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_payment public.pfb_payments%rowtype;
  v_purchase public.pfb_purchases%rowtype;
  v_admin uuid;
begin
  if v_user is null then
    raise exception 'PFB_UNAUTHENTICATED';
  end if;

  select * into v_payment
  from public.pfb_payments
  where id = p_payment_id
  for update;

  if not found then
    raise exception 'PFB_PAYMENT_NOT_FOUND';
  end if;

  select * into v_purchase
  from public.pfb_purchases
  where id = v_payment.purchase_id;

  if v_purchase.buyer_id <> v_user then
    raise exception 'PFB_FORBIDDEN';
  end if;

  if v_payment.status not in ('AWAITING_PAYMENT', 'REJECTED') then
    raise exception 'PFB_INVALID_PAYMENT_STATE';
  end if;

  if p_storage_path is not null then
    if p_original_name is null or p_mime_type is null or p_size_bytes is null then
      raise exception 'PFB_RECEIPT_INCOMPLETE';
    end if;
    if p_mime_type not in ('application/pdf', 'image/jpeg', 'image/png') then
      raise exception 'PFB_RECEIPT_MIME';
    end if;
    if p_size_bytes <= 0 or p_size_bytes > 5242880 then
      raise exception 'PFB_RECEIPT_SIZE';
    end if;

    update public.pfb_payment_receipts
    set is_current = false
    where payment_id = v_payment.id
      and is_current;

    insert into public.pfb_payment_receipts (
      payment_id, storage_path, original_name, mime_type, size_bytes, uploaded_by, is_current
    )
    values (
      v_payment.id, p_storage_path, p_original_name, p_mime_type, p_size_bytes, v_user, true
    );
  end if;

  update public.pfb_payments
  set
    status = 'PAYMENT_REPORTED',
    reported_at = now(),
    rejection_reason = null,
    rejected_at = null,
    rejected_by = null
  where id = v_payment.id;

  insert into public.pfb_notifications (user_id, type, title, body, entity_type, entity_id)
  values (
    v_user,
    'PAYMENT_REPORTED',
    'Pagamento informado',
    'Seu Pix de ' || v_purchase.package_name || ' foi enviado para conferência.',
    'payment',
    v_payment.id
  );

  for v_admin in
    select user_id from public.pfb_user_roles where role = 'ADMIN'
  loop
    insert into public.pfb_notifications (user_id, type, title, body, entity_type, entity_id)
    values (
      v_admin,
      'PAYMENT_REPORTED',
      'Pix para conferir',
      'Pagamento informado em ' || v_purchase.package_name || '.',
      'payment',
      v_payment.id
    );
  end loop;
end;
$$;

revoke all on function public.pfb_report_payment(uuid, text, text, text, integer) from public, anon;
grant execute on function public.pfb_report_payment(uuid, text, text, text, integer) to authenticated;
