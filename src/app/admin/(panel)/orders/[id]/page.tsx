'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { updateOrderStatus } from '@/app/actions/orders';
import { ORDER_STATUSES, type Order, type OrderStatus } from '@/lib/types';
import { formatDate, formatPrice, ORDER_STATUS_LABEL } from '@/lib/utils';
import { AdminEmpty, AdminError, Badge, Field, ImgThumb, Spinner, statusTone, TableSkeleton } from '@/components/admin/ui';
import { ORDERS, RoleGuard } from '@/components/admin/RoleGuard';
import { useLoad } from '@/components/admin/hooks';
import { useToast } from '@/components/admin/AdminToast';

export default function OrderDetail() { return <RoleGuard allow={ORDERS}><Inner /></RoleGuard>; }

function Inner() {
  const { id } = useParams<{ id: string }>();
  const sb = createClient();
  const toast = useToast();
  const { data: o, loading, error, reload } = useLoad(async () => {
    const { data, error } = await sb.from('orders').select('*, order_items(*), order_events(*)').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return data as Order | null;
  }, [id]);
  const [status, setStatus] = useState<OrderStatus>('pending');
  const [note, setNote] = useState(''); const [tracking, setTracking] = useState('');
  const [saving, setSaving] = useState(false);
  const [mailed, setMailed] = useState<boolean | null>(null);
  useEffect(() => { if (o) { setStatus(o.status); setTracking(o.tracking_number ?? ''); } }, [o]);

  async function update() {
    if (!o) return;
    setSaving(true);
    const res = await updateOrderStatus({ orderId: o.id, status, note: note.trim(), tracking: tracking.trim() });
    setSaving(false);
    if (!res.ok) return toast(res.error ?? 'Could not update order', 'error');
    setMailed(!!res.emailed); setNote(''); toast('Order updated'); reload();
  }

  if (loading && !o) return <TableSkeleton rows={8} cols={2} />;
  if (error) return <AdminError message={error} onRetry={reload} />;
  if (!o) return <AdminEmpty title="Order not found" action={<Link href="/admin/orders" className="a-btn">Back to orders</Link>} />;
  const events = [...(o.order_events ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div><Link href="/admin/orders" className="mb-1 inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink"><ArrowLeft size={14} />Orders</Link>
          <h1 className="font-serif text-3xl">Order {o.order_number}</h1><p className="text-sm text-ink-500">Placed {formatDate(o.created_at, true)}</p></div>
        <div className="flex items-center gap-2"><Badge tone={statusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge><button className="a-btn" onClick={() => window.print()}><Printer size={15} />Print packing slip</button></div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <section className="a-card overflow-hidden" id="packing-slip">
            <div className="hidden p-5 pb-0 print:block"><h1 className="font-serif text-2xl">Packing slip — {o.order_number}</h1><p className="text-sm">{formatDate(o.created_at, true)}</p></div>
            <h2 className="p-5 pb-2 font-serif text-xl print:hidden">Items</h2>
            <ul className="divide-y divide-ink/5">
              {(o.order_items ?? []).map((i) => (
                <li key={i.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                  <ImgThumb src={i.image_url} className="h-14 w-14 shrink-0 rounded print:h-10 print:w-10" />
                  <div className="min-w-0 flex-1"><p className="truncate font-medium">{i.name}</p><p className="text-xs text-ink-400">{i.sku}</p></div>
                  <span className="text-ink-500">{formatPrice(i.price)} × {i.quantity}</span><span className="w-24 text-right font-medium">{formatPrice(i.price * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1 border-t border-ink/10 bg-ivory-100/50 px-5 py-4 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between text-success"><dt>Discount{o.coupon_code ? ` (${o.coupon_code})` : ''}</dt><dd>−{formatPrice(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt>Shipping</dt><dd>{o.shipping_fee ? formatPrice(o.shipping_fee) : 'Free'}</dd></div>
              <div className="flex justify-between border-t border-ink/10 pt-2 text-base font-medium"><dt>Total</dt><dd>{formatPrice(o.total)}</dd></div>
            </dl>
          </section>

          <section className="grid gap-5 sm:grid-cols-2">
            <div className="a-card p-5 text-sm"><h2 className="mb-2 font-serif text-xl">Customer</h2>
              <p className="font-medium">{o.customer_name}</p><p className="text-ink-500">{o.email}</p><p className="text-ink-500">{o.phone}</p></div>
            <div className="a-card p-5 text-sm"><h2 className="mb-2 font-serif text-xl">Ship to</h2>
              <address className="not-italic text-ink-700">{o.customer_name}<br />{o.address_line1}{o.address_line2 && <><br />{o.address_line2}</>}<br />{o.city}, {o.state} {o.pincode}</address></div>
            <div className="a-card p-5 text-sm sm:col-span-2 print:hidden"><h2 className="mb-2 font-serif text-xl">Payment</h2>
              <p>Method: <strong className="uppercase">{o.payment_method}</strong> · Status: <Badge tone={statusTone(o.payment_status)}>{o.payment_status}</Badge></p>
              {o.payment_provider && <p className="mt-1 text-ink-500">Provider: {o.payment_provider}{o.payment_reference ? ` · Ref ${o.payment_reference}` : ''}</p>}
              {o.notes && <p className="mt-2 text-ink-500">Customer note: {o.notes}</p>}</div>
          </section>
        </div>

        <aside className="space-y-5 print:hidden">
          <section className="a-card space-y-3 p-5">
            <h2 className="font-serif text-xl">Update status</h2>
            <Field label="Status"><select className="a-input" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)}>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}</select></Field>
            <Field label="Tracking number"><input className="a-input" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="Courier + AWB" /></Field>
            <Field label="Note to customer (optional)"><textarea className="a-input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            <button className="a-btn-primary w-full" onClick={update} disabled={saving}>{saving && <Spinner />}Update order</button>
            {mailed !== null && <p className="text-xs text-ink-500">{mailed ? 'Customer was emailed about this update.' : 'Saved. No email sent (email isn’t configured, or this status has no email) — the customer still sees it on their order page.'}</p>}
          </section>
          <section className="a-card p-5">
            <h2 className="mb-3 font-serif text-xl">Timeline</h2>
            <ol className="relative space-y-4 border-l border-gold/40 pl-4">
              {events.map((e, i) => (
                <li key={e.id ?? i}><span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-gold-600" />
                  <p className="text-sm font-medium capitalize">{ORDER_STATUS_LABEL[e.status] ?? e.status}</p>{e.note && <p className="text-sm text-ink-500">{e.note}</p>}<p className="text-xs text-ink-400">{formatDate(e.created_at, true)}</p></li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
      <style>{`@media print{ body{background:#fff} aside, header{display:none!important} main{padding:0!important;max-width:none!important} .a-card{box-shadow:none;border-color:#ddd} }`}</style>
    </div>
  );
}
