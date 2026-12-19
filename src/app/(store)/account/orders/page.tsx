import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { EmptyState } from '@/components/ui/States';
import { createClient, getUser } from '@/lib/supabase/server';
import { formatDate, formatPrice, ORDER_STATUS_LABEL } from '@/lib/utils';

export const metadata: Metadata = { title: 'My orders', robots: { index: false } };

export default async function OrdersPage() {
  const user = await getUser();
  if (!user) redirect('/login?next=/account/orders');
  const supabase = await createClient();
  const { data: orders, error } = await supabase.from('orders').select('id, order_number, email, total, status, payment_status, created_at, order_items(name, quantity)').eq('user_id', user.id).order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  if (!orders?.length) return <EmptyState title="No orders yet" text="Your orders will appear here." action={{ href: '/shop', label: 'Shop collection' }} />;
  return (
    <div>
      <h2 className="mb-4 text-[12px] font-medium uppercase tracking-luxe text-gold-700">My orders</h2>
      <ul className="space-y-3">
        {orders.map((o) => (
          <li key={o.id}>
            <Link href={`/account/orders/${o.id}`} className="block border border-gold/30 bg-white p-5 transition hover:border-gold-600">
              <div className="flex flex-wrap items-center justify-between gap-2"><b className="font-medium text-ink">{o.order_number}</b><span className="border border-gold/50 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-gold-700">{ORDER_STATUS_LABEL[o.status]}</span></div>
              <p className="mt-2 line-clamp-1 text-sm text-ink-500">{(o.order_items as { name: string; quantity: number }[]).map((i) => `${i.name} × ${i.quantity}`).join(', ')}</p>
              <p className="mt-1 text-xs text-ink-500">Account email: {user.email}</p>
              <p className="mt-2 flex justify-between text-sm"><span className="text-ink-400">{formatDate(o.created_at)}</span><span>{formatPrice(o.total)}</span></p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
