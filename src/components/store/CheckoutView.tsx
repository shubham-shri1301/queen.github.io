'use client';
import { useRouter } from 'next/navigation';
import { Lock, ShoppingBag, Tag } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createCheckoutOrder, notifyOrderPlaced } from '@/app/actions/orders';
import { logPaymentLaunchFailure, startOnlinePayment } from '@/app/actions/payments';
import { launchPayment } from '@/lib/payments/launch';
import { useAuth, useCart } from '@/components/providers/StoreProvider';
import { Img } from '@/components/ui/Img';
import { EmptyState } from '@/components/ui/States';
import { Skeleton } from '@/components/ui/Skeleton';
import { createClient } from '@/lib/supabase/client';
import type { Address, PaymentSettings } from '@/lib/types';
import { INDIAN_STATES, formatPrice } from '@/lib/utils';
import { shippingFor, useCoupon } from './useCoupon';

type F = { name: string; phone: string; line1: string; line2: string; city: string; state: string; pincode: string; notes: string };
const EMPTY: F = { name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', notes: '' };
type CheckoutErrorKey = keyof F | 'email';

const normalizedPhone = (value: string) => {
  const compact = value.trim().replace(/[\s-]/g, '');
  const national = compact.replace(/^\+91/, '').replace(/^0/, '');
  return /^\d{10}$/.test(national) ? national : '';
};

export function CheckoutView({ shippingFee, freeAbove }: { shippingFee: number; freeAbove: number }) {
  const cart = useCart();
  const { user, loading } = useAuth();
  const router = useRouter();
  const coupon = useCoupon();
  const supabase = useMemo(() => createClient(), []);
  const [f, setF] = useState<F>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<CheckoutErrorKey, string>>>({});
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [pay, setPay] = useState<PaymentSettings | null>(null);
  const [method, setMethod] = useState('cod');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    supabase.from('payment_settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => {
      const p = (data as PaymentSettings | null) ?? null;
      setPay(p);
      if (p && !p.cod_enabled && p.is_enabled && p.provider !== 'none') setMethod('online');
    });
  }, [supabase]);

  useEffect(() => {
    if (!user) return;
    setF((cur) => ({ ...cur, name: cur.name || (user.user_metadata?.full_name as string) || (user.user_metadata?.name as string) || '', phone: cur.phone || (user.user_metadata?.phone as string) || '' }));
    supabase.from('profiles').select('full_name, phone').eq('id', user.id).maybeSingle().then(({ data }) => {
      if (data) setF((cur) => ({ ...cur, name: cur.name || data.full_name || '', phone: cur.phone || data.phone || '' }));
    });
    supabase.from('addresses').select('*').eq('user_id', user.id).order('is_default', { ascending: false }).then(({ data }) => {
      const list = (data ?? []) as Address[];
      setAddresses(list);
      const d = list[0];
      if (d) fillAddress(d);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, supabase]);

  const fillAddress = (a: Address) => setF((cur) => ({ ...cur, name: a.full_name, phone: a.phone, line1: a.line1, line2: a.line2 ?? '', city: a.city, state: a.state, pincode: a.pincode }));
  const set = (k: keyof F) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { setF((c) => ({ ...c, [k]: e.target.value })); setErrors((c) => ({ ...c, [k]: undefined })); };

  const after = Math.max(cart.subtotal - coupon.discount, 0);
  const ship = shippingFor(after, shippingFee, freeAbove);
  const total = after + ship;
  const onlineOn = !!pay?.is_enabled && pay.provider !== 'none';
  const hasOut = cart.lines.some((l) => l.stock <= 0);

  const validate = () => {
    const e: Partial<Record<CheckoutErrorKey, string>> = {};
    if (f.name.trim().length < 2) e.name = 'Enter your full name';
    if (!normalizedPhone(f.phone)) e.phone = 'Enter a valid 10-digit mobile number';
    if (!user?.email?.trim()) e.email = 'Email is unavailable for this session. Please sign in again.';
    if (f.line1.trim().length < 1) e.line1 = 'Enter your address';
    if (!f.city.trim()) e.city = 'Enter your city';
    if (!f.state.trim()) e.state = 'Select your state';
    if (!/^\d{6}$/.test(f.pincode.trim())) e.pincode = 'Enter a valid 6-digit pincode';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (busy) return;
    setServerError('');
    if (!user) { router.push('/register?next=%2Fcheckout'); return; }
    if (!validate()) { document.querySelector('[data-invalid="true"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    setBusy(true);
    let result: Awaited<ReturnType<typeof createCheckoutOrder>>;
    try {
      result = await createCheckoutOrder({
        name: f.name, phone: f.phone, address_line1: f.line1, address_line2: f.line2, city: f.city, state: f.state, pincode: f.pincode,
        coupon_code: coupon.code ?? '', payment_method: method === 'cod' ? 'cod' : pay?.provider ?? 'online', notes: f.notes,
        items: cart.lines.map((l) => ({ product_id: l.product_id, quantity: l.quantity })),
      });
    } catch {
      setBusy(false);
      setServerError('We could not create your order. Please try again.');
      return;
    }
    if (result.error) {
      setBusy(false);
      if (result.field) {
        const key = result.field;
        setErrors((current) => ({ ...current, [key]: result.error }));
        requestAnimationFrame(() => document.querySelector(`[data-invalid="true"][data-field="${key}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
        setServerError('');
      } else setServerError(result.error);
      return;
    }
    const order = result.data!;
    cart.clear(); coupon.remove();
    notifyOrderPlaced(order.id).catch(() => undefined);
    if (method !== 'cod') {
      let r: Awaited<ReturnType<typeof startOnlinePayment>>;
      try {
        r = await startOnlinePayment(order.id);
      } catch {
        setBusy(false);
        setServerError('Your order was created, but we could not start the payment. Please try again.');
        return;
      }
      if (!r.ok || !r.session) {
        setBusy(false);
        setServerError(r.error || 'We could not start the payment. Your order was created; please try again.');
        return;
      }
      try {
        await launchPayment(r.session);
        return;
      } catch (error) {
        const reason = error instanceof Error ? error.message : 'Unknown error';
        await logPaymentLaunchFailure(order.id, reason.startsWith('Could not load') ? 'sdk-load' : 'checkout', reason);
        setBusy(false);
        setServerError(`Payment could not open: ${reason}. Your order is saved, you can pay again from My Orders.`);
        return;
      }
    }
    router.push(`/order-confirmation/${order.id}`);
  };

  const field = ({ k, label, type = 'text', auto, inputMode, className = '' }: { k: keyof F; label: string; type?: string; auto?: string; inputMode?: 'numeric' | 'tel' | 'email'; className?: string }) => (
    <div className={className}>
      <label className="field-label" htmlFor={`co-${k}`}>{label}</label>
      <input id={`co-${k}`} type={type} autoComplete={auto} inputMode={inputMode} value={f[k]} onChange={set(k)} className={`field ${errors[k] ? 'border-danger' : ''}`} aria-invalid={!!errors[k]} data-invalid={!!errors[k]} data-field={k} />
      {errors[k] && <p className="field-error" role="alert">{errors[k]}</p>}
    </div>
  );

  if (!cart.ready || loading) return <div className="container-x py-16"><Skeleton className="mb-8 h-10 w-60" /><div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]"><Skeleton className="h-[520px]" /><Skeleton className="h-[420px]" /></div></div>;
  if (!cart.lines.length) return <div className="container-x py-20"><EmptyState title="Your cart is empty" text="Add a piece you love to begin checkout." action={{ href: '/shop', label: 'Shop collection' }} /></div>;

  return (
    <div className="container-x py-10 md:py-16">
      <h1 className="font-serif text-3xl uppercase tracking-[0.14em] text-ink md:text-4xl">Checkout</h1>
      <form onSubmit={submit} noValidate className="mt-10 grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
        <div className="space-y-10">
          <section aria-labelledby="co-contact">
            <h2 id="co-contact" className="mb-5 text-[12px] font-medium uppercase tracking-luxe text-gold-700">1 · Customer details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {field({ k: 'name', label: 'Full name', auto: 'name', className: 'sm:col-span-2' })}
              {field({ k: 'phone', label: 'Mobile', type: 'tel', auto: 'tel', inputMode: 'tel' })}
              <div>
                <label className="field-label" htmlFor="co-email">Email</label>
                <div className="relative">
                  <input id="co-email" type="email" value={user?.email ?? ''} readOnly aria-invalid={!!errors.email} data-invalid={!!errors.email} data-field="email" className={`field cursor-not-allowed bg-ivory-100 pr-10 text-ink-500 ${errors.email ? 'border-danger text-danger' : ''}`} autoComplete="email" />
                  <Lock size={15} aria-hidden className="absolute right-3 top-1/2 -translate-y-1/2 text-gold-700" />
                </div>
                {errors.email ? <p className="field-error" role="alert">{errors.email}</p> : <p className="mt-1 text-xs text-ink-400">You signed up with this email. It can't be changed here.</p>}
              </div>
            </div>
          </section>
          <section aria-labelledby="co-address">
            <h2 id="co-address" className="mb-5 text-[12px] font-medium uppercase tracking-luxe text-gold-700">2 · Delivery address</h2>
            {addresses.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2">{addresses.map((a) => <button type="button" key={a.id} onClick={() => fillAddress(a)} className="min-h-[40px] border border-gold/40 bg-white px-4 text-xs text-ink hover:border-gold-600">{a.label} · {a.city}</button>)}</div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              {field({ k: 'line1', label: 'Address', auto: 'address-line1', className: 'sm:col-span-2' })}
              {field({ k: 'line2', label: 'Apartment, landmark (optional)', auto: 'address-line2', className: 'sm:col-span-2' })}
              {field({ k: 'city', label: 'City', auto: 'address-level2' })}
              <div>
                <label className="field-label" htmlFor="co-state">State</label>
                <select id="co-state" value={f.state} onChange={set('state')} className={`field ${errors.state ? 'border-danger' : ''}`} autoComplete="address-level1" aria-invalid={!!errors.state} data-invalid={!!errors.state} data-field="state">
                  <option value="">Select state</option>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
                </select>
                {errors.state && <p className="field-error" role="alert">{errors.state}</p>}
              </div>
              {field({ k: 'pincode', label: 'Pincode', auto: 'postal-code', inputMode: 'numeric' })}
              <div className="sm:col-span-2"><label className="field-label" htmlFor="co-notes">Order note (optional)</label><textarea id="co-notes" className="field min-h-[80px]" value={f.notes} onChange={set('notes')} maxLength={300} /></div>
            </div>
          </section>
          <section aria-labelledby="co-pay">
            <h2 id="co-pay" className="mb-5 text-[12px] font-medium uppercase tracking-luxe text-gold-700">3 · Payment</h2>
            {!pay ? <Skeleton className="h-28" /> : (
              <div className="space-y-3" role="radiogroup" aria-label="Payment method">
                {pay.cod_enabled && (
                  <label className={`flex cursor-pointer items-start gap-3 border p-4 ${method === 'cod' ? 'border-gold-600 bg-white' : 'border-gold/30'}`}>
                    <input type="radio" name="pay" checked={method === 'cod'} onChange={() => setMethod('cod')} className="mt-1 accent-[#A98543]" />
                    <span><span className="block text-sm font-medium text-ink">Pay on delivery</span><span className="text-xs text-ink-500">Pay in cash or UPI when your order arrives.</span></span>
                  </label>
                )}
                {onlineOn ? (
                  <label className={`flex cursor-pointer items-start gap-3 border p-4 ${method === 'online' ? 'border-gold-600 bg-white' : 'border-gold/30'}`}>
                    <input type="radio" name="pay" checked={method === 'online'} onChange={() => setMethod('online')} className="mt-1 accent-[#A98543]" />
                    <span><span className="block text-sm font-medium text-ink">Pay online ({pay.provider.charAt(0).toUpperCase() + pay.provider.slice(1)})</span><span className="text-xs text-ink-500">UPI, cards and netbanking — secure payment.</span></span>
                  </label>
                ) : (
                  <div className="flex items-start gap-3 border border-dashed border-gold/40 p-4 opacity-60"><input type="radio" disabled className="mt-1" aria-label="Online payment unavailable" /><span><span className="block text-sm font-medium text-ink">Online payment (UPI / Cards) — coming soon</span><span className="text-xs text-ink-500">We’re setting this up. Pay on delivery for now.</span></span></div>
                )}
                {!pay.cod_enabled && !onlineOn && <p className="field-error" role="alert">No payment method is available right now. Please contact us.</p>}
              </div>
            )}
          </section>
        </div>

        <aside aria-label="Order summary" className="h-fit border border-gold/30 bg-white p-5 md:p-7 lg:sticky lg:top-28">
          <h2 className="font-serif text-2xl text-ink">Order summary</h2>
          <ul className="mt-5 divide-y divide-gold/20">
            {cart.lines.map((l) => (
              <li key={l.product_id} className="flex gap-3 py-3">
                <span className="relative block h-20 w-16 shrink-0 overflow-hidden bg-ivory-200"><Img src={l.image} alt={l.name} sizes="64px" /><span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center bg-ink px-1 text-[10px] text-ivory">{l.quantity}</span></span>
                <span className="min-w-0 flex-1"><span className="line-clamp-2 block text-sm text-ink">{l.name}</span>{l.stock <= 0 && <span className="text-xs text-danger">Out of stock</span>}</span>
                <span className="text-sm">{formatPrice(l.price * l.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-gold/20 pt-4">
            {coupon.code ? (
              <div className="flex items-center justify-between border border-success/40 bg-success/5 px-3 py-2.5 text-sm"><span className="flex items-center gap-2 text-success"><Tag size={15} />{coupon.code} applied</span><button type="button" onClick={coupon.remove} className="text-xs uppercase tracking-wider text-ink-500 hover:text-danger">Remove</button></div>
            ) : (
              <div className="flex gap-2"><label htmlFor="co-coupon" className="sr-only">Coupon code</label><input id="co-coupon" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); coupon.apply(code); } }} placeholder="Coupon code" className="field !py-2.5 uppercase" /><button type="button" className="btn-outline btn-sm shrink-0" disabled={coupon.busy || !code.trim()} onClick={() => coupon.apply(code)}>{coupon.busy ? '…' : 'Apply'}</button></div>
            )}
            {coupon.message && !coupon.code && <p className="field-error">{coupon.message}</p>}
          </div>
          <dl className="mt-5 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-ink-500">Subtotal</dt><dd>{formatPrice(cart.subtotal)}</dd></div>
            {coupon.discount > 0 && <div className="flex justify-between text-success"><dt>Discount</dt><dd>− {formatPrice(coupon.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-ink-500">Shipping</dt><dd>{ship === 0 ? 'Free' : formatPrice(ship)}</dd></div>
            <div className="flex justify-between border-t border-gold/25 pt-3 font-serif text-2xl"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
          </dl>
          {serverError && <p role="alert" className="mt-4 border border-danger/30 bg-danger/5 p-3 text-sm text-danger">{serverError}</p>}
          {hasOut && <p role="alert" className="mt-4 text-sm text-danger">Remove out-of-stock items from your cart to continue.</p>}
          <button className="btn-primary mt-5 w-full" type="submit">{busy ? 'Placing order…' : <><Lock size={14} /> Place order · {formatPrice(total)}</>}</button>
          <p className="mt-3 flex items-center justify-center gap-2 text-center text-[11px] text-ink-400"><ShoppingBag size={12} /> Prices are confirmed securely when you place the order.</p>
        </aside>
      </form>
    </div>
  );
}
