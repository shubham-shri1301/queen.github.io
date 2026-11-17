'use client';
import { Info, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { PaymentSettings } from '@/lib/types';
import { errMsg } from '@/lib/utils';
import { AdminError, Badge, Field, PageHeader, Spinner, Switch, TableSkeleton } from '@/components/admin/ui';
import { RoleGuard, SUPER } from '@/components/admin/RoleGuard';
import { publishChanges, useLoad } from '@/components/admin/hooks';
import { useToast } from '@/components/admin/AdminToast';

// Kept in sync with src/lib/payments/index.ts (duplicated so this client page doesn't import the adapters)
const PROVIDERS = [{ id: 'none', label: 'None (pay on delivery only)' }, { id: 'razorpay', label: 'Razorpay' }, { id: 'cashfree', label: 'Cashfree' }, { id: 'stripe', label: 'Stripe' }, { id: 'other', label: 'Other' }];

export default function PaymentsPage() { return <RoleGuard allow={SUPER}><Inner /></RoleGuard>; }

function Inner() {
  const sb = createClient();
  const toast = useToast();
  const { data, loading, error, reload } = useLoad(async () => {
    const [{ data: ps, error: e1 }, { data: st }] = await Promise.all([sb.from('payment_settings').select('*').eq('id', 1).maybeSingle(), sb.rpc('payment_secrets_status')]);
    if (e1) throw new Error(e1.message);
    return { ps: (ps as PaymentSettings | null), saved: (st ?? {}) as { secret_key_saved?: boolean; webhook_secret_saved?: boolean } };
  });
  const [f, setF] = useState({ provider: 'none', public_key: '', mode: 'test', webhook_url: '', is_enabled: false, cod_enabled: true });
  const [secret, setSecret] = useState(''); const [whSecret, setWhSecret] = useState('');
  const [saving, setSaving] = useState(false);
  const [origin, setOrigin] = useState('');
  useEffect(() => { setOrigin(window.location.origin); }, []);
  useEffect(() => { const p = data?.ps; if (p) setF({ provider: p.provider, public_key: p.public_key ?? '', mode: p.mode, webhook_url: p.webhook_url ?? '', is_enabled: p.is_enabled, cod_enabled: p.cod_enabled }); }, [data]);

  async function save() {
    if (f.is_enabled && f.provider === 'none') return toast('Choose a payment provider before enabling online payments', 'error');
    if (!f.is_enabled && !f.cod_enabled) toast('Warning: both online payment and pay-on-delivery are off — customers cannot check out', 'error');
    setSaving(true);
    try {
      const { error } = await sb.from('payment_settings').upsert({ id: 1, provider: f.provider, public_key: f.public_key.trim() || null, mode: f.mode, webhook_url: f.webhook_url.trim() || null, is_enabled: f.is_enabled, cod_enabled: f.cod_enabled });
      if (error) throw error;
      if (secret || whSecret) {
        const { error: e2 } = await sb.rpc('set_payment_secrets', { p_secret: secret, p_webhook: whSecret });
        if (e2) throw e2;
        setSecret(''); setWhSecret('');
      }
      await publishChanges(); toast('Payment settings saved'); reload();
    } catch (e) { toast(errMsg(e), 'error'); } finally { setSaving(false); }
  }

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((c) => ({ ...c, [k]: v }));
  return (
    <>
      <PageHeader title="Payment settings" subtitle="Connect a payment gateway when you’re ready — checkout needs no changes." />
      <div className="a-card mb-5 flex gap-3 border-gold/40 bg-gold/10 p-4 text-sm"><Info className="mt-0.5 shrink-0 text-gold-700" size={18} />
        <p><strong>Cashfree is built in.</strong> Choose Cashfree, paste your <b>App ID</b> and <b>Secret Key</b> (Cashfree dashboard → Developers → API Keys), pick Test or Live, tick “Enable online payments” and save. Start in Test mode with Cashfree’s sandbox keys. The server also needs <code>SUPABASE_SERVICE_ROLE_KEY</code> in your hosting environment (see README). Razorpay and Stripe are not built yet.</p></div>
      {loading && !data ? <TableSkeleton rows={6} cols={2} /> : error ? <AdminError message={error} onRetry={reload} /> : (
        <form className="grid gap-5 lg:grid-cols-2" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
          <section className="a-card space-y-4 p-5">
            <h2 className="font-serif text-xl">Provider</h2>
            <Field label="Payment provider"><select className="a-input" value={f.provider} onChange={(e) => set('provider', e.target.value)}>{PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></Field>
            <Field label="Mode"><select className="a-input" value={f.mode} onChange={(e) => set('mode', e.target.value)}><option value="test">Test</option><option value="live">Live</option></select></Field>
            <Field label={f.provider === 'cashfree' ? 'Cashfree App ID' : 'API key (public / key ID)'} hint="Safe to be public"><input className="a-input" value={f.public_key} onChange={(e) => set('public_key', e.target.value)} autoComplete="off" /></Field>
            <Field label="Webhook URL" hint={origin && f.provider !== 'none' ? `Suggested: ${origin}/api/payments/webhook/${f.provider}` : undefined}><input className="a-input" value={f.webhook_url} onChange={(e) => set('webhook_url', e.target.value)} placeholder={origin ? `${origin}/api/payments/webhook/${f.provider === 'none' ? 'provider' : f.provider}` : ''} /></Field>
          </section>
          <section className="space-y-5">
            <div className="a-card space-y-4 p-5">
              <h2 className="flex items-center gap-2 font-serif text-xl"><ShieldCheck size={18} className="text-gold-700" />Secret keys</h2>
              <p className="text-xs text-ink-500">Stored in a locked database table that the website and browsers cannot read. Values are never shown again after saving — leave blank to keep the current value.</p>
              <Field label={f.provider === 'cashfree' ? 'Cashfree Secret Key' : 'Secret key'}><input type="password" className="a-input" value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete="new-password" placeholder={data?.saved.secret_key_saved ? '•••••••• (saved)' : ''} /></Field>
              <Field label="Webhook secret" hint={f.provider === 'cashfree' ? 'Not needed for Cashfree — it signs webhooks with your Secret Key. Leave blank.' : undefined}><input type="password" className="a-input" value={whSecret} onChange={(e) => setWhSecret(e.target.value)} autoComplete="new-password" placeholder={data?.saved.webhook_secret_saved ? '•••••••• (saved)' : ''} /></Field>
              <div className="flex gap-2 text-xs"><Badge tone={data?.saved.secret_key_saved ? 'green' : 'gray'}>Secret key {data?.saved.secret_key_saved ? 'saved' : 'not set'}</Badge><Badge tone={data?.saved.webhook_secret_saved ? 'green' : 'gray'}>Webhook secret {data?.saved.webhook_secret_saved ? 'saved' : 'not set'}</Badge></div>
            </div>
            <div className="a-card space-y-3 p-5">
              <h2 className="font-serif text-xl">Availability</h2>
              <div className="flex items-center justify-between gap-3 text-sm"><span>Enable online payments<span className="block text-xs text-ink-400">Cashfree works once keys are saved</span></span><Switch checked={f.is_enabled} onChange={(v) => set('is_enabled', v)} label="Enable online payments" /></div>
              <div className="flex items-center justify-between gap-3 text-sm"><span>Enable pay on delivery (COD)</span><Switch checked={f.cod_enabled} onChange={(v) => set('cod_enabled', v)} label="Enable COD" /></div>
            </div>
            <button className="a-btn-primary w-full" disabled={saving}>{saving && <Spinner />}Save payment settings</button>
          </section>
        </form>
      )}
    </>
  );
}
