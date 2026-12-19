import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Img } from '@/components/ui/Img';
import { PaymentStatus } from '@/components/store/PaymentStatus';
import { createClient, getUser } from '@/lib/supabase/server';
import type { Order } from '@/lib/types';
import { formatDate, formatPrice, ORDER_STATUS_LABEL } from '@/lib/utils';

export const metadata: Metadata = { title: 'Order details', robots: { index: false } };

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getUser();
  if (!user) redirect(`/login?next=/account/orders/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase.from('orders').select('*, order_items(*), order_events(*)').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) notFound();
  const o = data as Order;
  const events = [...(o.order_events ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));
  return (
    <div>
      <Link href="/account/orders" className="text-xs uppercase tracking-[0.16em] text-ink-500 hover:text-ink">← All orders</Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-serif text-3xl text-ink">{o.order_number}</h2><span className="border border-gold/50 px-3 py-1.5 text-[11px] uppercase tracking-[0.16em] text-gold-700">{ORDER_STATUS_LABEL[o.status]}</span></div>
      <p className="mt-1 text-sm text-ink-400">Placed {formatDate(o.created_at, true)}{o.tracking_number && <> · Tracking: <b className="text-ink">{o.tracking_number}</b></>}</p>
      <p className="mt-1 text-sm text-ink-500">Account email: {user.email}</p>
      <div className="mt-8 grid gap-8 xl:grid-cols-[1.5fr_1fr]">
        <section className="border border-gold/30 bg-white p-5" aria-label="Items">
          <ul className="divide-y divide-gold/20">{(o.order_items ?? []).map((i) => <li key={i.id} className="flex gap-4 py-4 first:pt-0"><span className="relative block h-20 w-16 shrink-0 overflow-hidden bg-ivory-200"><Img src={i.image_url} alt={i.name} sizes="64px" /></span><span className="flex-1 text-sm">{i.name}<span className="block text-xs text-ink-400">Qty {i.quantity} × {formatPrice(i.price)}</span></span><span className="text-sm">{formatPrice(i.price * i.quantity)}</span></li>)}</ul>
          <dl className="mt-4 space-y-2 border-t border-gold/25 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-ink-500">Subtotal</dt><dd>{formatPrice(o.subtotal)}</dd></div>
            {Number(o.discount) > 0 && <div className="flex justify-between text-success"><dt>Discount</dt><dd>− {formatPrice(o.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-ink-500">Shipping</dt><dd>{Number(o.shipping_fee) === 0 ? 'Free' : formatPrice(o.shipping_fee)}</dd></div>
            <div className="flex justify-between border-t border-gold/25 pt-3 font-serif text-xl"><dt>Total</dt><dd>{formatPrice(o.total)}</dd></div>
          </dl>
        </section>
        <div className="space-y-6 text-sm">
          <section className="border border-gold/30 bg-white p-5"><h3 className="text-[11px] uppercase tracking-luxe text-gold-700">Delivery address</h3><address className="mt-3 not-italic leading-relaxed text-ink-700">{o.customer_name}<br />{o.address_line1}{o.address_line2 && <>, {o.address_line2}</>}<br />{o.city}, {o.state} {o.pincode}<br />{o.phone}<br />{user.email}</address></section>
          <section className="border border-gold/30 bg-white p-5"><h3 className="text-[11px] uppercase tracking-luxe text-gold-700">Payment</h3><p className="mt-3 text-ink-700">{o.payment_method === 'cod' ? 'Pay on delivery' : `Online (${o.payment_provider ?? o.payment_method})`} · {o.payment_status}</p>{o.payment_method !== 'cod' && o.status !== 'cancelled' && !['cancelled', 'refunded'].includes(o.payment_status) && <PaymentStatus orderId={o.id} initial={o.payment_status} method={o.payment_method} allowPay={o.payment_status === 'pending'} />}</section>
          <section className="border border-gold/30 bg-white p-5"><h3 className="text-[11px] uppercase tracking-luxe text-gold-700">Timeline</h3><ol className="mt-3 space-y-3">{events.map((e, i) => <li key={i} className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rotate-45 bg-gold" /><span><b className="font-medium">{ORDER_STATUS_LABEL[e.status] ?? e.status}</b>{e.note && <span className="text-ink-500"> — {e.note}</span>}<span className="block text-xs text-ink-400">{formatDate(e.created_at, true)}</span></span></li>)}</ol></section>
        </div>
      </div>
    </div>
  );
}
