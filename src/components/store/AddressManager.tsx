'use client';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useUI } from '@/components/providers/StoreProvider';
import { createClient } from '@/lib/supabase/client';
import type { Address } from '@/lib/types';
import { INDIAN_STATES, errMsg, validators } from '@/lib/utils';

type Draft = Omit<Address, 'id' | 'user_id'> & { id?: string };
const BLANK: Draft = { label: 'Home', full_name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', is_default: false };

export function AddressManager({ userId, initial }: { userId: string; initial: Address[] }) {
  const supabase = createClient();
  const router = useRouter();
  const ui = useUI();
  const [list, setList] = useState(initial);
  const [d, setD] = useState<Draft | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!d) return;
    if (d.full_name.trim().length < 2 || !validators.phone(d.phone) || d.line1.trim().length < 5 || !d.city.trim() || !d.state || !validators.pincode(d.pincode)) { setErr('Please complete all required fields with valid values (10-digit mobile, 6-digit pincode).'); return; }
    setBusy(true); setErr('');
    const row = { user_id: userId, label: d.label || 'Home', full_name: d.full_name.trim(), phone: d.phone.trim(), line1: d.line1.trim(), line2: d.line2?.trim() || null, city: d.city.trim(), state: d.state, pincode: d.pincode.trim(), is_default: d.is_default || list.length === 0 };
    if (row.is_default) await supabase.from('addresses').update({ is_default: false }).eq('user_id', userId);
    const { error } = d.id ? await supabase.from('addresses').update(row).eq('id', d.id) : await supabase.from('addresses').insert(row);
    if (error) { setBusy(false); setErr(errMsg(error)); return; }
    const { data } = await supabase.from('addresses').select('*').eq('user_id', userId).order('is_default', { ascending: false }).order('created_at');
    setList((data ?? []) as Address[]); setD(null); setBusy(false); ui.toast('Address saved'); router.refresh();
  };
  const remove = async (id: string) => {
    if (!confirm('Delete this address?')) return;
    const { error } = await supabase.from('addresses').delete().eq('id', id);
    if (error) { ui.toast(errMsg(error), 'error'); return; }
    setList(list.filter((a) => a.id !== id)); ui.toast('Address deleted', 'info');
  };
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setD({ ...d!, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value });

  return (
    <div>
      <div className="mb-5 flex items-center justify-between"><h2 className="text-[12px] font-medium uppercase tracking-luxe text-gold-700">Saved addresses</h2>{!d && <button className="btn-outline btn-sm" onClick={() => { setErr(''); setD(BLANK); }}><Plus size={14} /> Add address</button>}</div>
      {d && (
        <form onSubmit={save} noValidate className="mb-8 grid gap-4 border border-gold/30 bg-white p-5 sm:grid-cols-2">
          <div><label className="field-label" htmlFor="ad-label">Label</label><input id="ad-label" className="field" value={d.label} onChange={set('label')} placeholder="Home, Work…" /></div>
          <div><label className="field-label" htmlFor="ad-name">Full name</label><input id="ad-name" className="field" value={d.full_name} onChange={set('full_name')} /></div>
          <div><label className="field-label" htmlFor="ad-phone">Mobile</label><input id="ad-phone" type="tel" className="field" value={d.phone} onChange={set('phone')} /></div>
          <div><label className="field-label" htmlFor="ad-pin">Pincode</label><input id="ad-pin" inputMode="numeric" className="field" value={d.pincode} onChange={set('pincode')} /></div>
          <div className="sm:col-span-2"><label className="field-label" htmlFor="ad-l1">Address</label><input id="ad-l1" className="field" value={d.line1} onChange={set('line1')} /></div>
          <div className="sm:col-span-2"><label className="field-label" htmlFor="ad-l2">Apartment, landmark (optional)</label><input id="ad-l2" className="field" value={d.line2 ?? ''} onChange={set('line2')} /></div>
          <div><label className="field-label" htmlFor="ad-city">City</label><input id="ad-city" className="field" value={d.city} onChange={set('city')} /></div>
          <div><label className="field-label" htmlFor="ad-state">State</label><select id="ad-state" className="field" value={d.state} onChange={set('state')}><option value="">Select state</option>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select></div>
          <label className="flex min-h-[44px] items-center gap-3 text-sm sm:col-span-2"><input type="checkbox" checked={d.is_default} onChange={set('is_default')} className="h-4 w-4 accent-[#A98543]" /> Make this my default address</label>
          {err && <p className="field-error sm:col-span-2" role="alert">{err}</p>}
          <div className="flex gap-3 sm:col-span-2"><button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save address'}</button><button type="button" className="btn-outline" onClick={() => setD(null)}>Cancel</button></div>
        </form>
      )}
      {list.length === 0 && !d ? <p className="text-sm text-ink-500">No saved addresses yet.</p> : (
        <ul className="grid gap-4 md:grid-cols-2">
          {list.map((a) => (
            <li key={a.id} className="border border-gold/30 bg-white p-5 text-sm">
              <div className="flex items-center justify-between"><b className="font-medium text-ink">{a.label}</b>{a.is_default && <span className="text-[10px] uppercase tracking-[0.16em] text-gold-700">Default</span>}</div>
              <address className="mt-2 not-italic leading-relaxed text-ink-500">{a.full_name}<br />{a.line1}{a.line2 && <>, {a.line2}</>}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}</address>
              <div className="mt-3 flex gap-2"><button className="flex h-10 items-center gap-1.5 border border-gold/40 px-3 text-xs hover:bg-ivory-200" onClick={() => { setErr(''); setD({ ...a }); }}><Pencil size={13} /> Edit</button><button aria-label={`Delete ${a.label} address`} className="flex h-10 w-10 items-center justify-center border border-gold/40 text-ink-500 hover:text-danger" onClick={() => remove(a.id)}><Trash2 size={15} /></button></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
