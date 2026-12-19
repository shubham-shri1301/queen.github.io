-- Queen Jewellery: real business details. Run once in Supabase → SQL Editor (safe to re-run).
update public.store_settings set
  store_name = 'Queen Jewellery',
  phone      = '+91 80872 50378',
  whatsapp   = '918087250378',
  instagram  = 'https://www.instagram.com/queen_jewellery.in',
  address    = 'Shop no.6, S.T. Indrapastha Complex, St. Depot Rd, Nala Sopara, Lakshmiben Chedda Nagar, Nalasopara West, Vasai-Virar, Maharashtra 401203',
  gst_number = '27FEOPP8924K1ZJ'
where id = 1;

-- Instagram section on the homepage
update public.homepage_sections
set content  = content || jsonb_build_object('handle', '@queen_jewellery.in', 'url', 'https://www.instagram.com/queen_jewellery.in'),
    subtitle = 'Tag @queen_jewellery.in to be featured.'
where key = 'instagram';

-- New order numbers start with QN instead of AN (existing orders keep their numbers)
alter table public.orders alter column order_number set default ('QN' || nextval('public.order_number_seq'));

select store_name, phone, whatsapp, instagram, gst_number from public.store_settings where id = 1;
