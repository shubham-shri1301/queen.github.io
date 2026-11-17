'use client';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { AdminError, Badge, CardsSkeleton, PageHeader, StatCard, statusTone } from '@/components/admin/ui';
import { OrdersBars, RevenueChart, StatusDonut } from '@/components/admin/charts';
import { useLoad } from '@/components/admin/hooks';
import { formatDate, formatPrice, ORDER_STATUS_LABEL } from '@/lib/utils';

type Dash = {
  total_sales: number; revenue_30d: number; orders: number; pending_orders: number; customers: number; products: number; active_products: number;
  low_stock: { id: string; name: string; sku: string; stock: number }[];
  best_selling: { id: string; name: string; sold: number; price: number; slug: string }[];
  recent_orders: { id: string; order_number: string; customer_name: string; total: number; status: string; payment_status: string; created_at: string }[];
  daily: { day: string; revenue: number; orders: number }[];
  by_status: Record<string, number>;
};

export default function Dashboard() {
  const { data, loading, error, reload } = useLoad<Dash>(async () => {
    const { data, error } = await createClient().rpc('admin_dashboard');
    if (error) throw new Error(error.message);
    return data as Dash;
  });

  return (
    <>
      <PageHeader title="Dashboard" subtitle="A quick look at how the store is doing." />
      {loading && <CardsSkeleton n={8} />}
      {error && <AdminError message={error} onRetry={reload} />}
      {data && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Total sales" value={formatPrice(data.total_sales)} hint="Excludes cancelled & refunded" />
            <StatCard label="Revenue · 30 days" value={formatPrice(data.revenue_30d)} />
            <StatCard label="Orders" value={data.orders} href="/admin/orders" />
            <StatCard label="Pending orders" value={data.pending_orders} href="/admin/orders" hint="Need confirmation" tone={data.pending_orders > 0 ? 'warn' : undefined} />
            <StatCard label="Customers" value={data.customers} href="/admin/customers" />
            <StatCard label="Products" value={data.products} hint={`${data.active_products} active`} href="/admin/products" />
            <StatCard label="Low stock" value={data.low_stock.length} href="/admin/products" tone={data.low_stock.length ? 'warn' : undefined} />
            <StatCard label="Avg. order value" value={formatPrice(data.orders ? data.total_sales / Math.max(1, data.orders - (data.by_status.cancelled ?? 0) - (data.by_status.refunded ?? 0)) : 0)} />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <section className="a-card p-4 lg:col-span-2" aria-label="Revenue chart">
              <RevenueChart data={data.daily} />
              <div className="mt-4 border-t border-ink/5 pt-3"><p className="mb-1 text-xs text-ink-500">Orders per day</p><OrdersBars data={data.daily} /></div>
            </section>
            <section className="a-card p-4" aria-label="Orders by status">
              <h2 className="mb-4 font-serif text-xl">Orders by status</h2>
              <StatusDonut data={data.by_status} />
            </section>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="a-card p-4">
              <h2 className="mb-3 font-serif text-xl">Best-selling products</h2>
              {data.best_selling.length === 0 ? <p className="py-6 text-center text-sm text-ink-400">No sales yet</p> : (
                <ol className="divide-y divide-ink/5">
                  {data.best_selling.map((p, i) => (
                    <li key={p.id} className="flex items-center gap-3 py-2.5 text-sm">
                      <span className="w-5 text-ink-300">{i + 1}</span>
                      <Link href={`/admin/products/${p.id}`} className="flex-1 truncate hover:text-gold-700">{p.name}</Link>
                      <span className="text-ink-500">{p.sold} sold</span><span className="w-20 text-right">{formatPrice(p.price)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
            <section className="a-card p-4">
              <h2 className="mb-3 font-serif text-xl">Low stock</h2>
              {data.low_stock.length === 0 ? <p className="py-6 text-center text-sm text-ink-400">All products are well stocked 🎉</p> : (
                <ul className="max-h-64 divide-y divide-ink/5 overflow-y-auto">
                  {data.low_stock.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 py-2.5 text-sm">
                      <Link href={`/admin/products/${p.id}`} className="flex-1 truncate hover:text-gold-700">{p.name}<span className="ml-2 text-xs text-ink-400">{p.sku}</span></Link>
                      <Badge tone={p.stock === 0 ? 'red' : 'amber'}>{p.stock === 0 ? 'Out of stock' : `${p.stock} left`}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="a-card overflow-hidden">
            <div className="flex items-center justify-between p-4 pb-2"><h2 className="font-serif text-xl">Recent orders</h2><Link href="/admin/orders" className="text-sm text-gold-700 underline">View all</Link></div>
            {data.recent_orders.length === 0 ? <p className="py-8 text-center text-sm text-ink-400">No orders yet</p> : (
              <div className="overflow-x-auto"><table className="w-full min-w-[600px]">
                <thead><tr className="border-b border-ink/10"><th className="a-th">Order</th><th className="a-th">Customer</th><th className="a-th">Total</th><th className="a-th">Payment</th><th className="a-th">Status</th><th className="a-th">Date</th></tr></thead>
                <tbody className="divide-y divide-ink/5">
                  {data.recent_orders.map((o) => (
                    <tr key={o.id} className="hover:bg-ivory-100/60">
                      <td className="a-td"><Link className="font-medium text-gold-700 hover:underline" href={`/admin/orders/${o.id}`}>{o.order_number}</Link></td>
                      <td className="a-td">{o.customer_name}</td><td className="a-td">{formatPrice(o.total)}</td>
                      <td className="a-td"><Badge tone={statusTone(o.payment_status)}>{o.payment_status}</Badge></td>
                      <td className="a-td"><Badge tone={statusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge></td>
                      <td className="a-td whitespace-nowrap text-ink-500">{formatDate(o.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
