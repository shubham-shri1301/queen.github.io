import Link from 'next/link';

export default function RootNotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-[11px] uppercase tracking-luxe text-gold-600">Error 404</p>
      <h1 className="mt-3 font-serif text-5xl uppercase tracking-[0.1em] text-ink">Page not found</h1>
      <p className="mt-4 max-w-md text-sm text-ink-500">We couldn’t find what you were looking for.</p>
      <Link href="/" className="btn-primary mt-8">Back to home</Link>
    </main>
  );
}
