import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container-x flex flex-col items-center py-28 text-center">
      <p className="text-[11px] uppercase tracking-luxe text-gold-600">Error 404</p>
      <h1 className="mt-3 font-serif text-5xl uppercase tracking-[0.1em] text-ink">Piece not found</h1>
      <p className="mt-4 max-w-md text-sm text-ink-500">The page you’re looking for may have moved or is no longer available. Let’s find you something beautiful instead.</p>
      <div className="mt-8 flex gap-3"><Link href="/" className="btn-outline">Home</Link><Link href="/shop" className="btn-primary">Shop collection</Link></div>
    </div>
  );
}
