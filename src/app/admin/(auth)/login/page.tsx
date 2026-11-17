'use client';
import { Gem, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { isSupabaseConfigured } from '@/lib/env';
import { createClient } from '@/lib/supabase/client';
import { SetupNeeded } from '@/components/ui/SetupNeeded';
import { errMsg } from '@/lib/utils';

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!isSupabaseConfigured()) return <SetupNeeded />;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) { setError('Enter your email and password.'); return; }
    setBusy(true);
    try {
      const sb = createClient();
      const { error: err } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (err) throw err;
      const { data: role } = await sb.rpc('admin_role');
      if (!role) {
        await sb.auth.signOut();
        setError('You are signed in, but this account is not an admin yet. Ask the store owner (Super Admin) to give it a role, or follow the steps below if you are setting up the store.');
        setBusy(false);
        return;
      }
      router.replace('/admin');
      router.refresh();
    } catch (e2) {
      setError(errMsg(e2, 'Could not sign in'));
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-ivory px-4">
      <form onSubmit={submit} className="a-card w-full max-w-sm space-y-4 p-7" noValidate>
        <div className="text-center">
          <Gem className="mx-auto text-gold-600" strokeWidth={1.2} size={30} />
          <h1 className="mt-3 font-serif text-3xl">Admin sign in</h1>
          <p className="mt-1 text-sm text-ink-500">Staff access only</p>
        </div>
        <label className="block"><span className="a-label">Email</span>
          <input className="a-input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label className="block"><span className="a-label">Password</span>
          <input className="a-input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error && <p role="alert" className="rounded bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
        <button className="a-btn-primary w-full" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}Sign in</button>
        <details className="rounded border border-ink/10 bg-ivory-100 px-3 py-2 text-xs text-ink-500">
          <summary className="cursor-pointer font-medium text-ink-700">First time here? No account yet</summary>
          <ol className="mt-2 list-decimal space-y-1.5 pl-4 leading-relaxed">
            <li>Admin accounts are created from a normal customer account. <a href="/register?next=/admin/login" className="font-medium text-gold-700 underline">Register here first</a> with the email you want to use.</li>
            <li>In Supabase → SQL Editor run <code className="rounded bg-white px-1">supabase/make-admin.sql</code> (put your email in it). This makes you Super Admin.</li>
            <li>Come back to this page and sign in with the same email and password.</li>
          </ol>
        </details>
        <p className="text-center text-xs text-ink-400"><a href="/" className="underline">Back to store</a></p>
      </form>
    </main>
  );
}
