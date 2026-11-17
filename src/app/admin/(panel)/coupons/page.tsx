'use client';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Category, Coupon } from '@/lib/types';
import { errMsg, formatDate, formatPrice } from '@/lib/utils';
import { AdminEmpty, AdminError, AdminModal, Badge, ConfirmDialog, Field, PageHeader, Spinner, Switch, TableSkeleton } from '@/components/admin/ui';
import { ADMINS, RoleGuard } from '@/components/admin/RoleGuard';
import { publishChanges, useLoad } from '@/components/admin/hooks';
import { useToast } from '@/components/admin/AdminToast';

type F = { id?: string; code: string; description: string; discount_type: 'percent' | 'flat'; discount_value: string; max_discount: string; min_order_value: string; starts_at: string; ends_at: string; usage_limit: string; category_ids: string[]; product_ids: string[]; is_active: boolean; used_count?: number };
const blank: F = { code: '', description: '', discount_type: 'percent', discount_value: '', max_discount: '', min_order_value: '0', starts_at: '', ends_at: '', usage_limit: '', category_ids: [], product_ids: [], is_active: true };
// datetime-local <-> ISO
const toLocal = (iso: string | null) => { if (!iso) return ''; const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
const toIso = (l: string) => (l ? new Date(l).toISOString() : null);

export default function CouponsPage() { return <RoleGuard allow={ADMINS}><Inner /></RoleGuard>; }

function Inner() {
  const sb = createClient();
  const toast = useToast();
  const { data, loading, error, reload } = useLoad(async () => {
    const { data, error } = await sb.from('coupons').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data as Coupon[];
  });
  const [cats, setCats] = useState<Category[]>([]);
  const [prods, setProds] = useState<{ id: string; name: string; sku: string }[]>([]);
  const [pq, setPq] = useState('');
  const [f, setF] = useState<F | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState<Coupon | null>(null);
  useEffect(() => {
    sb.from('categories').select('*').order('sort_order').then(({ data }) => setCats((data ?? []) as Category[]));
    sb.from('products').select('id,name,sku').order('name').limit(1000).then(({ data }) => setProds((data ?? []) as { id: string; name: string; sku: string }[]));
  }, [sb]);

  const openEdit = (c: Coupon) => { setErrs({}); setF({ id: c.id, code: c.code, description: c.description ?? '', discount_type: c.discount_type, discount_value: String(c.discount_value), max_discount: c.max_discount == null ? '' : String(c.max_discount), min_order_value: String(c.min_order_value), starts_at: toLocal(c.starts_at), ends_at: toLocal(c.ends_at), usage_limit: c.usage_limit == null ? '' : String(c.usage_limit), category_ids: c.category_ids ?? [], product_ids: c.product_ids ?? [], is_active: c.is_active, used_count: c.used_count }); };
  const set = <K extends keyof F>(k: K, v: F[K]) => setF((c) => (c ? { ...c, [k]: v } : c));
  const arr = (k: 'category_ids' | 'product_ids', id: string) => f && set(k, f[k].includes(id) ? f[k].filter((x) => x !== id) : [...f[k], id]);

  async function save() {
    if (!f) return;
    const e: Record<string, string> = {};
    const val = Number(f.discount_value);
    if (!/^[A-Z0-9_-]{3,30}$/.test(f.code)) e.code = '3–30 letters, numbers, - or _';
    if (!f.discount_value || isNaN(val) || val <= 0) e.discount_value = 'Enter a value above 0';
    else if (f.discount_type === 'percent' && val > 100) e.discount_value = 'Percent cannot exceed 100';
    if (f.max_discount && (isNaN(Number(f.max_discount)) || Number(f.max_discount) <= 0)) e.max_discount = 'Enter a valid amount';
    if (isNaN(Number(f.min_order_value)) || Number(f.min_order_value) < 0) e.min_order_value = 'Enter a valid amount';
    if (f.usage_limit && !/^\d+$/.test(f.usage_limit)) e.usage_limit = 'Whole number';
    if (f.starts_at && f.ends_at && new Date(f.ends_at) <= new Date(f.starts_at)) e.ends_at = 'End must be after start';
    setErrs(e); if (Object.keys(e).length) return;
    setSaving(true);
    const payload = { code: f.code, description: f.description.trim() || null, discount_type: f.discount_type, discount_value: val, max_discount: f.discount_type === 'percent' && f.max_discount ? Number(f.max_discount) : null,
      min_order_value: Number(f.min_order_value || 0), starts_at: toIso(f.starts_at), ends_at: toIso(f.ends_at), usage_limit: f.usage_limit ? Number(f.usage_limit) : null, category_ids: f.category_ids, product_ids: f.product_ids, is_active: f.is_active };
    try {
      const res = f.id ? await sb.from('coupons').update(payload).eq('id', f.id) : await sb.from('coupons').insert(payload);
      if (res.error) throw res.error;
      await publishChanges(); toast('Coupon saved'); setF(null); reload();
    } catch (x) { const m = errMsg(x); if (/duplicate|unique/i.test(m)) setErrs({ code: 'This code already exists' }); else toast(m, 'error'); } finally { setSaving(false); }
  }
  async function toggle(c: Coupon, v: boolean) { const { error } = await sb.from('coupons').update({ is_active: v }).eq('id', c.id); if (error) return toast(error.message, 'error'); toast(v ? 'Coupon enabled' : 'Coupon disabled'); reload(); }
  async function remove() { if (!del) return; const { error } = await sb.from('coupons').delete().eq('id', del.id); if (error) return toast(error.message, 'error'); toast('Coupon deleted'); setDel(null); reload(); }

  const status = (c: Coupon) => { const n = Date.now(); if (!c.is_active) return <Badge>Disabled</Badge>; if (c.ends_at && new Date(c.ends_at).getTime() < n) return <Badge tone="red">Expired</Badge>; if (c.starts_at && new Date(c.starts_at).getTime() > n) return <Badge tone="amber">Scheduled</Badge>; if (c.usage_limit != null && c.used_count >= c.usage_limit) return <Badge tone="red">Used up</Badge>; return <Badge tone="green">Live</Badge>; };

  return (
    <>
      <PageHeader title="Coupons & offers" subtitle="Discount codes customers can apply at checkout." actions={<button className="a-btn-primary" onClick={() => { setErrs({}); setF(blank); }}><Plus size={15} />New coupon</button>} />
      {loading && !data ? <TableSkeleton cols={6} /> : error ? <AdminError message={error} onRetry={reload} /> : !data?.length ? <AdminEmpty title="No coupons yet" text="Create a code like WELCOME10 to boost first orders." /> : (
        <div className="a-card overflow-x-auto">
          <table className="w-full min-w-[780px]">
            <thead><tr className="border-b border-ink/10 bg-ivory-100/60"><th className="a-th">Code</th><th className="a-th">Discount</th><th className="a-th">Min order</th><th className="a-th">Validity</th><th className="a-th">Used</th><th className="a-th">Status</th><th className="a-th">On</th><th className="a-th" /></tr></thead>
            <tbody className="divide-y divide-ink/5">
              {data.map((c) => (
                <tr key={c.id}>
                  <td className="a-td"><span className="font-mono font-medium">{c.code}</span>{c.description && <p className="text-xs text-ink-400">{c.description}</p>}</td>
                  <td className="a-td">{c.discount_type === 'percent' ? `${c.discount_value}%${c.max_discount ? ` (max ${formatPrice(c.max_discount)})` : ''}` : formatPrice(c.discount_value)}{(c.category_ids?.length || c.product_ids?.length) ? <p className="text-xs text-ink-400">Restricted</p> : null}</td>
                  <td className="a-td">{formatPrice(c.min_order_value)}</td>
                  <td className="a-td whitespace-nowrap text-xs text-ink-500">{c.starts_at ? formatDate(c.starts_at) : 'Now'} → {c.ends_at ? formatDate(c.ends_at) : 'No end'}</td>
                  <td className="a-td">{c.used_count}{c.usage_limit != null ? ` / ${c.usage_limit}` : ''}</td><td className="a-td">{status(c)}</td>
                  <td className="a-td"><Switch checked={c.is_active} onChange={(v) => toggle(c, v)} label={`${c.code} enabled`} /></td>
                  <td className="a-td"><div className="flex gap-1"><button className="a-btn !px-2" onClick={() => openEdit(c)} aria-label={`Edit ${c.code}`}><Pencil size={15} /></button><button className="a-btn-danger !px-2" onClick={() => setDel(c)} aria-label={`Delete ${c.code}`}><Trash2 size={15} /></button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AdminModal open={!!f} onClose={() => !saving && setF(null)} title={f?.id ? 'Edit coupon' : 'New coupon'} wide>
        {f && (
          <form className="space-y-4 p-5" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Coupon code *" error={errs.code}><input className="a-input font-mono uppercase" value={f.code} onChange={(e) => set('code', e.target.value.toUpperCase().replace(/\s/g, ''))} /></Field>
              <Field label="Description"><input className="a-input" value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="10% off your first order" /></Field>
              <Field label="Type"><select className="a-input" value={f.discount_type} onChange={(e) => set('discount_type', e.target.value as 'percent' | 'flat')}><option value="percent">Percentage (%)</option><option value="flat">Flat amount (₹)</option></select></Field>
              <Field label={f.discount_type === 'percent' ? 'Discount % *' : 'Discount ₹ *'} error={errs.discount_value}><input className="a-input" inputMode="decimal" value={f.discount_value} onChange={(e) => set('discount_value', e.target.value)} /></Field>
              {f.discount_type === 'percent' && <Field label="Max discount ₹" error={errs.max_discount} hint="Optional cap"><input className="a-input" inputMode="decimal" value={f.max_discount} onChange={(e) => set('max_discount', e.target.value)} /></Field>}
              <Field label="Minimum order value ₹" error={errs.min_order_value}><input className="a-input" inputMode="decimal" value={f.min_order_value} onChange={(e) => set('min_order_value', e.target.value)} /></Field>
              <Field label="Starts"><input type="datetime-local" className="a-input" value={f.starts_at} onChange={(e) => set('starts_at', e.target.value)} /></Field>
              <Field label="Ends" error={errs.ends_at}><input type="datetime-local" className="a-input" value={f.ends_at} onChange={(e) => set('ends_at', e.target.value)} /></Field>
              <Field label="Usage limit" error={errs.usage_limit} hint={f.id ? `Used ${f.used_count ?? 0} times` : 'Blank = unlimited'}><input className="a-input" inputMode="numeric" value={f.usage_limit} onChange={(e) => set('usage_limit', e.target.value)} /></Field>
              <div className="flex items-center justify-between gap-3 self-end rounded-md border border-ink/10 px-3 py-2 text-sm"><span>Active</span><Switch checked={f.is_active} onChange={(v) => set('is_active', v)} label="Active" /></div>
            </div>
            <fieldset className="rounded-md border border-ink/10 p-3"><legend className="px-1 text-xs font-medium text-ink-500">Only for categories (none selected = all)</legend>
              <div className="flex flex-wrap gap-2">{cats.map((c) => <button type="button" key={c.id} aria-pressed={f.category_ids.includes(c.id)} onClick={() => arr('category_ids', c.id)} className={`rounded-full border px-3 py-1 text-xs ${f.category_ids.includes(c.id) ? 'border-gold-600 bg-gold/20 text-gold-700' : 'border-ink/15'}`}>{c.name}</button>)}</div></fieldset>
            <fieldset className="rounded-md border border-ink/10 p-3"><legend className="px-1 text-xs font-medium text-ink-500">Only for products ({f.product_ids.length} selected; none = all)</legend>
              <input className="a-input mb-2" placeholder="Search products…" value={pq} onChange={(e) => setPq(e.target.value)} aria-label="Search products" />
              <ul className="max-h-40 space-y-0.5 overflow-y-auto">
                {prods.filter((p) => f.product_ids.includes(p.id) || !pq.trim() || `${p.name} ${p.sku}`.toLowerCase().includes(pq.toLowerCase())).slice(0, 60).map((p) => (
                  <li key={p.id}><label className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-ivory-100"><input type="checkbox" checked={f.product_ids.includes(p.id)} onChange={() => arr('product_ids', p.id)} />{p.name}<span className="text-xs text-ink-400">{p.sku}</span></label></li>
                ))}
              </ul></fieldset>
            <div className="flex justify-end gap-2"><button type="button" className="a-btn" onClick={() => setF(null)} disabled={saving}>Cancel</button><button className="a-btn-primary" disabled={saving}>{saving && <Spinner />}Save coupon</button></div>
          </form>
        )}
      </AdminModal>
      <ConfirmDialog open={!!del} title="Delete coupon?" text={<>Code <strong>{del?.code}</strong> will stop working immediately.</>} onConfirm={remove} onClose={() => setDel(null)} />
    </>
  );
}
