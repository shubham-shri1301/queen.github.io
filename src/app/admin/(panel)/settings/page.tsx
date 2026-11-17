'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { StoreSettings } from '@/lib/types';
import { errMsg } from '@/lib/utils';
import { AdminError, Field, PageHeader, Spinner, TableSkeleton } from '@/components/admin/ui';
import { ImageField } from '@/components/admin/ImageField';
import { ADMINS, RoleGuard } from '@/components/admin/RoleGuard';
import { publishChanges, useLoad } from '@/components/admin/hooks';
import { useToast } from '@/components/admin/AdminToast';

type F = Record<string, string>;
const TEXT = ['store_name', 'tagline', 'phone', 'email', 'whatsapp', 'instagram', 'address', 'gst_number', 'currency', 'announcement', 'about_html', 'delivery_info', 'return_policy', 'privacy_policy', 'terms', 'logo_url', 'favicon_url'] as const;

export default function SettingsPage() { return <RoleGuard allow={ADMINS}><Inner /></RoleGuard>; }

function Inner() {
  const sb = createClient();
  const toast = useToast();
  const { data, loading, error, reload } = useLoad(async () => {
    const { data, error } = await sb.from('store_settings').select('*').eq('id', 1).maybeSingle();
    if (error) throw new Error(error.message);
    return data as StoreSettings | null;
  });
  const [f, setF] = useState<F>({ shipping_fee: '0', free_shipping_above: '0', currency: 'INR', store_name: '' });
  const [errs, setErrs] = useState<F>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!data) return;
    const next: F = { shipping_fee: String(data.shipping_fee), free_shipping_above: String(data.free_shipping_above) };
    TEXT.forEach((k) => { next[k] = (data as unknown as Record<string, string | null>)[k] ?? ''; });
    setF(next);
  }, [data]);
  const set = (k: string, v: string) => setF((c) => ({ ...c, [k]: v }));
  const inp = (k: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => <Field label={label} error={errs[k]}><input className="a-input" value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} {...props} /></Field>;
  const area = (k: string, label: string, rows = 4) => <Field label={label}><textarea className="a-input" rows={rows} value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} /></Field>;

  async function save() {
    const e: F = {};
    if (!f.store_name?.trim()) e.store_name = 'Store name is required';
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = 'Enter a valid email';
    if (isNaN(Number(f.shipping_fee)) || Number(f.shipping_fee) < 0) e.shipping_fee = 'Enter a valid amount';
    if (isNaN(Number(f.free_shipping_above)) || Number(f.free_shipping_above) < 0) e.free_shipping_above = 'Enter a valid amount';
    setErrs(e); if (Object.keys(e).length) return toast('Please fix the highlighted fields', 'error');
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { id: 1, shipping_fee: Number(f.shipping_fee), free_shipping_above: Number(f.free_shipping_above) };
      TEXT.forEach((k) => { payload[k] = f[k]?.trim() ? f[k].trim() : (k === 'store_name' || k === 'currency' ? f[k] : null); });
      const { error } = await sb.from('store_settings').upsert(payload);
      if (error) throw error;
      await publishChanges(); toast('Settings saved'); reload();
    } catch (x) { toast(errMsg(x), 'error'); } finally { setSaving(false); }
  }
  const card = 'a-card space-y-4 p-5';
  return (
    <>
      <PageHeader title="Store settings" subtitle="Contact details, shipping and policies shown across the store." actions={<button className="a-btn-primary" onClick={save} disabled={saving || loading}>{saving && <Spinner />}Save settings</button>} />
      {loading && !data ? <TableSkeleton rows={8} cols={2} /> : error ? <AdminError message={error} onRetry={reload} /> : (
        <form className="grid gap-5 lg:grid-cols-2" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
          <section className={card}><h2 className="font-serif text-xl">Brand</h2>
            {inp('store_name', 'Store name *')}{inp('tagline', 'Tagline')}
            <div className="grid gap-4 sm:grid-cols-2"><ImageField label="Logo" value={f.logo_url} onChange={(u) => set('logo_url', u)} folder="brand" hint="Transparent PNG/SVG works best" /><ImageField label="Favicon" value={f.favicon_url} onChange={(u) => set('favicon_url', u)} folder="brand" aspect="aspect-square" hint="Square, 64×64+" /></div>
            {inp('announcement', 'Announcement bar text')}
          </section>
          <section className={card}><h2 className="font-serif text-xl">Contact</h2>
            {inp('phone', 'Contact number', { type: 'tel' })}{inp('email', 'Email', { type: 'email' })}{inp('whatsapp', 'WhatsApp number', { placeholder: '919876543210 (country code, no +)' })}{inp('instagram', 'Instagram URL')}{area('address', 'Address', 3)}
          </section>
          <section className={card}><h2 className="font-serif text-xl">Business & shipping</h2>
            {inp('gst_number', 'GST information (GSTIN)')}
            <Field label="Currency"><select className="a-input" value={f.currency} onChange={(e) => set('currency', e.target.value)}><option value="INR">INR (₹)</option></select></Field>
            <div className="grid gap-4 sm:grid-cols-2">{inp('shipping_fee', 'Shipping fee (₹)', { inputMode: 'decimal' })}{inp('free_shipping_above', 'Free shipping above (₹)', { inputMode: 'decimal' })}</div>
            <p className="text-xs text-ink-400">Set “Free shipping above” to 0 to always charge the shipping fee.</p>
            {area('delivery_info', 'Delivery information', 4)}
          </section>
          <section className={card}><h2 className="font-serif text-xl">About & policies</h2>
            {area('about_html', 'About us (plain text; blank line = new paragraph)', 6)}{area('return_policy', 'Return policy', 5)}{area('privacy_policy', 'Privacy policy', 5)}{area('terms', 'Terms & conditions', 5)}
          </section>
          <div className="lg:col-span-2"><button className="a-btn-primary" disabled={saving}>{saving && <Spinner />}Save settings</button></div>
        </form>
      )}
    </>
  );
}
