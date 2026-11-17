'use client';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { ORDER_STATUSES, PAYMENT_STATUSES, type Order } from '@/lib/types';
import { formatDate, formatPrice, ORDER_STATUS_LABEL } from '@/lib/utils';
import { AdminEmpty, AdminError, Badge, PageHeader, Pagination, statusTone, TableSkeleton } from '@/components/admin/ui';
import { ORDERS, RoleGuard } from '@/components/admin/RoleGuard';
import { useLoad } from '@/components/admin/hooks';

const PAGE = 15;
export default function OrdersPage() { return <RoleGuard allow={ORDERS}><Inner /></RoleGuard>; }

function Inner() {
  const sb = createClient();
  const [q, setQ] = useState(''); const [dq, setDq] = useState('');
  const [status, setStatus] = useState(''); const [pay, setPay] = useState('');
  const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setDq(q.trim().replace(/[,()%]/g, ' ')); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);

  const { data, loading, error, reload } = useLoad(async () => {
    let query = sb.from('orders').select('*, order_items(name, quantity)', { count: 'exact' }).order('created_at', { ascending: false });
    if (status) query = query.eq('status', status);
    if (pay) query = query.eq('payment_status', pay);
    if (dq) query = query.or(`order_number.ilike.%${dq}%,customer_name.ilike.%${dq}%,phone.ilike.%${dq}%,email.ilike.%${dq}%`);
    if (from) query = query.gte('created_at', new Date(from + 'T00:00:00').toISOString());
    if (to) query = query.lte('created_at', new Date(to + 'T23:59:59').toISOString());
    const { data, count, error } = await query.range((page - 1) * PAGE, page * PAGE - 1);
    if (error) throw new Error(error.message);
    return { rows: (data ?? []) as Order[], total: count ?? 0 };
  }, [status, pay, dq, from, to, page]);

  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  return (
    <>
      <PageHeader title="Orders" subtitle="Track and fulfil customer orders." />
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_150px_150px_150px_150px]">
        <div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" /><input className="a-input !pl-9" placeholder="Order no, name, phone, email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search orders" /></div>
        <select className="a-input" value={status} onChange={(e) => reset(setStatus)(e.target.value)} aria-label="Order status"><option value="">All statuses</option>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}</select>
        <select className="a-input" value={pay} onChange={(e) => reset(setPay)(e.target.value)} aria-label="Payment status"><option value="">All payments</option>{PAYMENT_STATUSES.map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}</select>
        <input type="date" className="a-input" value={from} onChange={(e) => reset(setFrom)(e.target.value)} aria-label="From date" />
        <input type="date" className="a-input" value={to} onChange={(e) => reset(setTo)(e.target.value)} aria-label="To date" />
      </div>
      {loading && !data ? <TableSkeleton cols={7} /> : error ? <AdminError message={error} onRetry={reload} /> : data && data.rows.length === 0 ? <AdminEmpty title="No orders found" text="Orders will appear here as customers check out." /> : data && (
        <div className={`a-card overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
          <table className="w-full min-w-[860px]">
            <thead><tr className="border-b border-ink/10 bg-ivory-100/60"><th className="a-th">Order</th><th className="a-th">Customer</th><th className="a-th">Products</th><th className="a-th">Qty</th><th className="a-th">Amount</th><th className="a-th">Payment</th><th className="a-th">Status</th><th className="a-th">Date</th></tr></thead>
            <tbody className="divide-y divide-ink/5">
              {data.rows.map((o) => {
                const items = o.order_items ?? []; const qty = items.reduce((n, i) => n + i.quantity, 0);
                return (
                  <tr key={o.id} className="hover:bg-ivory-100/50">
                    <td className="a-td"><Link href={`/admin/orders/${o.id}`} className="font-medium text-gold-700 hover:underline">{o.order_number}</Link></td>
                    <td className="a-td"><p>{o.customer_name}</p><p className="text-xs text-ink-400">{o.phone}</p></td>
                    <td className="a-td max-w-[220px]"><p className="truncate text-ink-500">{items[0]?.name}{items.length > 1 ? ` +${items.length - 1} more` : ''}</p></td>
                    <td className="a-td">{qty}</td><td className="a-td whitespace-nowrap">{formatPrice(o.total)}</td>
                    <td className="a-td"><Badge tone={statusTone(o.payment_status)}>{o.payment_status}</Badge><p className="mt-0.5 text-[10px] uppercase text-ink-400">{o.payment_method}</p></td>
                    <td className="a-td"><Badge tone={statusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge></td>
                    <td className="a-td whitespace-nowrap text-ink-500">{formatDate(o.created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={page} pageSize={PAGE} total={data.total} onPage={setPage} />}
    </>
  );
}
