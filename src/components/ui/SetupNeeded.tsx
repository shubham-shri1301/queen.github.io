import { getSupabaseConfigStatus } from '@/lib/env';

export function SetupNeeded() {
  const status = getSupabaseConfigStatus();
  const message = status === 'missing_url' ? 'The Project URL is missing from .env.local.'
    : status === 'invalid_url' ? 'The Project URL in .env.local is not a valid HTTPS Supabase URL.'
      : status === 'missing_key' ? 'A public anon or publishable key is missing from .env.local.'
        : 'The configured public key is not a valid Supabase anon JWT or publishable key.';
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-16">
      <p className="text-[11px] font-medium uppercase tracking-luxe text-gold-600">One-time setup</p>
      <h1 className="mt-3 font-serif text-4xl text-ink">Connect your Supabase project</h1>
      <p className="mt-4 text-sm leading-relaxed text-ink-500">{message} The site keeps this screen visible until valid public connection settings are present.</p>
      <ol className="mt-6 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-ink-700">
        <li>In Supabase → Project Settings → API Keys, copy the Project URL and either the <b>anon</b> key or the <b>publishable</b> key.</li>
        <li>Set <code className="rounded bg-ivory-200 px-1">NEXT_PUBLIC_SUPABASE_URL</code> plus <code className="rounded bg-ivory-200 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in <code className="rounded bg-ivory-200 px-1">.env.local</code>; for a publishable key use <code className="rounded bg-ivory-200 px-1">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>.</li>
        <li>Do not use the secret or service-role key in a <code className="rounded bg-ivory-200 px-1">NEXT_PUBLIC_</code> variable. Never paste a key into chat or commit it.</li>
        <li>Restart the dev server. Only if the database is not set up, run <code className="rounded bg-ivory-200 px-1">supabase/schema.sql</code> once, then <code className="rounded bg-ivory-200 px-1">supabase/seed.sql</code> if starter data is wanted.</li>
      </ol>
    </main>
  );
}
