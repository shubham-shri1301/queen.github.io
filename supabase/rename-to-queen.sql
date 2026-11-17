-- ════════════════════════════════════════════════════════════════════
--  Rename "Anvika" → "Queen" in the content already saved in your database.
--  Run ONCE in Supabase → SQL Editor → New query → Run. Safe to run again.
--  Changes: store name, texts, policies, homepage sections (incl. Instagram handle),
--  product descriptions / SEO text, reviews and category/collection text.
-- ════════════════════════════════════════════════════════════════════
create or replace function public._to_queen(t text) returns text language sql immutable as $$
  select replace(replace(replace(t, 'Anvika', 'Queen'), 'ANVIKA', 'QUEEN'), 'anvika', 'queen')
$$;

update public.store_settings set
  store_name = _to_queen(store_name), tagline = _to_queen(tagline), email = _to_queen(email), instagram = _to_queen(instagram),
  announcement = _to_queen(announcement), about_html = _to_queen(about_html), return_policy = _to_queen(return_policy),
  privacy_policy = _to_queen(privacy_policy), terms = _to_queen(terms), delivery_info = _to_queen(delivery_info), address = _to_queen(address)
where id = 1;

update public.homepage_sections set
  title = _to_queen(title), subtitle = _to_queen(subtitle), label = _to_queen(label),
  content = _to_queen(content::text)::jsonb;

update public.products set
  name = _to_queen(name), description = _to_queen(description), seo_title = _to_queen(seo_title),
  seo_description = _to_queen(seo_description), seo_keywords = _to_queen(seo_keywords), care = _to_queen(care);

update public.categories set description = _to_queen(description), seo_title = _to_queen(seo_title), seo_description = _to_queen(seo_description);
update public.collections set description = _to_queen(description), seo_title = _to_queen(seo_title), seo_description = _to_queen(seo_description);
update public.reviews set body = _to_queen(body), product_label = _to_queen(product_label), customer_name = _to_queen(customer_name);
update public.coupons set description = _to_queen(description);

drop function public._to_queen(text);

-- Check: this should return 0 rows of text containing "anvika" in the main tables
select
  (select count(*) from public.store_settings where store_settings::text ilike '%anvika%') as settings,
  (select count(*) from public.homepage_sections where homepage_sections::text ilike '%anvika%') as homepage,
  (select count(*) from public.products where products::text ilike '%anvika%') as products,
  (select count(*) from public.reviews where reviews::text ilike '%anvika%') as reviews;
