export function SetupNeeded() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-16">
      <p className="text-[11px] font-medium uppercase tracking-luxe text-gold-600">One-time setup</p>
      <h1 className="mt-3 font-serif text-4xl text-ink">Connect your Supabase project</h1>
      <p className="mt-4 text-sm leading-relaxed text-ink-500">The site is installed and running, but it is not connected to a database yet. Follow these steps — it takes about 5 minutes.</p>
      <ol className="mt-6 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-ink-700">
        <li>Create a free project at supabase.com.</li>
        <li>In Supabase → SQL Editor, run <code className="rounded bg-ivory-200 px-1">supabase/schema.sql</code>, then <code className="rounded bg-ivory-200 px-1">supabase/seed.sql</code>.</li>
        <li>Copy <code className="rounded bg-ivory-200 px-1">.env.example</code> to <code className="rounded bg-ivory-200 px-1">.env.local</code> and paste your Project URL and anon key (Project Settings → API).</li>
        <li>Restart the server (<code className="rounded bg-ivory-200 px-1">npm run dev</code>). Then follow the README to create your first admin.</li>
      </ol>
    </main>
  );
}
