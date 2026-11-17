-- Queen Jewellery: free shipping, 2-day returns, no cash on delivery, new phone number.
-- Run once in Supabase -> SQL Editor (safe to re-run).

update public.store_settings set
  phone = '+91 80872 50378', whatsapp = '918087250378',
  shipping_fee = 0, free_shipping_above = 0,
  announcement = 'Free shipping on all orders  •  Easy 2-day returns',
  return_policy = regexp_replace(coalesce(return_policy, ''), '7 days', '2 days', 'g')
where id = 1;

-- Turn off Pay on Delivery (online payment stays as you set it in Admin -> Payment settings)
update public.payment_settings set cod_enabled = false where id = 1;

-- Text mentioning the old offer, across homepage, products, categories
update public.homepage_sections set
  title    = replace(replace(title,    '7-day', '2-day'), 'Free shipping above ₹1,999', 'Free shipping'),
  subtitle = replace(replace(subtitle, '7-day', '2-day'), 'Free shipping above ₹1,999', 'Free shipping'),
  content  = replace(replace(content::text, '7-day', '2-day'), 'Free shipping above ₹1,999', 'Free shipping')::jsonb;
update public.products set
  seo_description = replace(replace(seo_description, '7-day', '2-day'), 'Free shipping above ₹1,999', 'Free shipping');

select phone, whatsapp, shipping_fee, free_shipping_above, announcement from public.store_settings where id = 1;
select cod_enabled, is_enabled, provider from public.payment_settings where id = 1;
