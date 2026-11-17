import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight } from 'lucide-react';
import { getCategories, getCollections, getProducts, type ShopFilters, type SortKey } from '@/lib/data';
import { toCard } from '@/lib/utils';
import { EmptyState } from '@/components/ui/States';
import { ProductGrid } from './ProductCard';
import { ActiveChips, FilterPanel, MobileFilterButton, SortSelect } from './FilterPanel';

export type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const csv = (v: string | string[] | undefined) => (one(v) ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const num = (v: string | string[] | undefined) => { const n = Number(one(v)); return Number.isFinite(n) && one(v) ? n : undefined; };
const SORTS: SortKey[] = ['featured', 'newest', 'price-asc', 'price-desc', 'best'];
const PAGE_SIZE = 12;

export function parseFilters(sp: SP, preset: Partial<ShopFilters> = {}): ShopFilters {
  const sort = one(sp.sort) as SortKey;
  return {
    q: one(sp.q)?.slice(0, 80),
    category: preset.category ?? csv(sp.category),
    collection: preset.collection ?? csv(sp.collection),
    gender: csv(sp.gender),
    min: num(sp.min), max: num(sp.max),
    inStock: one(sp.stock) === '1',
    minDiscount: num(sp.discount),
    flag: preset.flag,
    sort: SORTS.includes(sort) ? sort : preset.sort ?? 'featured',
    page: Math.max(1, num(sp.page) ?? 1),
    pageSize: PAGE_SIZE,
  };
}

function Pagination({ page, pages, basePath, sp }: { page: number; pages: number; basePath: string; sp: SP }) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams();
    Object.entries(sp).forEach(([k, v]) => { const val = one(v); if (val && k !== 'page') q.set(k, val); });
    if (p > 1) q.set('page', String(p));
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  const btn = 'flex h-11 min-w-11 items-center justify-center border px-3 text-sm transition';
  return (
    <nav aria-label="Pagination" className="mt-14 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && <Link href={href(page - 1)} className={`${btn} border-gold/40 hover:bg-ink hover:text-ivory`} rel="prev">Prev</Link>}
      {nums.map((n, i) => (
        <span key={n} className="flex items-center gap-2">
          {i > 0 && n - nums[i - 1] > 1 && <span className="text-ink-300">…</span>}
          <Link href={href(n)} aria-current={n === page ? 'page' : undefined} className={`${btn} ${n === page ? 'border-ink bg-ink text-ivory' : 'border-gold/40 hover:bg-ivory-200'}`}>{n}</Link>
        </span>
      ))}
      {page < pages && <Link href={href(page + 1)} className={`${btn} border-gold/40 hover:bg-ink hover:text-ivory`} rel="next">Next</Link>}
    </nav>
  );
}

export async function ShopView({ title, subtitle, basePath, searchParams, preset, hide = [], crumbs = [], hero }: {
  title: string; subtitle?: string | null; basePath: string; searchParams: SP; preset?: Partial<ShopFilters>; hide?: string[]; crumbs?: { label: string; href?: string }[]; hero?: string | null;
}) {
  const filters = parseFilters(searchParams, preset);
  const [{ products, total }, categories, collections] = await Promise.all([getProducts(filters), getCategories(), getCollections()]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return (
    <div>
      <header className="border-b border-gold/25 bg-ivory-100 py-10 text-center md:py-16">
        <div className="container-x">
          <nav aria-label="Breadcrumb" className="mb-4 flex items-center justify-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-ink-400">
            <Link href="/" className="hover:text-ink">Home</Link>
            {crumbs.map((c) => <span key={c.label} className="flex items-center gap-1.5"><ChevronRight size={12} />{c.href ? <Link href={c.href} className="hover:text-ink">{c.label}</Link> : <span className="text-ink">{c.label}</span>}</span>)}
          </nav>
          <h1 className="font-serif text-3xl uppercase tracking-[0.14em] text-ink md:text-5xl">{title}</h1>
          <div className="mx-auto mt-5 h-px w-16 bg-gold" aria-hidden />
          {(subtitle || hero) && <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ink-500">{subtitle || hero}</p>}
        </div>
      </header>
      <div className="container-x py-8 md:py-12">
        <Suspense fallback={null}>
          <div className="mb-6 flex items-center justify-between gap-3 border-b border-gold/20 pb-4">
            <div className="flex items-center gap-3"><MobileFilterButton categories={categories} collections={collections} hide={hide} total={total} /><p className="text-sm text-ink-500" aria-live="polite">{total} piece{total === 1 ? '' : 's'}</p></div>
            <SortSelect />
          </div>
          <ActiveChips categories={categories} collections={collections} />
          <div className="lg:grid lg:grid-cols-[250px_1fr] lg:gap-12">
            <aside className="hidden lg:block" aria-label="Filters"><FilterPanel categories={categories} collections={collections} hide={hide} /></aside>
            <section aria-label="Products">
              {products.length ? (
                <>
                  <ProductGrid products={products.map(toCard)} showRating />
                  <Pagination page={filters.page ?? 1} pages={pages} basePath={basePath} sp={searchParams} />
                </>
              ) : (
                <EmptyState title="No pieces match" text="Try removing a filter or searching for something else." action={{ href: basePath, label: 'Clear filters' }} />
              )}
            </section>
          </div>
        </Suspense>
      </div>
    </div>
  );
}
