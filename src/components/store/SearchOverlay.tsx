'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useUI } from '@/components/providers/StoreProvider';
import { ErrorState } from '@/components/ui/States';
import { Img } from '@/components/ui/Img';
import { Price } from '@/components/ui/Price';
import { Skeleton } from '@/components/ui/Skeleton';
import { createClient } from '@/lib/supabase/client';
import type { Category, SearchResults } from '@/lib/types';

const POPULAR = ['Gold necklace', 'Jhumka', 'Mangalsutra', 'Oxidised', 'Studs', 'Bridal'];

export function SearchOverlay({ categories }: { categories: Category[] }) {
  const { searchOpen, setSearchOpen } = useUI();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [res, setRes] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [tick, setTick] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const close = () => setSearchOpen(false);

  useEffect(() => { if (searchOpen) setTimeout(() => input.current?.focus(), 60); }, [searchOpen]);
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setRes(null); setLoading(false); setError(false); return; }
    setLoading(true); setError(false);
    let alive = true;
    const t = setTimeout(async () => {
      const { data, error: err } = await createClient().rpc('search_catalog', { q: term });
      if (!alive) return;
      setLoading(false);
      if (err) { setError(true); return; }
      setRes(data as SearchResults);
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [q, tick]);

  if (!searchOpen) return null;
  const go = (term: string) => { close(); router.push(`/shop?q=${encodeURIComponent(term.trim())}`); };
  const empty = res && !res.products.length && !res.categories.length && !res.collections.length;

  return (
    <div className="fixed inset-0 z-[95] flex flex-col bg-ivory-50 animate-fade-in" role="dialog" aria-modal="true" aria-label="Search">
      <div className="border-b border-gold/30">
        <form className="container-x flex h-[68px] items-center gap-3 md:h-20" role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) go(q); }}>
          <Search size={22} strokeWidth={1.3} className="text-gold-700" aria-hidden />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} type="search" autoComplete="off" aria-label="Search jewellery"
            placeholder="Search necklaces, SKU, collections…" className="min-w-0 flex-1 bg-transparent font-serif text-xl text-ink placeholder:text-ink-300 focus:outline-none md:text-3xl [&::-webkit-search-cancel-button]:hidden" />
          <button type="button" onClick={close} aria-label="Close search" className="flex h-11 w-11 items-center justify-center text-ink"><X size={24} strokeWidth={1.3} /></button>
        </form>
      </div>
      <div className="container-x min-h-0 flex-1 overflow-y-auto py-8">
        {!res && !loading && !error && (
          <div className="mx-auto max-w-3xl">
            <p className="text-[11px] uppercase tracking-luxe text-gold-600">Popular searches</p>
            <div className="mt-4 flex flex-wrap gap-2">{POPULAR.map((p) => <button key={p} type="button" onClick={() => go(p)} className="min-h-[40px] border border-gold/40 px-4 text-sm text-ink transition hover:bg-ink hover:text-ivory">{p}</button>)}</div>
            <p className="mt-10 text-[11px] uppercase tracking-luxe text-gold-600">Browse categories</p>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">{categories.map((c) => <Link key={c.id} href={`/category/${c.slug}`} onClick={close} className="flex min-h-[44px] items-center border border-gold/25 bg-white px-4 text-sm text-ink hover:border-gold-600">{c.name}</Link>)}</div>
          </div>
        )}
        {loading && <div className="mx-auto grid max-w-3xl gap-4">{[0, 1, 2].map((i) => <div key={i} className="flex gap-4"><Skeleton className="h-20 w-16" /><div className="flex-1 space-y-2 py-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-4 w-1/4" /></div></div>)}</div>}
        {error && <ErrorState title="Search is unavailable" text="We couldn’t reach the catalogue. Check your connection and try again." onRetry={() => setTick((t) => t + 1)} />}
        {empty && !loading && (
          <div className="mx-auto max-w-md py-10 text-center"><p className="font-serif text-2xl text-ink">No matches for “{q}”</p><p className="mt-2 text-sm text-ink-500">Try a simpler word like “gold”, “ring” or a SKU such as AN-NK-001.</p></div>
        )}
        {res && !loading && !empty && (
          <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-[1fr_260px]">
            <section aria-label="Products">
              <p className="text-[11px] uppercase tracking-luxe text-gold-600">Products</p>
              <ul className="mt-4 divide-y divide-gold/20">
                {res.products.map((p) => (
                  <li key={p.id}>
                    <Link href={`/product/${p.slug}`} onClick={close} className="flex items-center gap-4 py-3 transition hover:bg-white">
                      <span className="relative block h-20 w-16 shrink-0 overflow-hidden bg-ivory-200"><Img src={p.image} alt={p.name} sizes="64px" /></span>
                      <span className="min-w-0"><span className="block truncate text-sm text-ink">{p.name}</span><span className="block text-[11px] uppercase tracking-wider text-ink-400">{p.category} · {p.sku}</span><Price price={Number(p.price)} original={p.original_price == null ? null : Number(p.original_price)} discount={p.discount_percent} size="sm" className="mt-1" /></span>
                    </Link>
                  </li>
                ))}
              </ul>
              {res.products.length > 0 && <button type="button" onClick={() => go(q)} className="btn-ghost mt-4">See all results for “{q}” →</button>}
            </section>
            <aside className="space-y-8">
              {res.categories.length > 0 && <section aria-label="Categories"><p className="text-[11px] uppercase tracking-luxe text-gold-600">Categories</p><ul className="mt-3 space-y-1">{res.categories.map((c) => <li key={c.id}><Link onClick={close} href={`/category/${c.slug}`} className="flex min-h-[44px] items-center text-sm text-ink hover:text-gold-700">{c.name}</Link></li>)}</ul></section>}
              {res.collections.length > 0 && <section aria-label="Collections"><p className="text-[11px] uppercase tracking-luxe text-gold-600">Collections</p><ul className="mt-3 space-y-1">{res.collections.map((c) => <li key={c.id}><Link onClick={close} href={`/collections/${c.slug}`} className="flex min-h-[44px] items-center text-sm text-ink hover:text-gold-700">{c.name}</Link></li>)}</ul></section>}
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
