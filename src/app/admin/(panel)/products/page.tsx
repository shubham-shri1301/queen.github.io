'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Copy, Download, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { AdminEmpty, AdminError, Badge, ConfirmDialog, ImgThumb, PageHeader, Pagination, Switch, TableSkeleton } from '@/components/admin/ui';
import { RoleGuard, CONTENT } from '@/components/admin/RoleGuard';
import { useToast } from '@/components/admin/AdminToast';
import { publishChanges, useLoad } from '@/components/admin/hooks';
import { BulkUpload } from '@/components/admin/BulkUpload';
import { downloadFile, toCSV } from '@/components/admin/csv';
import { errMsg, formatPrice } from '@/lib/utils';
import type { Category, Product } from '@/lib/types';

const PAGE = 15;

export default function ProductsPage() {
  return <RoleGuard allow={CONTENT}><Inner /></RoleGuard>;
}

function Inner() {
  const toast = useToast();
  const router = useRouter();
  const sb = createClient();
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  const [cat, setCat] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [del, setDel] = useState<Product | null>(null);
  const [bulk, setBulk] = useState(false);
  const [cats, setCats] = useState<Category[]>([]);

  useEffect(() => { const t = setTimeout(() => { setDq(q.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  useEffect(() => { sb.from('categories').select('*').order('sort_order').then(({ data }) => setCats((data ?? []) as Category[])); }, [sb]);

  const { data, loading, error, reload } = useLoad(async () => {
    let query = sb.from('products').select('*, product_media(url,media_type,sort_order), categories(name,slug)', { count: 'exact' }).order('created_at', { ascending: false });
    if (dq) query = query.or(`name.ilike.%${dq.replace(/[,()%]/g, ' ')}%,sku.ilike.%${dq.replace(/[,()%]/g, ' ')}%`);
    if (cat) query = query.eq('category_id', cat);
    if (status === 'active') query = query.eq('is_active', true);
    if (status === 'inactive') query = query.eq('is_active', false);
    if (status === 'low') query = query.eq('is_active', true).lte('stock', 5);
    const { data, count, error } = await query.range((page - 1) * PAGE, page * PAGE - 1);
    if (error) throw new Error(error.message);
    return { rows: (data ?? []) as Product[], total: count ?? 0 };
  }, [dq, cat, status, page]);

  async function toggle(p: Product, v: boolean) {
    const { error } = await sb.from('products').update({ is_active: v }).eq('id', p.id);
    if (error) return toast(error.message, 'error');
    await publishChanges(); toast(v ? 'Product is now visible in the store' : 'Product hidden from the store'); reload();
  }

  async function duplicate(p: Product) {
    try {
      const { data: full, error } = await sb.from('products').select('*, product_media(*)').eq('id', p.id).single();
      if (error) throw error;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { id, created_at, updated_at, discount_percent, product_media, categories, collections, sold_count, rating_avg, rating_count, ...rest } = full as Product & Record<string, unknown>;
      let n = 1; let slug = `${p.slug}-copy`; let sku = `${p.sku}-COPY`;
      for (;;) {
        const { data: clash } = await sb.from('products').select('id').or(`slug.eq.${slug},sku.eq.${sku}`).limit(1);
        if (!clash?.length) break;
        n++; slug = `${p.slug}-copy-${n}`; sku = `${p.sku}-COPY${n}`;
      }
      const { data: ins, error: e2 } = await sb.from('products').insert({ ...rest, name: `${p.name} (copy)`, slug, sku, is_active: false }).select('id').single();
      if (e2) throw e2;
      const media = (product_media ?? []) as { url: string; media_type: string; sort_order: number }[];
      if (media.length) await sb.from('product_media').insert(media.map((m) => ({ product_id: ins.id, url: m.url, media_type: m.media_type, sort_order: m.sort_order })));
      await publishChanges(); toast('Product duplicated (inactive)'); router.push(`/admin/products/${ins.id}`);
    } catch (e) { toast(errMsg(e), 'error'); }
  }

  async function remove() {
    if (!del) return;
    const { error } = await sb.from('products').delete().eq('id', del.id);
    if (error) { toast(error.message, 'error'); return; }
    await publishChanges(); toast('Product deleted'); setDel(null); reload();
  }

  async function exportCsv() {
    const { data: all, error } = await sb.from('products').select('*, product_media(url,sort_order), categories(slug), collections(slug)').order('created_at');
    if (error) return toast(error.message, 'error');
    type R = Product & { product_media: { url: string; sort_order: number }[]; categories: { slug: string } | null; collections: { slug: string } | null };
    const head = ['name', 'sku', 'category_slug', 'subcategory', 'collection_slug', 'gender', 'description', 'price', 'original_price', 'stock', 'material', 'weight', 'size', 'colour', 'finish', 'tags', 'image_urls', 'is_featured', 'is_bestseller', 'is_new_arrival', 'is_active'];
    downloadFile('products.csv', toCSV([head, ...((all ?? []) as R[]).map((p) => [p.name, p.sku, p.categories?.slug, p.subcategory, p.collections?.slug, p.gender, p.description, p.price, p.original_price, p.stock, p.material, p.weight, p.size, p.colour, p.finish, p.tags.join('|'), [...p.product_media].sort((a, b) => a.sort_order - b.sort_order).map((m) => m.url).join('|'), p.is_featured, p.is_bestseller, p.is_new_arrival, p.is_active])]));
  }

  return (
    <>
      <PageHeader title="Products" subtitle="Everything in your catalogue. Changes appear on the store immediately."
        actions={<>
          <button className="a-btn" onClick={exportCsv}><Download size={15} />Export</button>
          <button className="a-btn" onClick={() => setBulk(true)}><Upload size={15} />Bulk upload</button>
          <Link href="/admin/products/new" className="a-btn-primary"><Plus size={15} />Add product</Link>
        </>} />
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_200px_160px]">
        <div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input className="a-input !pl-9" placeholder="Search name or SKU" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" /></div>
        <select className="a-input" value={cat} onChange={(e) => { setCat(e.target.value); setPage(1); }} aria-label="Filter by category"><option value="">All categories</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select className="a-input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status"><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="low">Low stock</option></select>
      </div>
      {loading && !data ? <TableSkeleton cols={6} /> : error ? <AdminError message={error} onRetry={reload} /> : data && data.rows.length === 0 ? (
        <AdminEmpty title="No products found" text={dq || cat || status ? 'Try changing your filters.' : 'Add your first product to start selling.'} action={<Link href="/admin/products/new" className="a-btn-primary"><Plus size={15} />Add product</Link>} />
      ) : data && (
        <div className={`a-card overflow-hidden ${loading ? 'opacity-60' : ''}`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <thead><tr className="border-b border-ink/10 bg-ivory-100/60"><th className="a-th">Product</th><th className="a-th">SKU</th><th className="a-th">Category</th><th className="a-th">Price</th><th className="a-th">Stock</th><th className="a-th">Active</th><th className="a-th text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-ink/5">
                {data.rows.map((p) => {
                  const img = [...(p.product_media ?? [])].sort((a, b) => a.sort_order - b.sort_order).find((m) => m.media_type === 'image')?.url;
                  return (
                    <tr key={p.id} className="hover:bg-ivory-100/50">
                      <td className="a-td"><div className="flex items-center gap-3">
                        <ImgThumb src={img} className="h-12 w-12 shrink-0 rounded" />
                        <div className="min-w-0"><Link href={`/admin/products/${p.id}`} className="block max-w-[240px] truncate font-medium hover:text-gold-700">{p.name}</Link>
                          <div className="mt-0.5 flex flex-wrap gap-1">{p.is_featured && <Badge tone="gold">Featured</Badge>}{p.is_bestseller && <Badge tone="blue">Bestseller</Badge>}{p.is_new_arrival && <Badge tone="green">New</Badge>}</div></div></div></td>
                      <td className="a-td text-ink-500">{p.sku}</td>
                      <td className="a-td text-ink-500">{p.categories?.name ?? '—'}</td>
                      <td className="a-td whitespace-nowrap">{formatPrice(p.price)}{p.discount_percent > 0 && <span className="ml-1 text-xs text-gold-700">-{p.discount_percent}%</span>}</td>
                      <td className="a-td">{p.stock === 0 ? <Badge tone="red">Out</Badge> : p.stock <= p.low_stock_threshold ? <Badge tone="amber">{p.stock} · low</Badge> : p.stock}</td>
                      <td className="a-td"><Switch checked={p.is_active} onChange={(v) => toggle(p, v)} label={`${p.name} active`} /></td>
                      <td className="a-td"><div className="flex justify-end gap-1">
                        <Link href={`/admin/products/${p.id}`} className="a-btn !px-2" aria-label={`Edit ${p.name}`} title="Edit"><Pencil size={15} /></Link>
                        <button className="a-btn !px-2" onClick={() => duplicate(p)} aria-label={`Duplicate ${p.name}`} title="Duplicate"><Copy size={15} /></button>
                        <button className="a-btn-danger !px-2" onClick={() => setDel(p)} aria-label={`Delete ${p.name}`} title="Delete"><Trash2 size={15} /></button>
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {data && <Pagination page={page} pageSize={PAGE} total={data.total} onPage={setPage} />}
      <ConfirmDialog open={!!del} title="Delete product?" text={<>“{del?.name}” will be removed from the store permanently. Existing orders keep their records.</>} onConfirm={remove} onClose={() => setDel(null)} />
      <BulkUpload open={bulk} onClose={() => setBulk(false)} onDone={reload} />
    </>
  );
}
