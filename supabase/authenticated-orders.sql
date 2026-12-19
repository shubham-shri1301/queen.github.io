-- Require authenticated customers to own their orders; order email comes from auth.users.
create or replace function public.create_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  s public.store_settings%rowtype;
  ps public.payment_settings%rowtype;
  oid uuid;
  onum text;
  subtotal numeric := 0;
  disc numeric := 0;
  ship numeric := 0;
  total numeric;
  r record;
  cv jsonb;
  method text := coalesce(p->>'payment_method', 'cod');
  phone_digits text;
begin
  if auth.uid() is null then
    raise exception using errcode = '28000', message = 'Please log in to place your order.';
  end if;
  select * into s from public.store_settings where id = 1;
  select * into ps from public.payment_settings where id = 1;
  if exists (select 1 from public.profiles where id = auth.uid() and status = 'blocked') then
    raise exception 'Your account cannot place orders. Please contact support.';
  end if;
  if jsonb_array_length(coalesce(p->'items', '[]'::jsonb)) = 0 then raise exception 'Your cart is empty'; end if;
  if coalesce(trim(p->>'name'),'') = '' then raise exception using message = 'Enter your full name', detail = 'field:name'; end if;
  phone_digits := regexp_replace(trim(coalesce(p->>'phone','')), '[[:space:]-]', '', 'g');
  if phone_digits ~ '^\+91[0-9]{10}$' then phone_digits := substring(phone_digits from 4);
  elsif phone_digits ~ '^0[0-9]{10}$' then phone_digits := substring(phone_digits from 2);
  end if;
  if phone_digits !~ '^[0-9]{10}$' then raise exception using message = 'Enter a valid 10-digit mobile number', detail = 'field:phone'; end if;
  if coalesce(trim(p->>'address_line1'),'') = '' then raise exception using message = 'Enter your address', detail = 'field:line1'; end if;
  if coalesce(trim(p->>'city'),'') = '' then raise exception using message = 'Enter your city', detail = 'field:city'; end if;
  if coalesce(trim(p->>'state'),'') = '' then raise exception using message = 'Select your state', detail = 'field:state'; end if;
  if trim(coalesce(p->>'pincode','')) !~ '^[0-9]{6}$' then raise exception using message = 'Enter a valid 6-digit pincode', detail = 'field:pincode'; end if;
  if method = 'cod' and not coalesce(ps.cod_enabled, true) then raise exception 'Pay on delivery is not available'; end if;
  if method <> 'cod' and not coalesce(ps.is_enabled, false) then raise exception 'Online payment is not available yet'; end if;
  for r in
    select p2.id, p2.name, p2.sku, p2.price, p2.stock, p2.is_active, (i->>'quantity')::int as qty
    from jsonb_array_elements(p->'items') i join public.products p2 on p2.id = (i->>'product_id')::uuid
    order by p2.id for update of p2
  loop
    if not r.is_active then raise exception '% is no longer available', r.name; end if;
    if r.qty < 1 then raise exception 'Invalid quantity'; end if;
    if r.stock < r.qty then raise exception 'Only % left of %', r.stock, r.name; end if;
    subtotal := subtotal + r.price * r.qty;
  end loop;
  if subtotal = 0 then raise exception 'Your cart is empty'; end if;
  if coalesce(p->>'coupon_code','') <> '' then
    cv := public.validate_coupon(p->>'coupon_code', p->'items');
    if (cv->>'valid')::boolean then disc := (cv->>'discount')::numeric; else raise exception '%', cv->>'message'; end if;
  end if;
  if (subtotal - disc) >= coalesce(s.free_shipping_above, 0) and coalesce(s.free_shipping_above, 0) > 0 then ship := 0;
  else ship := coalesce(s.shipping_fee, 0); end if;
  total := subtotal - disc + ship;
  insert into public.orders (user_id, customer_name, email, phone, address_line1, address_line2, city, state, pincode,
                             subtotal, discount, shipping_fee, total, coupon_code, payment_method, payment_provider, notes)
  values (auth.uid(), trim(p->>'name'), (select email from auth.users where id = auth.uid()), phone_digits, trim(p->>'address_line1'), nullif(trim(coalesce(p->>'address_line2','')),''),
          trim(p->>'city'), trim(p->>'state'), trim(p->>'pincode'), subtotal, disc, ship, total, nullif(p->>'coupon_code',''), method,
          case when method = 'cod' then null else ps.provider end, nullif(p->>'notes',''))
  returning id, order_number into oid, onum;
  for r in
    select p2.id, p2.name, p2.sku, p2.price, (i->>'quantity')::int as qty,
           (select url from public.product_media m where m.product_id = p2.id and m.media_type = 'image' order by sort_order limit 1) as img
    from jsonb_array_elements(p->'items') i join public.products p2 on p2.id = (i->>'product_id')::uuid
  loop
    insert into public.order_items (order_id, product_id, name, sku, image_url, price, quantity)
    values (oid, r.id, r.name, r.sku, r.img, r.price, r.qty);
    update public.products set stock = stock - r.qty, sold_count = sold_count + r.qty where id = r.id;
  end loop;
  if coalesce(p->>'coupon_code','') <> '' then update public.coupons set used_count = used_count + 1 where upper(code) = upper(trim(p->>'coupon_code')); end if;
  insert into public.order_events (order_id, status, note) values (oid, 'pending', 'Order placed');
  delete from public.cart_items where user_id = auth.uid();
  return jsonb_build_object('id', oid, 'order_number', onum, 'total', total, 'payment_method', method,
                            'payment_provider', case when method = 'cod' then null else ps.provider end);
end $$;

create or replace function public.get_order_public(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'order', to_jsonb(o) - 'user_id',
    'items', coalesce((select jsonb_agg(to_jsonb(i)) from public.order_items i where i.order_id = o.id), '[]'::jsonb),
    'events', coalesce((select jsonb_agg(jsonb_build_object('status', e.status, 'note', e.note, 'created_at', e.created_at) order by e.created_at) from public.order_events e where e.order_id = o.id), '[]'::jsonb))
  from public.orders o
  where o.id = p_id and (o.user_id = auth.uid() or public.has_role(array['super_admin','admin','order_manager']))
$$;

revoke execute on function public.create_order(jsonb) from anon;
revoke execute on function public.get_order_public(uuid) from anon;
grant execute on function public.create_order(jsonb) to authenticated;
grant execute on function public.get_order_public(uuid) to authenticated;
