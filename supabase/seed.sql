-- ════════════════════════════════════════════════════════════════════
--  QUEEN JEWELLERY — starter content (safe to re-run)
--  Run AFTER schema.sql. Replace everything from the admin dashboard afterwards.
-- ════════════════════════════════════════════════════════════════════

insert into public.store_settings (id, store_name, tagline, phone, email, whatsapp, instagram, address, gst_number, shipping_fee, free_shipping_above, announcement,
  about_html, return_policy, privacy_policy, terms, delivery_info)
values (1, 'Queen Jewellery', 'Timeless jewellery, thoughtfully chosen for every moment.', '+91 80872 50378', null, '918087250378',
  'https://www.instagram.com/queen_jewellery.in', 'Shop no.6, S.T. Indrapastha Complex, St. Depot Rd, Nala Sopara, Lakshmiben Chedda Nagar, Nalasopara West, Vasai-Virar, Maharashtra 401203', '27FEOPP8924K1ZJ', 0, 0,
  'Free shipping on all orders  •  Easy 2-day returns',
  E'Queen began with a simple belief: jewellery should feel personal. Every piece in our collection is chosen for its craftsmanship, comfort and the stories it can hold.\n\nFrom everyday elegance to bridal heirlooms, we work with skilled artisans across India to bring you designs that sit between tradition and modern taste.\n\nEach order is quality-checked, wrapped in our signature packaging and delivered with care.',
  E'We accept returns within 2 days of delivery for unused jewellery in its original packaging with all tags intact.\n\nTo start a return, write to us with your order number. Once the piece reaches us and passes inspection, your refund is processed to the original payment method within 5–7 working days.\n\nCustomised and personalised pieces, and items marked "final sale", cannot be returned.',
  E'We collect only the information needed to process your orders and support you: name, contact details, delivery address and order history.\n\nWe never sell your personal data. Payment details are handled by our payment partners and are not stored on our servers.\n\nYou can request access to, correction of, or deletion of your data at any time by contacting us.',
  E'By placing an order you agree to provide accurate information and to pay the listed price including applicable taxes and shipping.\n\nProduct images are for illustration; slight variations in colour and finish are natural. We reserve the right to cancel orders in case of pricing errors or stock unavailability, in which case you will be refunded in full.',
  E'Orders are dispatched within 1–2 working days. Metro cities usually receive orders in 3–5 days, other locations in 5–8 days. You will receive tracking details once your order ships.')
on conflict (id) do nothing;

insert into public.payment_settings (id, provider, mode, is_enabled, cod_enabled) values (1, 'none', 'test', false, false) on conflict (id) do nothing;

-- ── Categories ──────────────────────────────────────────────────────
insert into public.categories (name, slug, description, image_url, sort_order) values
 ('Necklace','necklace','Pendants, chokers and layered chains for every neckline.','/placeholders/necklace-1.svg',1),
 ('Bracelets','bracelets','Delicate chains, cuffs and kadas to stack or wear solo.','/placeholders/bracelets-1.svg',2),
 ('Earrings','earrings','Jhumkas, drops and hoops that frame the face beautifully.','/placeholders/earrings-1.svg',3),
 ('Rings','rings','Solitaires, statement stones and everyday bands.','/placeholders/rings-1.svg',4),
 ('Men''s Jewellery','mens-jewellery','Chains, bracelets and kadas with understated presence.','/placeholders/men-1.svg',5),
 ('Mangalsutra','mangalsutra','Modern and traditional mangalsutras for every day and every ceremony.','/placeholders/mangalsutra-1.svg',6),
 ('Bugadi','bugadi','Traditional ear climbers and bugadis with contemporary finish.','/placeholders/bugadi-1.svg',7),
 ('Anklet','anklet','Dainty payals and anklets with soft charms.','/placeholders/anklet-1.svg',8),
 ('Oxidised Necklace','oxidised-necklace','Handcrafted oxidised silver-tone necklaces with earthy charm.','/placeholders/oxidised-1.svg',9),
 ('Studs','studs','Everyday studs in gold, rose and polished stone.','/placeholders/studs-1.svg',10)
on conflict (slug) do nothing;

-- ── Collections (also the "Shop by style" tiles) ────────────────────
insert into public.collections (name, slug, description, image_url, cta_label, sort_order) values
 ('Everyday Elegance','everyday-elegance','Light, graceful pieces made to be worn daily.','/placeholders/style-everyday-elegance.svg','Shop now',1),
 ('Festive Edit','festive-edit','Statement jhumkas and necklaces for celebrations.','/placeholders/style-festive-edit.svg','Shop now',2),
 ('Minimal & Modern','minimal-modern','Clean lines and quiet sparkle.','/placeholders/style-minimal-modern.svg','Shop now',3),
 ('Traditional','traditional','Timeless designs rooted in heritage.','/placeholders/style-traditional.svg','Shop now',4),
 ('Oxidised Edit','oxidised-edit','Earthy oxidised finishes with bohemian soul.','/placeholders/style-oxidised-edit.svg','Shop now',5),
 ('Men''s Collection','mens-collection','Refined pieces for him.','/placeholders/style-mens-collection.svg','Shop now',6),
 ('Bridal Edit','bridal-edit','Heirloom-worthy pieces for the big day.','/placeholders/style-bridal-edit.svg','Shop now',7)
on conflict (slug) do nothing;

-- ── Products ────────────────────────────────────────────────────────
-- Each row: name, slug, sku, category slug, subcategory, collection slug, gender, price, original price, stock,
--           material, weight, size, colour, finish, tags, new, bestseller, featured, image base
do $$
declare
  r jsonb;
  pid uuid;
  base text;
  items jsonb := $j$[
   ["Aarohi Kundan Choker","aarohi-kundan-choker","AN-NK-001","necklace","Choker","bridal-edit","women",4299,5999,18,"Brass with 22k gold plating","42 g","Adjustable 14-16 in","Antique gold","Polished","kundan,choker,bridal,gold necklace",true,true,true,"necklace"],
   ["Meher Layered Chain","meher-layered-chain","AN-NK-002","necklace","Layered","everyday-elegance","women",2199,2999,30,"Brass, gold plated","18 g","16 in + 3 in extender","Champagne gold","Mirror","layered,chain,gold necklace,everyday",true,false,false,"necklace"],
   ["Tara Pendant Necklace","tara-pendant-necklace","AN-NK-003","necklace","Pendant","minimal-modern","women",1799,2499,40,"Sterling silver, gold vermeil","9 g","18 in","Gold","Polished","pendant,minimal,gold necklace",false,true,true,"necklace"],
   ["Rani Temple Haar","rani-temple-haar","AN-NK-004","necklace","Long haar","traditional","women",6999,9499,9,"Brass, 22k gold plated","78 g","28 in","Antique gold","Matte","temple,haar,traditional,gold necklace",false,false,true,"necklace"],
   ["Noor Cuff Bracelet","noor-cuff-bracelet","AN-BR-001","bracelets","Cuff","minimal-modern","women",1599,2199,35,"Brass, rose gold plated","22 g","Adjustable","Rose gold","Brushed","cuff,minimal,rose gold",true,true,false,"bracelets"],
   ["Sitara Chain Bracelet","sitara-chain-bracelet","AN-BR-002","bracelets","Chain","everyday-elegance","women",1299,1799,50,"Sterling silver, gold vermeil","6 g","6.5 in + 1 in","Gold","Polished","chain,bracelet,dainty",false,false,true,"bracelets"],
   ["Kadam Polki Kada","kadam-polki-kada","AN-BR-003","bracelets","Kada","festive-edit","women",3499,4799,14,"Brass, gold plated polki","48 g","2.4 / 2.6 in","Antique gold","Matte","polki,kada,festive,bracelet",true,false,false,"bracelets"],
   ["Jhilmil Chandbali Earrings","jhilmil-chandbali-earrings","AN-ER-001","earrings","Chandbali","festive-edit","women",1999,2799,28,"Brass, gold plated","16 g","Length 7 cm","Antique gold","Polished","chandbali,festive,earrings,jhumka",true,true,true,"earrings"],
   ["Mayura Jhumka","mayura-jhumka","AN-ER-002","earrings","Jhumka","traditional","women",1699,2399,34,"Brass, gold plated","14 g","Length 5.5 cm","Gold","Polished","jhumka,traditional,earrings",false,true,false,"earrings"],
   ["Luna Hoop Earrings","luna-hoop-earrings","AN-ER-003","earrings","Hoops","minimal-modern","women",999,1499,60,"Sterling silver, gold vermeil","5 g","Diameter 25 mm","Gold","Mirror","hoops,minimal,earrings,everyday",false,false,false,"earrings"],
   ["Zoya Drop Earrings","zoya-drop-earrings","AN-ER-004","earrings","Drops","everyday-elegance","women",1199,1699,44,"Brass, gold plated","7 g","Length 4.5 cm","Champagne gold","Polished","drop,earrings,gold",true,false,false,"earrings"],
   ["Ishani Solitaire Ring","ishani-solitaire-ring","AN-RG-001","rings","Solitaire","minimal-modern","women",1499,2099,45,"Sterling silver, rhodium","3 g","Sizes 6–9","Silver","Polished","solitaire,ring,minimal",true,true,true,"rings"],
   ["Vanya Stone Ring","vanya-stone-ring","AN-RG-002","rings","Statement","festive-edit","women",1299,1899,38,"Brass, gold plated","5 g","Adjustable","Gold","Polished","statement,ring,gold",false,false,false,"rings"],
   ["Aria Stackable Band","aria-stackable-band","AN-RG-003","rings","Band","everyday-elegance","women",799,1199,70,"Sterling silver, gold vermeil","2 g","Sizes 5–9","Gold","Brushed","band,stackable,ring,everyday",false,true,false,"rings"],
   ["Kabir Link Chain","kabir-link-chain","AN-MN-001","mens-jewellery","Chain","mens-collection","men",2499,3499,22,"Stainless steel, PVD gold","32 g","22 in","Gold","Polished","men,chain,link,gold chain",true,true,true,"men"],
   ["Arjun Steel Kada","arjun-steel-kada","AN-MN-002","mens-jewellery","Kada","mens-collection","men",1799,2499,26,"Stainless steel","40 g","2.6 / 2.8 in","Steel","Brushed","men,kada,steel",false,false,false,"men"],
   ["Veer Link Bracelet","veer-link-bracelet","AN-MN-003","mens-jewellery","Bracelet","mens-collection","men",1499,2099,30,"Stainless steel, oxidised","28 g","8 in","Gunmetal","Matte","men,bracelet,link,oxidised",true,false,false,"men"],
   ["Suhaag Classic Mangalsutra","suhaag-classic-mangalsutra","AN-MS-001","mangalsutra","Classic","traditional","women",2999,3999,20,"Gold plated, black beads","24 g","18 in","Gold and black","Polished","mangalsutra,traditional,black beads",false,true,true,"mangalsutra"],
   ["Anaya Diamond-Cut Mangalsutra","anaya-diamond-cut-mangalsutra","AN-MS-002","mangalsutra","Modern","minimal-modern","women",3499,4599,16,"Sterling silver, gold vermeil","14 g","20 in","Gold and black","Polished","mangalsutra,modern,daily wear",true,false,true,"mangalsutra"],
   ["Saanvi Short Mangalsutra","saanvi-short-mangalsutra","AN-MS-003","mangalsutra","Short","everyday-elegance","women",1999,2799,25,"Gold plated, black beads","12 g","16 in","Gold and black","Polished","mangalsutra,short,office wear",false,false,false,"mangalsutra"],
   ["Maharani Bugadi","maharani-bugadi","AN-BG-001","bugadi","Bugadi","traditional","women",1599,2199,24,"Brass, gold plated, pearls","10 g","Length 6 cm","Antique gold","Polished","bugadi,traditional,pearl",true,true,false,"bugadi"],
   ["Pearl Cluster Bugadi","pearl-cluster-bugadi","AN-BG-002","bugadi","Climber","bridal-edit","women",1899,2599,19,"Brass, gold plated, pearls","12 g","Length 7 cm","Gold","Polished","bugadi,pearl,bridal",false,false,true,"bugadi"],
   ["Payal Charm Anklet","payal-charm-anklet","AN-AN-001","anklet","Charm","everyday-elegance","women",899,1299,55,"Sterling silver","9 g","9–10 in","Silver","Polished","anklet,payal,charm",true,false,false,"anklet"],
   ["Ghungroo Silver Anklet","ghungroo-silver-anklet","AN-AN-002","anklet","Ghungroo","traditional","women",1499,2099,32,"Sterling silver","22 g","10 in","Silver","Oxidised","anklet,ghungroo,silver",false,true,false,"anklet"],
   ["Mirage Gold Anklet","mirage-gold-anklet","AN-AN-003","anklet","Chain","minimal-modern","women",999,1399,40,"Sterling silver, gold vermeil","7 g","9.5 in","Gold","Polished","anklet,gold,chain,minimal",false,false,false,"anklet"],
   ["Kalamkari Oxidised Choker","kalamkari-oxidised-choker","AN-OX-001","oxidised-necklace","Choker","oxidised-edit","women",1399,1999,36,"Oxidised German silver","30 g","Adjustable","Oxidised silver","Oxidised","oxidised,choker,boho,silver necklace",true,true,true,"oxidised"],
   ["Banjara Coin Necklace","banjara-coin-necklace","AN-OX-002","oxidised-necklace","Coin","oxidised-edit","women",1699,2399,21,"Oxidised German silver","44 g","24 in","Oxidised silver","Oxidised","oxidised,coin,tribal,necklace",false,false,true,"oxidised"],
   ["Mor Peacock Pendant Set","mor-peacock-pendant-set","AN-OX-003","oxidised-necklace","Set","festive-edit","women",1999,2899,15,"Oxidised German silver","52 g","20 in","Oxidised silver","Oxidised","oxidised,peacock,pendant,set",false,false,false,"oxidised"],
   ["Pearl Halo Studs","pearl-halo-studs","AN-ST-001","studs","Pearl","everyday-elegance","women",699,999,80,"Sterling silver, freshwater pearl","3 g","Diameter 8 mm","Gold","Polished","studs,pearl,everyday",true,true,false,"studs"],
   ["Rose Gold Solitaire Studs","rose-gold-solitaire-studs","AN-ST-002","studs","Solitaire","minimal-modern","women",799,1199,65,"Sterling silver, rose gold vermeil","3 g","Diameter 6 mm","Rose gold","Mirror","studs,rose gold,solitaire",false,false,true,"studs"],
   ["Starburst Cluster Studs","starburst-cluster-studs","AN-ST-003","studs","Cluster","festive-edit","women",899,1299,48,"Brass, gold plated","4 g","Diameter 12 mm","Gold","Polished","studs,cluster,festive",false,false,false,"studs"]
  ]$j$::jsonb;
begin
  for r in select * from jsonb_array_elements(items) loop
    if exists (select 1 from public.products where slug = r->>1) then continue; end if;
    insert into public.products (name, slug, sku, category_id, subcategory, collection_id, gender, price, original_price, stock,
        material, weight, size, colour, finish, care, tags, is_new_arrival, is_bestseller, is_featured, description, seo_title, seo_description)
    values (r->>0, r->>1, r->>2,
        (select id from public.categories where slug = r->>3), r->>4,
        (select id from public.collections where slug = r->>5), r->>6,
        (r->>7)::numeric, (r->>8)::numeric, (r->>9)::int,
        r->>10, r->>11, r->>12, r->>13, r->>14,
        'Store in a dry pouch. Avoid contact with perfume, water and chemicals. Wipe gently with a soft cloth after wear.',
        string_to_array(r->>15, ','), (r->>16)::boolean, (r->>17)::boolean, (r->>18)::boolean,
        'A thoughtfully crafted piece from the Queen collection — ' || lower(r->>0) || ' in ' || lower(r->>10) || '. Designed to be worn often and remembered for years, finished by hand and quality-checked before it reaches you.',
        (r->>0) || ' | Queen Jewellery',
        'Shop the ' || (r->>0) || ' — ' || lower(r->>10) || '. Free shipping and easy 2-day returns.')
    returning id into pid;
    base := r->>19;
    insert into public.product_media (product_id, url, sort_order) values (pid, '/placeholders/' || base || '-1.svg', 0), (pid, '/placeholders/' || base || '-2.svg', 1);
  end loop;
end $$;

-- ── Reviews / testimonials ──────────────────────────────────────────
insert into public.reviews (customer_name, avatar_url, rating, body, product_label, status, show_on_home, product_id)
select * from (values
 ('Ananya R.', '/placeholders/avatar-1.svg', 5, 'The Kundan choker looked even better in person. Packaging felt like opening a gift, and it matched my lehenga perfectly.', 'Aarohi Kundan Choker', 'approved', true, (select id from public.products where slug = 'aarohi-kundan-choker')),
 ('Riya S.', '/placeholders/avatar-2.svg', 5, 'I wear the Luna hoops every single day. Light, no irritation, and they still shine after months.', 'Luna Hoop Earrings', 'approved', true, (select id from public.products where slug = 'luna-hoop-earrings')),
 ('Sneha P.', '/placeholders/avatar-3.svg', 4, 'Bought the mangalsutra for my mother — she loved the modern look with a traditional feel. Delivery was quick.', 'Anaya Diamond-Cut Mangalsutra', 'approved', true, (select id from public.products where slug = 'anaya-diamond-cut-mangalsutra')),
 ('Pooja M.', '/placeholders/avatar-4.svg', 5, 'The oxidised choker gets compliments everywhere. Great weight and finish for the price.', 'Kalamkari Oxidised Choker', 'approved', true, (select id from public.products where slug = 'kalamkari-oxidised-choker')),
 ('Karan T.', '/placeholders/avatar-5.svg', 5, 'Gifted the link chain to my brother. Solid build and it looks far more expensive than it is.', 'Kabir Link Chain', 'approved', true, (select id from public.products where slug = 'kabir-link-chain')),
 ('Meera K.', '/placeholders/avatar-6.svg', 5, 'The solitaire ring is dainty, sparkly and stacks beautifully. Customer support helped me with sizing too.', 'Ishani Solitaire Ring', 'approved', true, (select id from public.products where slug = 'ishani-solitaire-ring'))
) as v(customer_name, avatar_url, rating, body, product_label, status, show_on_home, product_id)
where not exists (select 1 from public.reviews);

-- ── Coupon ──────────────────────────────────────────────────────────
insert into public.coupons (code, description, discount_type, discount_value, max_discount, min_order_value, usage_limit)
values ('WELCOME10', '10% off your first order', 'percent', 10, 750, 999, 500)
on conflict (code) do nothing;

-- ── Homepage sections ───────────────────────────────────────────────
insert into public.homepage_sections (key, label, title, subtitle, is_enabled, sort_order, content) values
 ('hero','Hero banner', null, null, true, 1, jsonb_build_object(
    'image_url','/placeholders/hero.svg','video_url','',
    'heading','EVERY PIECE TELLS A STORY','subheading','Timeless jewellery, thoughtfully chosen for every moment.',
    'primary_label','SHOP COLLECTION','primary_href','/shop','secondary_label','EXPLORE NEW ARRIVALS','secondary_href','/new-arrivals','overlay',35)),
 ('categories','Shop by category','Shop by Category','Find your piece, by the way you wear it.', true, 2, '{}'::jsonb),
 ('new_arrivals','New arrivals','NEW ARRIVALS','Discover the pieces everyone is talking about.', true, 3, '{"limit":8}'::jsonb),
 ('featured_collection','Featured collection', null, null, true, 4, jsonb_build_object(
    'image_url','/placeholders/feature.svg','eyebrow','The Signature Edit','heading','THE ART OF ADORNMENT',
    'body','Jewellery is more than ornament — it is memory, ritual and quiet confidence. Discover handcrafted designs that move effortlessly from morning chai to midnight celebration.',
    'cta_label','EXPLORE COLLECTION','cta_href','/collections','reverse',false)),
 ('styles','Shop by style','Shop by Style','Curated edits for every mood and occasion.', true, 5, '{}'::jsonb),
 ('bestsellers','Bestsellers','BESTSELLERS','Loved, re-ordered and gifted again and again.', true, 6, '{"limit":10}'::jsonb),
 ('featured_products','Featured products','Featured Pieces','Handpicked by our stylists.', false, 7, '{"limit":4}'::jsonb),
 ('promo_banner','Promotional banners', null, null, true, 8, jsonb_build_object('banners', jsonb_build_array(jsonb_build_object(
    'id','b1','enabled',true,'image_url','/placeholders/banner.svg','heading','YOUR NEXT SIGNATURE PIECE',
    'body','Find jewellery made to become part of your story.','cta_label','SHOP NOW','cta_href','/shop')))),
 ('instagram','Instagram gallery','AS SEEN ON YOU','Tag @queen_jewellery.in to be featured.', true, 9, jsonb_build_object(
    'handle','@queen_jewellery.in','url','https://www.instagram.com/queen_jewellery.in',
    'images', jsonb_build_array(
      jsonb_build_object('url','/placeholders/insta-1.svg'),jsonb_build_object('url','/placeholders/insta-2.svg'),
      jsonb_build_object('url','/placeholders/insta-3.svg'),jsonb_build_object('url','/placeholders/insta-4.svg'),
      jsonb_build_object('url','/placeholders/insta-5.svg'),jsonb_build_object('url','/placeholders/insta-6.svg'),
      jsonb_build_object('url','/placeholders/insta-7.svg'),jsonb_build_object('url','/placeholders/insta-8.svg')))),
 ('testimonials','Customer reviews','Loved by our customers','Real words from people who wear Queen.', true, 10, '{}'::jsonb),
 ('trust','Trust badges', null, null, true, 11, jsonb_build_object('items', jsonb_build_array(
    jsonb_build_object('icon','gem','title','Premium Quality','text','Skin-friendly materials, hand-finished and inspected piece by piece.'),
    jsonb_build_object('icon','package','title','Secure Packaging','text','Every order arrives gift-ready in tamper-proof, protective packaging.'),
    jsonb_build_object('icon','headset','title','Easy Support','text','Real people on WhatsApp and email, six days a week.'),
    jsonb_build_object('icon','shield','title','Trusted Jewellery','text','2-day returns and a promise to make things right.'))))
on conflict (key) do nothing;
