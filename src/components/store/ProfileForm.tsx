'use client';
import { useState } from 'react';
import { useUI } from '@/components/providers/StoreProvider';
import { createClient } from '@/lib/supabase/client';
import { errMsg, validators } from '@/lib/utils';

export function ProfileForm({ userId, email, name, phone }: { userId: string; email: string; name: string; phone: string }) {
  const supabase = createClient();
  const ui = useUI();
  const [n, setN] = useState(name);
  const [p, setP] = useState(phone);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [err, setErr] = useState('');
  const [pwErr, setPwErr] = useState('');

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (n.trim().length < 2) return setErr('Enter your name.');
    if (p && !validators.phone(p)) return setErr('Enter a valid 10-digit mobile number.');
    setBusy(true);
    const { error } = await supabase.from('profiles').update({ full_name: n.trim(), phone: p.trim() || null }).eq('id', userId);
    setBusy(false);
    if (error) return setErr(errMsg(error));
    ui.toast('Profile updated');
  };
  const savePw = async (e: React.FormEvent) => {
    e.preventDefault(); setPwErr('');
    if (pw.length < 8) return setPwErr('Password must be at least 8 characters.');
    if (pw !== pw2) return setPwErr('Passwords do not match.');
    setPwBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setPwBusy(false);
    if (error) return setPwErr(errMsg(error));
    setPw(''); setPw2(''); ui.toast('Password changed');
  };
  return (
    <div className="max-w-xl space-y-12">
      <form onSubmit={saveProfile} noValidate className="space-y-4">
        <h2 className="text-[12px] font-medium uppercase tracking-luxe text-gold-700">Profile</h2>
        <div><label className="field-label" htmlFor="pf-email">Email</label><input id="pf-email" className="field bg-ivory-100" value={email} disabled /></div>
        <div><label className="field-label" htmlFor="pf-name">Full name</label><input id="pf-name" className="field" value={n} onChange={(e) => setN(e.target.value)} autoComplete="name" /></div>
        <div><label className="field-label" htmlFor="pf-phone">Mobile</label><input id="pf-phone" type="tel" className="field" value={p} onChange={(e) => setP(e.target.value)} autoComplete="tel" /></div>
        {err && <p className="field-error" role="alert">{err}</p>}
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
      </form>
      <form onSubmit={savePw} noValidate className="space-y-4 border-t border-gold/25 pt-10">
        <h2 className="text-[12px] font-medium uppercase tracking-luxe text-gold-700">Change password</h2>
        <div><label className="field-label" htmlFor="pf-pw">New password</label><input id="pf-pw" type="password" className="field" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></div>
        <div><label className="field-label" htmlFor="pf-pw2">Confirm new password</label><input id="pf-pw2" type="password" className="field" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" /></div>
        {pwErr && <p className="field-error" role="alert">{pwErr}</p>}
        <button className="btn-outline" disabled={pwBusy}>{pwBusy ? 'Updating…' : 'Update password'}</button>
      </form>
    </div>
  );
}
