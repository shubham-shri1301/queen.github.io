-- ════════════════════════════════════════════════════════════════════
--  QUEEN JEWELLERY — complete database schema
--  Run this whole file once in Supabase → SQL Editor → New query → Run
--  Then run supabase/seed.sql
-- ════════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";

-- ── Helpers ─────────────────────────────────────────────────────────
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- ── Profiles (= customers) ──────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  status text not null default 'active' check (status in ('active','blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_profiles_updated before update on public.profiles for each row execute function public.set_updated_at();

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
          new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ── Admin users + roles ─────────────────────────────────────────────
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('super_admin','admin','content_manager','order_manager')),
  created_at timestamptz not null default now()
);

create or replace function public.admin_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.admin_users where user_id = auth.uid()
$$;

create or replace function public.has_role(roles text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = any(roles) from public.admin_users where user_id = auth.uid()), false)
$$;

-- Role groups used by policies
--   content : super_admin, admin, content_manager
--   orders  : super_admin, admin, order_manager
--   any     : all four

-- ── Categories ──────────────────────────────────────────────────────
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  seo_title text, seo_description text, seo_keywords text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_categories_updated before update on public.categories for each row execute function public.set_updated_at();

-- ── Collections ─────────────────────────────────────────────────────
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  cta_label text not null default 'Explore',
  show_in_styles boolean not null default true,   -- "Shop by style" section on the homepage
  sort_order int not null default 0,
  is_active boolean not null default true,
  seo_title text, seo_description text, seo_keywords text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_collections_updated before update on public.collections for each row execute function public.set_updated_at();

-- ── Products ────────────────────────────────────────────────────────
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sku text not null unique,
  category_id uuid references public.categories(id) on delete set null,
  subcategory text,
  collection_id uuid references public.collections(id) on delete set null,
  gender text not null default 'women' check (gender in ('women','men','unisex')),
  description text,
  price numeric(12,2) not null check (price >= 0),
  original_price numeric(12,2) check (original_price is null or original_price >= 0),
  discount_percent int generated always as (
    case when original_price is not null and original_price > price and original_price > 0
         then round(((original_price - price) / original_price) * 100)::int else 0 end
  ) stored,
  stock int not null default 0 check (stock >= 0),
  low_stock_threshold int not null default 5,
  material text, weight text, size text, colour text, finish text, care text,
  tags text[] not null default '{}',
  is_featured boolean not null default false,
  is_bestseller boolean not null default false,
  is_new_arrival boolean not null default false,
  is_active boolean not null default true,
  sold_count int not null default 0,
  rating_avg numeric(3,2) not null default 0,
  rating_count int not null default 0,
  seo_title text, seo_description text, seo_keywords text, og_image text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_collection on public.products(collection_id);
create index if not exists idx_products_active on public.products(is_active);
create trigger trg_products_updated before update on public.products for each row execute function public.set_updated_at();

create table if not exists public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  media_type text not null default 'image' check (media_type in ('image','video')),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_product_media_product on public.product_media(product_id, sort_order);

-- ── Reviews / testimonials ──────────────────────────────────────────
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  avatar_url text,
  rating int not null check (rating between 1 and 5),
  body text not null,
  product_label text,                      -- shown on testimonial cards ("Purchased: …")
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  show_on_home boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_reviews_product on public.reviews(product_id, status);

create or replace function public.refresh_product_rating() returns trigger
language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  pid := coalesce(new.product_id, old.product_id);
  if pid is not null then
    update public.products p set
      rating_avg = coalesce((select round(avg(rating)::numeric, 2) from public.reviews where product_id = pid and status = 'approved'), 0),
      rating_count = (select count(*) from public.reviews where product_id = pid and status = 'approved')
    where p.id = pid;
  end if;
  return null;
end $$;
create trigger trg_reviews_rating after insert or update or delete on public.reviews for each row execute function public.refresh_product_rating();

-- ── Addresses, wishlist, cart ───────────────────────────────────────
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Home',
  full_name text not null,
  phone text not null,
  line1 text not null,
  line2 text,
  city text not null,
  state text not null,
  pincode text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.wishlist_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table if not exists public.cart_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity int not null default 1 check (quantity > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- ── Coupons ─────────────────────────────────────────────────────────
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text,
  discount_type text not null check (discount_type in ('percent','flat')),
  discount_value numeric(12,2) not null check (discount_value > 0),
  max_discount numeric(12,2),
  min_order_value numeric(12,2) not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  usage_limit int,
  used_count int not null default 0,
  category_ids uuid[] not null default '{}',   -- empty = all categories
  product_ids uuid[] not null default '{}',    -- empty = all products
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ── Orders ──────────────────────────────────────────────────────────
create sequence if not exists public.order_number_seq start 1001;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('QN' || nextval('public.order_number_seq')),
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  email text not null,
  phone text not null,
  address_line1 text not null,
  address_line2 text,
  city text not null,
  state text not null,
  pincode text not null,
  subtotal numeric(12,2) not null,
  discount numeric(12,2) not null default 0,
  shipping_fee numeric(12,2) not null default 0,
  total numeric(12,2) not null,
  coupon_code text,
  status text not null default 'pending'
    check (status in ('pending','confirmed','packed','shipped','delivered','cancelled','refunded')),
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','refunded')),
  payment_method text not null default 'cod',
  payment_provider text,
  payment_reference text,
  tracking_number text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);
create trigger trg_orders_updated before update on public.orders for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  name text not null,
  sku text,
  image_url text,
  price numeric(12,2) not null,
  quantity int not null check (quantity > 0)
);
create index if not exists idx_order_items_order on public.order_items(order_id);

create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_order_events_order on public.order_events(order_id, created_at);

-- ── Homepage builder ────────────────────────────────────────────────
create table if not exists public.homepage_sections (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  label text not null,
  title text,
  subtitle text,
  is_enabled boolean not null default true,
  sort_order int not null default 0,
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create trigger trg_homepage_updated before update on public.homepage_sections for each row execute function public.set_updated_at();

-- ── Media library ───────────────────────────────────────────────────
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  path text not null,
  name text not null,
  alt text,
  folder text not null default 'general',
  media_type text not null default 'image' check (media_type in ('image','video')),
  size_bytes bigint,
  width int,
  height int,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_media_folder on public.media(folder);

-- ── Store + payment settings (singletons) ───────────────────────────
create table if not exists public.store_settings (
  id int primary key default 1 check (id = 1),
  store_name text not null default 'Queen Jewellery',
  tagline text default 'Timeless jewellery, thoughtfully chosen.',
  logo_url text,
  favicon_url text,
  phone text, email text, whatsapp text, instagram text, address text,
  gst_number text,
  currency text not null default 'INR',
  shipping_fee numeric(12,2) not null default 99,
  free_shipping_above numeric(12,2) not null default 1999,
  announcement text default 'Free shipping on orders above ₹1,999',
  about_html text,
  return_policy text, privacy_policy text, terms text,
  delivery_info text,
  updated_at timestamptz not null default now()
);
create trigger trg_store_settings_updated before update on public.store_settings for each row execute function public.set_updated_at();

-- Non-secret payment configuration: safe to read publicly (checkout needs provider id + public key).
create table if not exists public.payment_settings (
  id int primary key default 1 check (id = 1),
  provider text not null default 'none',          -- none | razorpay | cashfree | stripe | other
  public_key text,                                -- publishable key / key id
  mode text not null default 'test' check (mode in ('test','live')),
  webhook_url text,
  is_enabled boolean not null default false,      -- online payments
  cod_enabled boolean not null default true,      -- pay on delivery (works today, no gateway needed)
  extra jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create trigger trg_payment_settings_updated before update on public.payment_settings for each row execute function public.set_updated_at();

-- Secrets live in a table with RLS enabled and NO policies: unreachable from the browser.
-- Only the SECURITY DEFINER functions below (and your server's service-role key) can touch it.
create table if not exists public.payment_secrets (
  id int primary key default 1 check (id = 1),
  secret_key text,
  webhook_secret text,
  updated_at timestamptz not null default now()
);

create or replace function public.set_payment_secrets(p_secret text, p_webhook text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(array['super_admin']) then raise exception 'Only a Super Admin can change payment secrets'; end if;
  insert into public.payment_secrets (id, secret_key, webhook_secret) values (1, nullif(p_secret,''), nullif(p_webhook,''))
  on conflict (id) do update set
    secret_key = coalesce(nullif(p_secret,''), public.payment_secrets.secret_key),
    webhook_secret = coalesce(nullif(p_webhook,''), public.payment_secrets.webhook_secret),
    updated_at = now();
end $$;

create or replace function public.payment_secrets_status() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when public.has_role(array['super_admin','admin']) then
    jsonb_build_object(
      'secret_key_saved', coalesce((select secret_key is not null from public.payment_secrets where id = 1), false),
      'webhook_secret_saved', coalesce((select webhook_secret is not null from public.payment_secrets where id = 1), false))
  else '{}'::jsonb end
$$;

-- ════════════════════════════════════════════════════════════════════
--  Business-logic RPCs (security definer = prices are always computed on the server)
-- ════════════════════════════════════════════════════════════════════

-- Validate a coupon against cart lines.  p_items = [{"product_id": "...", "quantity": 2}]
create or replace function public.validate_coupon(p_code text, p_items jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  c public.coupons%rowtype;
  eligible numeric := 0;
  subtotal numeric := 0;
  disc numeric := 0;
  r record;
begin
  select * into c from public.coupons where upper(code) = upper(trim(p_code)) and is_active;
  if not found then return jsonb_build_object('valid', false, 'message', 'Invalid coupon code'); end if;
  if c.starts_at is not null and c.starts_at > now() then return jsonb_build_object('valid', false, 'message', 'This coupon is not active yet'); end if;
  if c.ends_at is not null and c.ends_at < now() then return jsonb_build_object('valid', false, 'message', 'This coupon has expired'); end if;
  if c.usage_limit is not null and c.used_count >= c.usage_limit then return jsonb_build_object('valid', false, 'message', 'This coupon has reached its usage limit'); end if;

  for r in
    select p.id, p.price, p.category_id, (i->>'quantity')::int as qty
    from jsonb_array_elements(p_items) i join public.products p on p.id = (i->>'product_id')::uuid
    where p.is_active
  loop
    subtotal := subtotal + r.price * r.qty;
    if (cardinality(c.product_ids) = 0 or r.id = any(c.product_ids))
       and (cardinality(c.category_ids) = 0 or r.category_id = any(c.category_ids)) then
      eligible := eligible + r.price * r.qty;
    end if;
  end loop;

  if subtotal < c.min_order_value then
    return jsonb_build_object('valid', false, 'message', 'Minimum order value is ₹' || c.min_order_value::text);
  end if;
  if eligible <= 0 then return jsonb_build_object('valid', false, 'message', 'Coupon does not apply to items in your cart'); end if;

  if c.discount_type = 'percent' then disc := round(eligible * c.discount_value / 100, 2);
  else disc := least(c.discount_value, eligible); end if;
  if c.max_discount is not null then disc := least(disc, c.max_discount); end if;

  return jsonb_build_object('valid', true, 'code', c.code, 'discount', disc, 'description', c.description, 'message', 'Coupon applied');
end $$;

-- Create an order. Re-prices every line from the products table, checks stock, applies coupon, decrements stock.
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
  first_img text;
  phone_digits text;
begin
  if auth.uid() is null then
    raise exception using errcode = '28000', message = 'Please log in to place your order.';
  end if;
  select * into s from public.store_settings where id = 1;
  select * into ps from public.payment_settings where id = 1;

  if auth.uid() is not null and exists (select 1 from public.profiles where id = auth.uid() and status = 'blocked') then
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

  -- Validate lines + compute subtotal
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
          trim(p->>'city'), trim(p->>'state'), trim(p->>'pincode'),
          subtotal, disc, ship, total, nullif(p->>'coupon_code',''), method,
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

  if coalesce(p->>'coupon_code','') <> '' then
    update public.coupons set used_count = used_count + 1 where upper(code) = upper(trim(p->>'coupon_code'));
  end if;

  insert into public.order_events (order_id, status, note) values (oid, 'pending', 'Order placed');

  if auth.uid() is not null then delete from public.cart_items where user_id = auth.uid(); end if;

  return jsonb_build_object('id', oid, 'order_number', onum, 'total', total, 'payment_method', method,
                            'payment_provider', case when method = 'cod' then null else ps.provider end);
end $$;

-- Order lookup is restricted to the authenticated owner or an order manager.
create or replace function public.get_order_public(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'order', to_jsonb(o) - 'user_id',
    'items', coalesce((select jsonb_agg(to_jsonb(i)) from public.order_items i where i.order_id = o.id), '[]'::jsonb),
    'events', coalesce((select jsonb_agg(jsonb_build_object('status', e.status, 'note', e.note, 'created_at', e.created_at) order by e.created_at) from public.order_events e where e.order_id = o.id), '[]'::jsonb))
  from public.orders o where o.id = p_id and (o.user_id = auth.uid() or public.has_role(array['super_admin','admin','order_manager']))
$$;

-- Catalogue search: products (name / sku / tags / category / collection), categories and collections.
create or replace function public.search_catalog(q text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  term text := '%' || lower(trim(q)) || '%';
  words text[] := regexp_split_to_array(lower(trim(q)), '\s+');
  prods jsonb; cats jsonb; cols jsonb;
begin
  if length(trim(q)) < 2 then return jsonb_build_object('products','[]'::jsonb,'categories','[]'::jsonb,'collections','[]'::jsonb); end if;

  select coalesce(jsonb_agg(x), '[]'::jsonb) into prods from (
    select p.id, p.name, p.slug, p.sku, p.price, p.original_price, p.discount_percent,
           (select url from public.product_media m where m.product_id = p.id and m.media_type='image' order by sort_order limit 1) as image,
           c.name as category
    from public.products p
    left join public.categories c on c.id = p.category_id
    left join public.collections co on co.id = p.collection_id
    where p.is_active and (
      -- every typed word must match one of: name, sku, tags, category, collection, material, colour
      select bool_and(
        lower(p.name) like '%'||w||'%' or lower(p.sku) like '%'||w||'%'
        or lower(array_to_string(p.tags, ' ')) like '%'||w||'%'
        or lower(coalesce(c.name,'')) like '%'||w||'%' or lower(coalesce(co.name,'')) like '%'||w||'%'
        or lower(coalesce(p.material,'')) like '%'||w||'%' or lower(coalesce(p.colour,'')) like '%'||w||'%')
      from unnest(words) w)
    order by p.is_bestseller desc, p.sold_count desc
    limit 8) x;

  select coalesce(jsonb_agg(x), '[]'::jsonb) into cats from (
    select id, name, slug, image_url from public.categories
    where is_active and (lower(name) like term or exists (select 1 from unnest(words) w where length(w) > 2 and lower(name) like '%'||w||'%'))
    order by sort_order limit 4) x;

  select coalesce(jsonb_agg(x), '[]'::jsonb) into cols from (
    select id, name, slug, image_url from public.collections
    where is_active and (lower(name) like term or exists (select 1 from unnest(words) w where length(w) > 2 and lower(name) like '%'||w||'%'))
    order by sort_order limit 4) x;

  return jsonb_build_object('products', prods, 'categories', cats, 'collections', cols);
end $$;

-- Product ids matching a free-text query (name, sku, tags, category, collection, material, colour, subcategory). No limit.
create or replace function public.search_product_ids(q text) returns uuid[]
language sql stable security definer set search_path = public as $$
  with w as (select unnest(regexp_split_to_array(lower(trim(q)), '\s+')) as word where length(trim(q)) > 0)
  select coalesce(array_agg(p.id), '{}'::uuid[])
  from public.products p
  left join public.categories c on c.id = p.category_id
  left join public.collections co on co.id = p.collection_id
  where p.is_active and not exists (
    select 1 from w where not (
      lower(p.name) like '%'||w.word||'%' or lower(p.sku) like '%'||w.word||'%'
      or lower(array_to_string(p.tags, ' ')) like '%'||w.word||'%'
      or lower(coalesce(c.name,'')) like '%'||w.word||'%' or lower(coalesce(co.name,'')) like '%'||w.word||'%'
      or lower(coalesce(p.material,'')) like '%'||w.word||'%' or lower(coalesce(p.colour,'')) like '%'||w.word||'%'
      or lower(coalesce(p.subcategory,'')) like '%'||w.word||'%')
  )
$$;

-- Admin: customers with aggregates
create or replace function public.admin_customers() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role(array['super_admin','admin','order_manager']) then raise exception 'Not allowed'; end if;
  return coalesce((select jsonb_agg(x order by x->>'created_at' desc) from (
    select jsonb_build_object('id', p.id, 'full_name', p.full_name, 'email', p.email, 'phone', p.phone, 'status', p.status,
      'created_at', p.created_at,
      'orders', (select count(*) from public.orders o where o.user_id = p.id and o.status not in ('cancelled','refunded')),
      'total_spent', coalesce((select sum(total) from public.orders o where o.user_id = p.id and o.status not in ('cancelled','refunded')), 0),
      'last_order', (select max(created_at) from public.orders o where o.user_id = p.id)) as x
    from public.profiles p) t), '[]'::jsonb);
end $$;

-- Admin: dashboard analytics
create or replace function public.admin_dashboard() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare res jsonb;
begin
  if not public.has_role(array['super_admin','admin','content_manager','order_manager']) then raise exception 'Not allowed'; end if;
  select jsonb_build_object(
    'total_sales', coalesce((select sum(total) from public.orders where status not in ('cancelled','refunded')), 0),
    'revenue_30d', coalesce((select sum(total) from public.orders where status not in ('cancelled','refunded') and created_at > now() - interval '30 days'), 0),
    'orders', (select count(*) from public.orders),
    'pending_orders', (select count(*) from public.orders where status = 'pending'),
    'customers', (select count(*) from public.profiles),
    'products', (select count(*) from public.products),
    'active_products', (select count(*) from public.products where is_active),
    'low_stock', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'sku', sku, 'stock', stock) order by stock) from public.products where stock <= low_stock_threshold and is_active), '[]'::jsonb),
    'best_selling', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'sold', sold_count, 'price', price, 'slug', slug) order by sold_count desc) from (select * from public.products order by sold_count desc limit 5) b), '[]'::jsonb),
    'recent_orders', coalesce((select jsonb_agg(to_jsonb(o)) from (select id, order_number, customer_name, total, status, payment_status, created_at from public.orders order by created_at desc limit 6) o), '[]'::jsonb),
    'daily', coalesce((select jsonb_agg(jsonb_build_object('day', to_char(d, 'YYYY-MM-DD'), 'revenue', coalesce(r.rev, 0), 'orders', coalesce(r.cnt, 0)) order by d)
        from generate_series(current_date - 13, current_date, interval '1 day') d
        left join (select created_at::date as day, sum(total) filter (where status not in ('cancelled','refunded')) as rev, count(*) as cnt from public.orders group by 1) r on r.day = d::date), '[]'::jsonb),
    'by_status', coalesce((select jsonb_object_agg(status, c) from (select status, count(*) c from public.orders group by status) s), '{}'::jsonb)
  ) into res;
  return res;
end $$;

-- ════════════════════════════════════════════════════════════════════
--  Row Level Security
-- ════════════════════════════════════════════════════════════════════
alter table public.profiles enable row level security;
alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.collections enable row level security;
alter table public.products enable row level security;
alter table public.product_media enable row level security;
alter table public.reviews enable row level security;
alter table public.addresses enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.cart_items enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.homepage_sections enable row level security;
alter table public.media enable row level security;
alter table public.store_settings enable row level security;
alter table public.payment_settings enable row level security;
alter table public.payment_secrets enable row level security;   -- no policies on purpose

-- profiles
create policy "own profile read" on public.profiles for select using (auth.uid() = id or public.has_role(array['super_admin','admin','order_manager']));
create policy "own profile update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id and status = (select status from public.profiles where id = auth.uid()));
create policy "admin profile update" on public.profiles for update using (public.has_role(array['super_admin','admin']));

-- admin_users
create policy "read own admin row" on public.admin_users for select using (user_id = auth.uid() or public.has_role(array['super_admin']));
create policy "super admin manages team" on public.admin_users for all using (public.has_role(array['super_admin'])) with check (public.has_role(array['super_admin']));

-- catalogue: public reads active rows, content roles manage
create policy "public read categories" on public.categories for select using (is_active or public.has_role(array['super_admin','admin','content_manager','order_manager']));
create policy "content manage categories" on public.categories for all using (public.has_role(array['super_admin','admin','content_manager'])) with check (public.has_role(array['super_admin','admin','content_manager']));

create policy "public read collections" on public.collections for select using (is_active or public.has_role(array['super_admin','admin','content_manager','order_manager']));
create policy "content manage collections" on public.collections for all using (public.has_role(array['super_admin','admin','content_manager'])) with check (public.has_role(array['super_admin','admin','content_manager']));

create policy "public read products" on public.products for select using (is_active or public.has_role(array['super_admin','admin','content_manager','order_manager']));
create policy "content manage products" on public.products for all using (public.has_role(array['super_admin','admin','content_manager'])) with check (public.has_role(array['super_admin','admin','content_manager']));

create policy "public read product media" on public.product_media for select using (
  exists (select 1 from public.products p where p.id = product_id and (p.is_active or public.has_role(array['super_admin','admin','content_manager','order_manager']))));
create policy "content manage product media" on public.product_media for all using (public.has_role(array['super_admin','admin','content_manager'])) with check (public.has_role(array['super_admin','admin','content_manager']));

-- reviews
create policy "public read approved reviews" on public.reviews for select using (status = 'approved' or user_id = auth.uid() or public.has_role(array['super_admin','admin','content_manager']));
create policy "customers submit reviews" on public.reviews for insert with check (auth.uid() = user_id and status = 'pending' and show_on_home = false);
create policy "content manage reviews" on public.reviews for all using (public.has_role(array['super_admin','admin','content_manager'])) with check (public.has_role(array['super_admin','admin','content_manager']));

-- personal data
create policy "own addresses" on public.addresses for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own wishlist" on public.wishlist_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own cart" on public.cart_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- coupons: only admins read the table; customers use validate_coupon()
create policy "admin read coupons" on public.coupons for select using (public.has_role(array['super_admin','admin','order_manager']));
create policy "admin manage coupons" on public.coupons for all using (public.has_role(array['super_admin','admin'])) with check (public.has_role(array['super_admin','admin']));

-- orders: customers see their own; order managers manage; creation goes through create_order()
create policy "own orders read" on public.orders for select using (auth.uid() = user_id or public.has_role(array['super_admin','admin','order_manager']));
create policy "order managers update" on public.orders for update using (public.has_role(array['super_admin','admin','order_manager']));
create policy "own order items read" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.has_role(array['super_admin','admin','order_manager']))));
create policy "own order events read" on public.order_events for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.has_role(array['super_admin','admin','order_manager']))));
create policy "order managers add events" on public.order_events for insert with check (public.has_role(array['super_admin','admin','order_manager']));

-- homepage / media / settings
create policy "public read homepage" on public.homepage_sections for select using (true);
create policy "content manage homepage" on public.homepage_sections for all using (public.has_role(array['super_admin','admin','content_manager'])) with check (public.has_role(array['super_admin','admin','content_manager']));

create policy "admin read media" on public.media for select using (public.has_role(array['super_admin','admin','content_manager']));
create policy "content manage media" on public.media for all using (public.has_role(array['super_admin','admin','content_manager'])) with check (public.has_role(array['super_admin','admin','content_manager']));

create policy "public read store settings" on public.store_settings for select using (true);
create policy "admin update store settings" on public.store_settings for all using (public.has_role(array['super_admin','admin'])) with check (public.has_role(array['super_admin','admin']));

create policy "public read payment settings" on public.payment_settings for select using (true);
create policy "super admin update payment settings" on public.payment_settings for all using (public.has_role(array['super_admin'])) with check (public.has_role(array['super_admin']));

-- Function grants
revoke all on function public.set_payment_secrets(text, text) from public, anon;
grant execute on function public.set_payment_secrets(text, text) to authenticated;
grant execute on function public.validate_coupon(text, jsonb) to anon, authenticated;
grant execute on function public.create_order(jsonb) to anon, authenticated;
revoke execute on function public.create_order(jsonb) from anon;
grant execute on function public.create_order(jsonb) to authenticated;
revoke execute on function public.get_order_public(uuid) from anon;
grant execute on function public.get_order_public(uuid) to authenticated;
grant execute on function public.search_catalog(text) to anon, authenticated;
grant execute on function public.search_product_ids(text) to anon, authenticated;
grant execute on function public.admin_customers() to authenticated;
grant execute on function public.admin_dashboard() to authenticated;
grant execute on function public.admin_role() to authenticated;
grant execute on function public.payment_secrets_status() to authenticated;

-- ════════════════════════════════════════════════════════════════════
--  Storage (public bucket "media"; only content roles may write)
-- ════════════════════════════════════════════════════════════════════
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800, array['image/jpeg','image/png','image/webp','image/avif','image/gif','image/svg+xml','video/mp4','video/webm'])
on conflict (id) do nothing;

create policy "public read media bucket" on storage.objects for select using (bucket_id = 'media');
create policy "content upload media bucket" on storage.objects for insert with check (bucket_id = 'media' and public.has_role(array['super_admin','admin','content_manager']));
create policy "content update media bucket" on storage.objects for update using (bucket_id = 'media' and public.has_role(array['super_admin','admin','content_manager']));
create policy "content delete media bucket" on storage.objects for delete using (bucket_id = 'media' and public.has_role(array['super_admin','admin','content_manager']));
