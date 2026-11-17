'use client';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Order } from '@/lib/types';
import { formatDate, formatPrice, ORDER_STATUS_LABEL } from '@/lib/utils';
import { AdminEmpty, AdminError, AdminModal, Badge, PageHeader, Pagination, statusTone, Switch, TableSkeleton } from '@/components/admin/ui';
import { ORDERS, ADMINS, RoleGuard } from '@/components/admin/RoleGuard';
import { useAdminRole } from '@/components/admin/AdminShell';
import { useLoad } from '@/components/admin/hooks';
import { useToast } from '@/components/admin/AdminToast';

type Cust = { id: string; full_name: string | null; email: string | null; phone: string | null; status: 'active' | 'blocked'; created_at: string; orders: number; total_spent: number; last_order: string | null };
const PAGE = 20;

export default function CustomersPage() { return <RoleGuard allow={ORDERS}><Inner /></RoleGuard>; }

function Inner() {
  const sb = createClient();
  const toast = useToast();
  const role = useAdminRole();
  const canBlock = ADMINS.includes(role);
  const { data, setData, loading, error, reload } = useLoad(async () => {
    const { data, error } = await sb.rpc('admin_customers');
    if (error) throw new Error(error.message);
    return (data ?? []) as Cust[];
  });
  const [q, setQ] = useState(''); const [page, setPage] = useState(1);
  const [view, setView] = useState<Cust | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);

  const all = data ?? [];
  const list = all.filter((c) => !q.trim() || `${c.full_name} ${c.email} ${c.phone}`.toLowerCase().includes(q.toLowerCase()));
  const rows = list.slice((page - 1) * PAGE, page * PAGE);

  async function toggle(c: Cust, active: boolean) {
    const status = active ? 'active' : 'blocked';
    const { error } = await sb.from('profiles').update({ status }).eq('id', c.id);
    if (error) return toast(error.message, 'error');
    setData(all.map((x) => (x.id === c.id ? { ...x, status } : x))); toast(active ? 'Customer unblocked' : 'Customer blocked from ordering');
  }
  async function open(c: Cust) {
    setView(c); setOrders(null);
    const { data, error } = await sb.from('orders').select('*').eq('user_id', c.id).order('created_at', { ascending: false });
    if (error) toast(error.message, 'error'); setOrders((data ?? []) as Order[]);
  }

  return (
    <>
      <PageHeader title="Customers" subtitle={`${all.length} registered customer${all.length === 1 ? '' : 's'}`} />
      <div className="relative mb-4 max-w-md"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" /><input className="a-input !pl-9" placeholder="Search name, email, phone" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search customers" /></div>
      {loading && !data ? <TableSkeleton cols={7} /> : error ? <AdminError message={error} onRetry={reload} /> : rows.length === 0 ? <AdminEmpty title="No customers found" text="Customers appear here when they create an account." /> : (
        <div className="a-card overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead><tr className="border-b border-ink/10 bg-ivory-100/60"><th className="a-th">Customer</th><th className="a-th">Phone</th><th className="a-th">Orders</th><th className="a-th">Total spent</th><th className="a-th">Last order</th><th className="a-th">Joined</th><th className="a-th">Active</th></tr></thead>
            <tbody className="divide-y divide-ink/5">
              {rows.map((c) => (
                <tr key={c.id} className="hover:bg-ivory-100/50">
                  <td className="a-td"><button className="text-left hover:text-gold-700" onClick={() => open(c)}><span className="block font-medium">{c.full_name || '—'}</span><span className="text-xs text-ink-400">{c.email}</span></button></td>
                  <td className="a-td text-ink-500">{c.phone || '—'}</td><td className="a-td">{c.orders}</td><td className="a-td">{formatPrice(c.total_spent)}</td>
                  <td className="a-td whitespace-nowrap text-ink-500">{formatDate(c.last_order)}</td><td className="a-td whitespace-nowrap text-ink-500">{formatDate(c.created_at)}</td>
                  <td className="a-td">{canBlock ? <Switch checked={c.status === 'active'} onChange={(v) => toggle(c, v)} label={`${c.full_name ?? c.email} account active`} /> : <Badge tone={c.status === 'active' ? 'green' : 'red'}>{c.status}</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pageSize={PAGE} total={list.length} onPage={setPage} />

      <AdminModal open={!!view} onClose={() => setView(null)} title={view?.full_name || view?.email || 'Customer'} wide>
        {view && (
          <div className="p-5">
            <p className="text-sm text-ink-500">{view.email} · {view.phone || 'no phone'} · <Badge tone={view.status === 'active' ? 'green' : 'red'}>{view.status}</Badge></p>
            <h3 className="mb-2 mt-4 font-serif text-lg">Orders</h3>
            {orders === null ? <div className="skeleton h-24 rounded" /> : orders.length === 0 ? <p className="py-6 text-center text-sm text-ink-400">No orders yet</p> : (
              <ul className="divide-y divide-ink/5">
                {orders.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                    <Link href={`/admin/orders/${o.id}`} className="font-medium text-gold-700 hover:underline">{o.order_number}</Link>
                    <span className="text-ink-500">{formatDate(o.created_at)}</span><span className="flex-1" />
                    <Badge tone={statusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge><span className="w-20 text-right">{formatPrice(o.total)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </AdminModal>
    </>
  );
}
