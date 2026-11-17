'use client';
import { Check, Home, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Review } from '@/lib/types';
import { errMsg, formatDate } from '@/lib/utils';
import { AdminEmpty, AdminError, AdminModal, Badge, ConfirmDialog, Field, ImgThumb, PageHeader, Spinner, Switch, TableSkeleton } from '@/components/admin/ui';
import { StarPicker, Stars } from '@/components/ui/Stars';
import { ImageField } from '@/components/admin/ImageField';
import { CONTENT, RoleGuard } from '@/components/admin/RoleGuard';
import { publishChanges, useLoad } from '@/components/admin/hooks';
import { useToast } from '@/components/admin/AdminToast';

type F = { id?: string; customer_name: string; avatar_url: string; rating: number; body: string; product_label: string; product_id: string; status: Review['status']; show_on_home: boolean };
const blank: F = { customer_name: '', avatar_url: '', rating: 5, body: '', product_label: '', product_id: '', status: 'approved', show_on_home: true };

export default function ReviewsPage() { return <RoleGuard allow={CONTENT}><Inner /></RoleGuard>; }

function Inner() {
  const sb = createClient();
  const toast = useToast();
  const [filter, setFilter] = useState('');
  const { data, loading, error, reload } = useLoad(async () => {
    let q = sb.from('reviews').select('*').order('created_at', { ascending: false });
    if (filter) q = q.eq('status', filter);
    const { data, error } = await q; if (error) throw new Error(error.message);
    return data as Review[];
  }, [filter]);
  const [prods, setProds] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => { sb.from('products').select('id,name').order('name').limit(1000).then(({ data }) => setProds((data ?? []) as { id: string; name: string }[])); }, [sb]);
  const [f, setF] = useState<F | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState<Review | null>(null);
  const set = <K extends keyof F>(k: K, v: F[K]) => setF((c) => (c ? { ...c, [k]: v } : c));

  async function patch(r: Review, p: Partial<Review>, msg: string) {
    const { error } = await sb.from('reviews').update(p).eq('id', r.id);
    if (error) return toast(error.message, 'error');
    await publishChanges(); toast(msg); reload();
  }
  async function save() {
    if (!f) return;
    const e: Record<string, string> = {};
    if (!f.customer_name.trim()) e.customer_name = 'Required'; if (!f.body.trim()) e.body = 'Required';
    setErrs(e); if (Object.keys(e).length) return;
    setSaving(true);
    const label = f.product_label.trim() || prods.find((p) => p.id === f.product_id)?.name || null;
    const payload = { customer_name: f.customer_name.trim(), avatar_url: f.avatar_url || null, rating: f.rating, body: f.body.trim(), product_label: label, product_id: f.product_id || null, status: f.status, show_on_home: f.show_on_home };
    try {
      const res = f.id ? await sb.from('reviews').update(payload).eq('id', f.id) : await sb.from('reviews').insert(payload);
      if (res.error) throw res.error;
      await publishChanges(); toast('Review saved'); setF(null); reload();
    } catch (x) { toast(errMsg(x), 'error'); } finally { setSaving(false); }
  }
  async function remove() { if (!del) return; const { error } = await sb.from('reviews').delete().eq('id', del.id); if (error) return toast(error.message, 'error'); await publishChanges(); toast('Review deleted'); setDel(null); reload(); }
  const tone = (s: string) => (s === 'approved' ? 'green' : s === 'rejected' ? 'red' : 'amber') as 'green' | 'red' | 'amber';

  return (
    <>
      <PageHeader title="Reviews" subtitle="Approve customer reviews and choose which appear as homepage testimonials." actions={<button className="a-btn-primary" onClick={() => { setErrs({}); setF(blank); }}><Plus size={15} />Add review</button>} />
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
        {[['', 'All'], ['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected']].map(([v, l]) => (
          <button key={v} role="tab" aria-selected={filter === v} onClick={() => setFilter(v)} className={`rounded-full border px-4 py-1.5 text-sm ${filter === v ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white'}`}>{l}</button>
        ))}
      </div>
      {loading && !data ? <TableSkeleton rows={5} cols={3} /> : error ? <AdminError message={error} onRetry={reload} /> : !data?.length ? <AdminEmpty title="No reviews" text="Customer reviews will show up here for approval." /> : (
        <ul className="space-y-3">
          {data.map((r) => (
            <li key={r.id} className="a-card flex flex-wrap items-start gap-4 p-4">
              <ImgThumb src={r.avatar_url} className="h-12 w-12 shrink-0 rounded-full" />
              <div className="min-w-[220px] flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{r.customer_name}</span><Stars value={r.rating} /><Badge tone={tone(r.status)}>{r.status}</Badge>{r.show_on_home && <Badge tone="gold">On homepage</Badge>}</div>
                <p className="mt-1 text-sm text-ink-700">{r.body}</p>
                <p className="mt-1 text-xs text-ink-400">{r.product_label ? `${r.product_label} · ` : ''}{formatDate(r.created_at)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {r.status !== 'approved' && <button className="a-btn" onClick={() => patch(r, { status: 'approved' }, 'Review approved')}><Check size={14} />Approve</button>}
                {r.status !== 'rejected' && <button className="a-btn" onClick={() => patch(r, { status: 'rejected', show_on_home: false }, 'Review rejected')}><X size={14} />Reject</button>}
                <button className={`a-btn ${r.show_on_home ? '!border-gold-600 !bg-gold/15' : ''}`} disabled={r.status !== 'approved'} aria-pressed={r.show_on_home} title={r.status !== 'approved' ? 'Approve first' : ''} onClick={() => patch(r, { show_on_home: !r.show_on_home }, r.show_on_home ? 'Removed from homepage' : 'Shown on homepage')}><Home size={14} />Homepage</button>
                <button className="a-btn !px-2" aria-label="Edit review" onClick={() => { setErrs({}); setF({ id: r.id, customer_name: r.customer_name, avatar_url: r.avatar_url ?? '', rating: r.rating, body: r.body, product_label: r.product_label ?? '', product_id: r.product_id ?? '', status: r.status, show_on_home: r.show_on_home }); }}><Pencil size={14} /></button>
                <button className="a-btn-danger !px-2" aria-label="Delete review" onClick={() => setDel(r)}><Trash2 size={14} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <AdminModal open={!!f} onClose={() => !saving && setF(null)} title={f?.id ? 'Edit review' : 'Add review'}>
        {f && (
          <form className="space-y-4 p-5" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
            <Field label="Customer name *" error={errs.customer_name}><input className="a-input" value={f.customer_name} onChange={(e) => set('customer_name', e.target.value)} /></Field>
            <ImageField label="Profile image" value={f.avatar_url} onChange={(u) => set('avatar_url', u)} folder="avatars" aspect="aspect-square" />
            <div><span className="a-label">Rating</span><StarPicker value={f.rating} onChange={(n) => set('rating', n)} /></div>
            <Field label="Review *" error={errs.body}><textarea className="a-input" rows={4} value={f.body} onChange={(e) => set('body', e.target.value)} /></Field>
            <Field label="Product (optional)"><select className="a-input" value={f.product_id} onChange={(e) => set('product_id', e.target.value)}><option value="">— Not linked —</option>{prods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
            <Field label="Product label shown on card" hint="Defaults to the linked product’s name"><input className="a-input" value={f.product_label} onChange={(e) => set('product_label', e.target.value)} /></Field>
            <Field label="Status"><select className="a-input" value={f.status} onChange={(e) => set('status', e.target.value as Review['status'])}><option value="approved">Approved</option><option value="pending">Pending</option><option value="rejected">Rejected</option></select></Field>
            <div className="flex items-center justify-between rounded-md border border-ink/10 px-3 py-2 text-sm"><span>Show on homepage testimonials</span><Switch checked={f.show_on_home} onChange={(v) => set('show_on_home', v)} label="Show on homepage" /></div>
            <div className="flex justify-end gap-2"><button type="button" className="a-btn" onClick={() => setF(null)} disabled={saving}>Cancel</button><button className="a-btn-primary" disabled={saving}>{saving && <Spinner />}Save review</button></div>
          </form>
        )}
      </AdminModal>
      <ConfirmDialog open={!!del} title="Delete review?" text={`Review by ${del?.customer_name ?? ''} will be removed permanently.`} onConfirm={remove} onClose={() => setDel(null)} />
    </>
  );
}
