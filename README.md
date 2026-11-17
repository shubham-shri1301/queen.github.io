# Queen Jewellery — storefront + admin dashboard

> Update your live store details (phone, address, GST, Instagram): run `supabase/store-details.sql` once in the Supabase SQL Editor (or edit them in Admin → Store settings).
>
> Already deployed with the old name? Run `supabase/rename-to-queen.sql` once in the Supabase SQL Editor to rename the content already in your database (store name, homepage text, product text, Instagram handle). New installs already use Queen. You can always change the name later in Admin → Store settings.

A complete jewellery e-commerce system: premium customer storefront, a separate role-protected admin dashboard, and a Postgres database (Supabase). Everything on the site — products, prices, categories, homepage sections, hero image/video, reviews, coupons, orders, settings — is read from the database, and every admin save updates the live storefront immediately.

Stack: Next.js 15 (App Router) · TypeScript · Tailwind CSS · Supabase (Postgres, Auth, Storage, Row Level Security).

---

## 1. Set up (about 10 minutes)

**Step 1 — Create a Supabase project.** Go to supabase.com → New project (free tier is fine). Save the database password.

**Step 2 — Create the tables.** Supabase → SQL Editor → New query. Paste the full contents of `supabase/schema.sql` and press Run. Then a second new query with `supabase/seed.sql` (sample products, categories, homepage, reviews, and the coupon `WELCOME10`). Safe to re-run.

**Step 3 — Add your keys.** Copy `.env.example` to `.env.local`. In Supabase → Project Settings → API copy the **Project URL** and the **anon public** key into it. Set `NEXT_PUBLIC_SITE_URL` to your real domain when you deploy.

**Step 4 — Install and run.**
```
npm install
npm run dev
```
Open http://localhost:3000 (store) and http://localhost:3000/admin (dashboard).

**Step 5 — Create your first admin.**
1. Open http://localhost:3000/register and create a normal account with your email.
2. In Supabase → SQL Editor run (replace the email):
```
insert into public.admin_users (user_id, role)
select id, 'super_admin' from auth.users where email = 'you@example.com'
on conflict (user_id) do update set role = 'super_admin';
```
3. Sign in at `/admin/login`. After that, add teammates from Admin → Team & roles (they register as customers first, then you assign a role).

Tip: in Supabase → Authentication → Providers → Email, turn off "Confirm email" while testing, otherwise new accounts must click the email link first.

**Step 6 — Make it yours (all inside the admin, no code):** Store settings (name, logo, contact, GST, shipping, policies) → Categories → Products → Homepage builder → Media library.

### Roles
| Role | Can do |
|---|---|
| Super Admin | everything, including payment settings and team |
| Admin | everything except payment secrets and team |
| Content Manager | products, categories, collections, homepage, media, reviews |
| Order Manager | orders and customers |

Permissions are enforced by the database (Row Level Security), not just hidden in the UI.

---

## 2. Google login (optional)
Supabase → Authentication → Providers → Google: enable it and paste a Google OAuth client ID/secret (created in Google Cloud Console → Credentials, redirect URI shown in Supabase). Then Authentication → URL Configuration: set Site URL to your domain and add `https://your-domain/auth/callback` (and `http://localhost:3000/auth/callback`) to Redirect URLs. The "Continue with Google" button then works.

## 3. Order-status emails (optional)
Create a free account at resend.com, verify your sender domain, and put `RESEND_API_KEY` and `EMAIL_FROM` in `.env.local`. When you change an order's status in the admin, the customer is emailed. Without a key everything still works; updates are shown in the customer's "My Orders" page instead.

## 4. Deploy
Push to GitHub and import into Vercel (or any Node host). Add the same environment variables. Run `npm run build` locally first if you want to check. In Supabase → Authentication → URL Configuration, set your production URL.

---

## 5. Online payments with Cashfree (built in)
Checkout offers **Pay online (Cashfree)** next to Pay on Delivery once you finish this one-time setup.

1. **Get keys.** In the Cashfree dashboard → Developers → API Keys, copy the **App ID** and **Secret Key**. Start with the *Test/Sandbox* pair; switch to *Production* keys when Cashfree has activated your account.
2. **Add the server key.** Supabase → Project Settings → API → copy the **service_role** key. In Vercel → Project → Settings → Environment Variables add `SUPABASE_SERVICE_ROLE_KEY` = that key (never prefix it with NEXT_PUBLIC_, never share it), also confirm `NEXT_PUBLIC_SITE_URL` = your live address (https). Redeploy. The server uses this key only to read your Cashfree secret and to mark orders paid.
3. **Save in the admin.** Admin → Payment settings: Provider **Cashfree**, Mode **Test**, App ID, Secret Key, tick **Enable online payments**, Save.
4. **Webhook (recommended).** Cashfree dashboard → Developers → Webhooks → add `https://YOUR-SITE/api/payments/webhook/cashfree` (event: Payment Success). It makes sure orders are marked paid even if the customer closes the tab after paying. Without it, payment is still confirmed when the customer returns to the order page.
5. **Test.** Place an order with Pay online, pay with Cashfree's test UPI/card details, and confirm the order shows *paid* and *confirmed*. Then change Mode to **Live**, enter Production keys, save.

How it stays safe: totals are computed in the database, the server asks Cashfree for the real payment status (the browser and webhook body are never trusted on their own), webhook signatures are verified, the paid amount must equal the order total, and the secret lives in a table the browser cannot read. An unpaid online order stays *pending*; the customer can use **Pay now** on the order page, and you can cancel it in Admin → Orders.

Razorpay and Stripe adapters are still stubs (`src/lib/payments/`); Cashfree is the template for adding them.

---

## 6. Project map
```
supabase/schema.sql     tables, RLS policies, business-logic functions, storage bucket
supabase/seed.sql       starter catalogue and homepage
src/app/(store)/        customer site: home, shop, product, cart/checkout, account, auth
src/app/admin/          admin dashboard (login + protected panel)
src/components/store/   storefront components
src/components/admin/   admin components (media picker, charts, forms…)
src/lib/data.ts         cached public reads (invalidated on every admin save)
src/lib/payments/       payment-provider adapters
src/app/actions/        server actions (cache revalidation, order status + email, payments)
public/placeholders/    generated jewellery placeholder images (npm run placeholders)
```

## 7. Good to know
- Placeholder jewellery illustrations are used until you upload real photos in Admin → Media library (images are auto-compressed to WebP in the browser). Upload photos, then set them on products/categories/hero.
- Public pages are cached by tag and refreshed the moment you save in the admin. If you edit rows directly in the Supabase table editor instead, the storefront catches up within ~5 minutes.
- Uploaded media is served from your Supabase Storage bucket `media` (public read, admin-only write).
- Orders decrement stock inside the database transaction, so stock cannot be oversold.
- `/admin`, `/account`, `/checkout` are excluded from search engines; `sitemap.xml` and `robots.txt` are generated.

## 8. What was verified
Type-check and production build pass. The database schema, seed and every function (coupon validation, order creation with stock locking, search, dashboard) were run against a real PostgreSQL 16. The full app was then exercised in a real browser (desktop + mobile) against PostgreSQL + PostgREST with a local stand-in for Supabase Auth and Storage: browsing, search, filters, cart, coupon, wishlist, guest and signed-in checkout, registration/login, order history and tracking, admin login, product create/edit/disable, homepage hero and section changes, categories, coupons, reviews approval, media upload, settings, customer blocking, and order status updates — each confirmed to reflect on the storefront. Not exercised against a live Supabase project: Google sign-in, email confirmation / password-reset emails, and real Storage uploads; please run through those once after setup.
