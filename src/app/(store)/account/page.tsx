import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient, getUser } from '@/lib/supabase/server';
import { formatDate, formatPrice, ORDER_STATUS_LABEL } from '@/lib/utils';

export const metadata: Metadata = { title: 'My account', robots: { index: false } };

export default async function AccountPage() {
  const user = await getUser();
  if (!user) redirect('/login?next=/account');
  const supabase = await createClient();
  const [{ data: profile }, { data: orders }] = await Promise.all([
    supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
    supabase.from('orders').select('id, order_number, total, status, created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(3),
  ]);
  const name = profile?.full_name || (user.user_metadata?.full_name as string) || user.email;
  return (
    <div>
      <p className="font-serif text-2xl text-ink">Welcome back, {name}</p>
      <p className="mt-1 text-sm text-ink-500">{user.email}</p>
      <h2 className="mb-4 mt-10 text-[12px] font-medium uppercase tracking-luxe text-gold-700">Recent orders</h2>
      {orders?.length ? (
        <ul className="divide-y divide-gold/20 border border-gold/30 bg-white">
          {orders.map((o) => <li key={o.id}><Link href={`/account/orders/${o.id}`} className="flex min-h-[64px] items-center justify-between gap-4 px-5 py-3 hover:bg-ivory-100"><span><b className="font-medium text-ink">{o.order_number}</b><span className="block text-xs text-ink-400">{formatDate(o.created_at)}</span></span><span className="text-right text-sm"><span className="block">{formatPrice(o.total)}</span><span className="text-xs text-gold-700">{ORDER_STATUS_LABEL[o.status]}</span></span></Link></li>)}
        </ul>
      ) : <p className="text-sm text-ink-500">You haven’t placed any orders yet. <Link href="/shop" className="underline">Start shopping</Link></p>}
      <div className="mt-10 grid gap-3 sm:grid-cols-3">
        {[['/account/orders', 'All orders'], ['/account/addresses', 'Saved addresses'], ['/account/profile', 'Profile settings']].map(([h, l]) => <Link key={h} href={h} className="flex min-h-[56px] items-center justify-center border border-gold/40 text-[12px] uppercase tracking-[0.18em] hover:bg-ink hover:text-ivory">{l}</Link>)}
      </div>
    </div>
  );
}
