import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { PaymentStatus } from '@/components/store/PaymentStatus';
import { Img } from '@/components/ui/Img';
import { createClient, getUser } from '@/lib/supabase/server';
import type { Order, OrderEvent, OrderItem } from '@/lib/types';
import { formatDate, formatPrice, ORDER_STATUS_LABEL } from '@/lib/utils';

export const metadata: Metadata = { title: 'Order confirmed', robots: { index: false, follow: false } };

export default async function Confirmation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/order-confirmation/${id}`)}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.rpc('get_order_public', { p_id: id });
  const r = data as { order: Order; items: OrderItem[]; events: OrderEvent[] } | null;
  if (!r?.order) notFound();
  const { order: o, items, events } = r;
  if (o.user_id !== user.id) notFound();
  const accountEmail = user.email ?? o.email;
  return (
    <div className="container-x max-w-4xl py-14 md:py-20">
      <div className="text-center">
        <CheckCircle2 size={48} strokeWidth={1} className="mx-auto text-gold-600" />
        <h1 className="mt-4 font-serif text-4xl uppercase tracking-[0.12em] text-ink">Thank you, {o.customer_name.split(' ')[0]}</h1>
        <p className="mt-3 text-sm text-ink-500">Your order <b className="text-ink">{o.order_number}</b> has been placed. A confirmation will be sent to {accountEmail}.</p>
      </div>
      <div className="mt-12 grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <section aria-label="Items" className="border border-gold/30 bg-white p-6">
          <ul className="divide-y divide-gold/20">
            {items.map((i) => (
              <li key={i.id} className="flex gap-4 py-4 first:pt-0"><span className="relative block h-20 w-16 shrink-0 overflow-hidden bg-ivory-200"><Img src={i.image_url} alt={i.name} sizes="64px" /></span><span className="flex-1 text-sm text-ink">{i.name}<span className="block text-xs text-ink-400">Qty {i.quantity}</span></span><span className="text-sm">{formatPrice(i.price * i.quantity)}</span></li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-gold/25 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-ink-500">Subtotal</dt><dd>{formatPrice(o.subtotal)}</dd></div>
            {Number(o.discount) > 0 && <div className="flex justify-between text-success"><dt>Discount {o.coupon_code && `(${o.coupon_code})`}</dt><dd>− {formatPrice(o.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-ink-500">Shipping</dt><dd>{Number(o.shipping_fee) === 0 ? 'Free' : formatPrice(o.shipping_fee)}</dd></div>
            <div className="flex justify-between border-t border-gold/25 pt-3 font-serif text-2xl"><dt>Total</dt><dd>{formatPrice(o.total)}</dd></div>
          </dl>
        </section>
        <div className="space-y-6 text-sm">
          <section className="border border-gold/30 bg-white p-6"><h2 className="text-[11px] uppercase tracking-luxe text-gold-700">Delivering to</h2><address className="mt-3 not-italic leading-relaxed text-ink-700">{o.customer_name}<br />{o.address_line1}{o.address_line2 && <>, {o.address_line2}</>}<br />{o.city}, {o.state} {o.pincode}<br />{o.phone}<br />{accountEmail}</address></section>
          <section className="border border-gold/30 bg-white p-6"><h2 className="text-[11px] uppercase tracking-luxe text-gold-700">Payment</h2><p className="mt-3 text-ink-700">{o.payment_method === 'cod' ? 'Pay on delivery' : `Online (${o.payment_provider ?? o.payment_method})`}<br /><span className="text-ink-400">Status: {o.payment_status}</span></p><PaymentStatus orderId={o.id} initial={o.payment_status} method={o.payment_method} /></section>
          <section className="border border-gold/30 bg-white p-6"><h2 className="text-[11px] uppercase tracking-luxe text-gold-700">Order timeline</h2>
            <ol className="mt-3 space-y-3">{events.map((e, i) => <li key={i} className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rotate-45 bg-gold" /><span><b className="font-medium text-ink">{ORDER_STATUS_LABEL[e.status] ?? e.status}</b>{e.note && <span className="text-ink-500"> — {e.note}</span>}<span className="block text-xs text-ink-400">{formatDate(e.created_at, true)}</span></span></li>)}</ol>
          </section>
        </div>
      </div>
      <div className="mt-12 flex flex-wrap justify-center gap-3"><Link href="/shop" className="btn-primary">Continue shopping</Link><Link href="/account/orders" className="btn-outline">My orders</Link></div>
    </div>
  );
}
