'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { errMsg, validators } from '@/lib/utils';

const safeNext = (n: string | null) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/account');

function Shell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="container-x flex justify-center py-14 md:py-20">
      <div className="w-full max-w-md border border-gold/30 bg-white p-7 shadow-soft md:p-10">
        <h1 className="text-center font-serif text-3xl uppercase tracking-[0.14em] text-ink">{title}</h1>
        <div className="mx-auto my-5 h-px w-12 bg-gold" aria-hidden />
        {subtitle && <p className="mb-6 text-center text-sm text-ink-500">{subtitle}</p>}
        {children}
        {footer && <div className="mt-6 border-t border-gold/20 pt-5 text-center text-sm text-ink-500">{footer}</div>}
      </div>
    </div>
  );
}

function Alert({ tone, children }: { tone: 'error' | 'ok'; children: React.ReactNode }) {
  return <p role={tone === 'error' ? 'alert' : 'status'} className={`mb-4 border p-3 text-sm ${tone === 'error' ? 'border-danger/30 bg-danger/5 text-danger' : 'border-success/30 bg-success/5 text-success'}`}>{children}</p>;
}

function GoogleButton({ next }: { next: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <>
      <button type="button" disabled={busy} className="btn-outline w-full" onClick={async () => {
        setBusy(true); setErr('');
        const { error } = await createClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
        if (error) { setErr(errMsg(error)); setBusy(false); }
      }}>
        <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.2 5.4-4.7 7.1l7.6 5.9c4.4-4.1 6.9-10.1 6.9-17.5z" /><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 010-9.4l-7.9-6.1a24 24 0 000 21.6l7.9-6.1z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" /></svg>
        Continue with Google
      </button>
      {err && <p className="field-error text-center" role="alert">{err}</p>}
      <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-widest text-ink-300"><span className="h-px flex-1 bg-gold/25" />or<span className="h-px flex-1 bg-gold/25" /></div>
    </>
  );
}

function LoginInner() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (!validators.email(email)) { setErr('Enter a valid email address.'); return; }
    if (!password) { setErr('Enter your password.'); return; }
    setBusy(true);
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (error) { setBusy(false); setErr(error.message === 'Invalid login credentials' ? 'Incorrect email or password.' : errMsg(error)); return; }
    router.replace(next); router.refresh();
  };
  return (
    <Shell title="Sign in" subtitle="Welcome back." footer={<>New here? <Link href={`/register${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`} className="text-ink underline">Create an account</Link></>}>
      <GoogleButton next={next} />
      <form onSubmit={submit} noValidate className="space-y-4">
        {err && <Alert tone="error">{err}</Alert>}
        <div><label className="field-label" htmlFor="li-email">Email</label><input id="li-email" type="email" autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="field-label" htmlFor="li-pw">Password</label><input id="li-pw" type="password" autoComplete="current-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <div className="text-right"><Link href="/forgot-password" className="text-xs text-ink-500 underline">Forgot password?</Link></div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </Shell>
  );
}
export const LoginForm = () => <Suspense><LoginInner /></Suspense>;

function RegisterInner() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (f.name.trim().length < 2) return setErr('Enter your name.');
    if (!validators.email(f.email)) return setErr('Enter a valid email address.');
    if (f.phone && !validators.phone(f.phone)) return setErr('Enter a valid 10-digit mobile number.');
    if (f.password.length < 8) return setErr('Password must be at least 8 characters.');
    setBusy(true);
    const { data, error } = await createClient().auth.signUp({ email: f.email.trim(), password: f.password, options: { data: { full_name: f.name.trim(), phone: f.phone.trim() }, emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
    setBusy(false);
    if (error) return setErr(errMsg(error));
    if (data.session) { router.replace(next); router.refresh(); } else setSent(true);
  };
  if (sent) return <Shell title="Check your email"><Alert tone="ok">We sent a confirmation link to <b>{f.email}</b>. Open it to activate your account, then sign in.</Alert><Link href={`/login${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`} className="btn-primary w-full">Go to sign in</Link></Shell>;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <Shell title="Create account" subtitle="Save your wishlist, addresses and track orders." footer={<>Already have an account? <Link href={`/login${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`} className="text-ink underline">Sign in</Link></>}>
      <GoogleButton next={next} />
      <form onSubmit={submit} noValidate className="space-y-4">
        {err && <Alert tone="error">{err}</Alert>}
        <div><label className="field-label" htmlFor="rg-name">Full name</label><input id="rg-name" autoComplete="name" className="field" value={f.name} onChange={set('name')} /></div>
        <div><label className="field-label" htmlFor="rg-phone">Mobile (optional)</label><input id="rg-phone" type="tel" autoComplete="tel" className="field" value={f.phone} onChange={set('phone')} /></div>
        <div><label className="field-label" htmlFor="rg-email">Email</label><input id="rg-email" type="email" autoComplete="email" className="field" value={f.email} onChange={set('email')} /></div>
        <div><label className="field-label" htmlFor="rg-pw">Password</label><input id="rg-pw" type="password" autoComplete="new-password" className="field" value={f.password} onChange={set('password')} /><p className="mt-1 text-xs text-ink-400">At least 8 characters.</p></div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
    </Shell>
  );
}
export const RegisterForm = () => <Suspense><RegisterInner /></Suspense>;

export function ForgotForm() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (!validators.email(email)) return setErr('Enter a valid email address.');
    setBusy(true);
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/auth/callback?next=/reset-password` });
    setBusy(false);
    if (error) return setErr(errMsg(error));
    setSent(true);
  };
  return (
    <Shell title="Forgot password" subtitle="We’ll email you a link to set a new one." footer={<Link href="/login" className="text-ink underline">Back to sign in</Link>}>
      {sent ? <Alert tone="ok">If an account exists for {email}, a reset link is on its way.</Alert> : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {err && <Alert tone="error">{err}</Alert>}
          <div><label className="field-label" htmlFor="fp-email">Email</label><input id="fp-email" type="email" autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
    </Shell>
  );
}

export function ResetForm() {
  const router = useRouter();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (pw.length < 8) return setErr('Password must be at least 8 characters.');
    if (pw !== pw2) return setErr('Passwords do not match.');
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setErr(errMsg(error, 'This reset link may have expired. Request a new one.'));
    setDone(true); setTimeout(() => router.replace('/account'), 1500);
  };
  return (
    <Shell title="Set new password">
      {done ? <Alert tone="ok">Password updated. Redirecting…</Alert> : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {err && <Alert tone="error">{err} <Link href="/forgot-password" className="underline">Request a new link</Link></Alert>}
          <div><label className="field-label" htmlFor="rs-pw">New password</label><input id="rs-pw" type="password" autoComplete="new-password" className="field" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          <div><label className="field-label" htmlFor="rs-pw2">Confirm password</label><input id="rs-pw2" type="password" autoComplete="new-password" className="field" value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button>
        </form>
      )}
    </Shell>
  );
}
