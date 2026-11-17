'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useState, useTransition } from 'react';
import { Overlay } from '@/components/ui/Modal';
import type { Category, Collection } from '@/lib/types';
import { cn } from '@/lib/utils';

const SORTS = [
  { v: 'featured', l: 'Featured' }, { v: 'newest', l: 'Newest' }, { v: 'price-asc', l: 'Price: Low to High' },
  { v: 'price-desc', l: 'Price: High to Low' }, { v: 'best', l: 'Best Selling' },
];
const PRICES = [
  { l: 'Under ₹1,000', min: '', max: '999' }, { l: '₹1,000 – ₹2,000', min: '1000', max: '2000' }, { l: '₹2,000 – ₹3,500', min: '2000', max: '3500' },
  { l: '₹3,500 – ₹5,000', min: '3500', max: '5000' }, { l: '₹5,000 & above', min: '5000', max: '' },
];
const GENDERS = [{ v: 'women', l: 'Women' }, { v: 'men', l: 'Men' }, { v: 'unisex', l: 'Unisex' }];
const DISCOUNTS = [10, 20, 30];

function useParams2() {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    Object.entries(patch).forEach(([k, v]) => (v == null || v === '' ? next.delete(k) : next.set(k, v)));
    if (!('page' in patch)) next.delete('page');
    const qs = next.toString();
    start(() => router.push(qs ? `${path}?${qs}` : path, { scroll: false }));
  };
  const list = (k: string) => (sp.get(k) ?? '').split(',').filter(Boolean);
  const toggleList = (k: string, v: string) => { const cur = list(k); set({ [k]: (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]).join(',') || null }); };
  return { sp, set, list, toggleList, pending, clear: () => start(() => router.push(path, { scroll: false })), path };
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-gold/25 py-5">
      <legend className="mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-ink">{title}</legend>
      <div className="space-y-0.5">{children}</div>
    </fieldset>
  );
}
function Check({ checked, onChange, label, radio }: { checked: boolean; onChange: () => void; label: string; radio?: boolean }) {
  return (
    <label className="flex min-h-[38px] cursor-pointer items-center gap-3 text-sm text-ink-700 hover:text-ink">
      <input type={radio ? 'radio' : 'checkbox'} checked={checked} onChange={onChange} className="h-4 w-4 accent-[#A98543]" />{label}
    </label>
  );
}

export function FilterPanel({ categories, collections, hide = [] }: { categories: Category[]; collections: Collection[]; hide?: string[] }) {
  const { sp, set, list, toggleList, clear } = useParams2();
  const [min, setMin] = useState(sp.get('min') ?? '');
  const [max, setMax] = useState(sp.get('max') ?? '');
  useEffect(() => { setMin(sp.get('min') ?? ''); setMax(sp.get('max') ?? ''); }, [sp]);
  const anyActive = ['category', 'collection', 'gender', 'min', 'max', 'stock', 'discount', 'q'].some((k) => sp.get(k));
  return (
    <div>
      {anyActive && <button type="button" onClick={clear} className="mb-2 text-xs uppercase tracking-[0.16em] text-gold-700 underline underline-offset-4">Clear all filters</button>}
      {!hide.includes('category') && <Group title="Category">{categories.map((c) => <Check key={c.id} label={c.name} checked={list('category').includes(c.slug)} onChange={() => toggleList('category', c.slug)} />)}</Group>}
      <Group title="Price">
        {PRICES.map((p) => <Check radio key={p.l} label={p.l} checked={(sp.get('min') ?? '') === p.min && (sp.get('max') ?? '') === p.max && (!!p.min || !!p.max)} onChange={() => set({ min: p.min, max: p.max })} />)}
        <form className="flex items-center gap-2 pt-2" onSubmit={(e) => { e.preventDefault(); set({ min, max }); }}>
          <label className="sr-only" htmlFor="pmin">Minimum price</label><input id="pmin" inputMode="numeric" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} className="field !px-3 !py-2" />
          <span className="text-ink-300">–</span>
          <label className="sr-only" htmlFor="pmax">Maximum price</label><input id="pmax" inputMode="numeric" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))} className="field !px-3 !py-2" />
          <button className="btn-outline btn-sm !px-3">Go</button>
        </form>
      </Group>
      <Group title="Gender">{GENDERS.map((g) => <Check key={g.v} label={g.l} checked={list('gender').includes(g.v)} onChange={() => toggleList('gender', g.v)} />)}</Group>
      {!hide.includes('collection') && collections.length > 0 && <Group title="Collection">{collections.map((c) => <Check key={c.id} label={c.name} checked={list('collection').includes(c.slug)} onChange={() => toggleList('collection', c.slug)} />)}</Group>}
      <Group title="Availability"><Check label="In stock only" checked={sp.get('stock') === '1'} onChange={() => set({ stock: sp.get('stock') === '1' ? null : '1' })} /></Group>
      <Group title="Discount">{DISCOUNTS.map((d) => <Check radio key={d} label={`${d}% and above`} checked={sp.get('discount') === String(d)} onChange={() => set({ discount: sp.get('discount') === String(d) ? null : String(d) })} />)}</Group>
    </div>
  );
}

export function SortSelect() {
  const { sp, set } = useParams2();
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="sort" className="hidden text-[11px] uppercase tracking-[0.16em] text-ink-500 sm:block">Sort by</label>
      <select id="sort" value={sp.get('sort') ?? 'featured'} onChange={(e) => set({ sort: e.target.value === 'featured' ? null : e.target.value })} className="field !w-auto min-w-[150px] !py-2.5 !pr-8 text-[13px]">
        {SORTS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
      </select>
    </div>
  );
}

export function MobileFilterButton({ categories, collections, hide, total }: { categories: Category[]; collections: Collection[]; hide?: string[]; total: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn-outline btn-sm lg:hidden"><SlidersHorizontal size={15} /> Filters</button>
      <Overlay open={open} onClose={() => setOpen(false)} side="bottom" title="Filters">
        <div className="px-5 pb-28"><FilterPanel categories={categories} collections={collections} hide={hide} /></div>
        <div className="absolute inset-x-0 bottom-0 border-t border-gold/30 bg-ivory-50 p-4"><button type="button" className="btn-primary w-full" onClick={() => setOpen(false)}>Show {total} piece{total === 1 ? '' : 's'}</button></div>
      </Overlay>
    </>
  );
}

export function ActiveChips({ categories, collections }: { categories: Category[]; collections: Collection[] }) {
  const { sp, set, list, toggleList } = useParams2();
  const chips: { key: string; label: string; remove: () => void }[] = [];
  const q = sp.get('q');
  if (q) chips.push({ key: 'q', label: `“${q}”`, remove: () => set({ q: null }) });
  list('category').forEach((s) => chips.push({ key: `c${s}`, label: categories.find((c) => c.slug === s)?.name ?? s, remove: () => toggleList('category', s) }));
  list('collection').forEach((s) => chips.push({ key: `o${s}`, label: collections.find((c) => c.slug === s)?.name ?? s, remove: () => toggleList('collection', s) }));
  list('gender').forEach((g) => chips.push({ key: `g${g}`, label: g[0].toUpperCase() + g.slice(1), remove: () => toggleList('gender', g) }));
  if (sp.get('min') || sp.get('max')) chips.push({ key: 'p', label: `₹${sp.get('min') || 0} – ${sp.get('max') ? '₹' + sp.get('max') : 'any'}`, remove: () => set({ min: null, max: null }) });
  if (sp.get('stock')) chips.push({ key: 's', label: 'In stock', remove: () => set({ stock: null }) });
  if (sp.get('discount')) chips.push({ key: 'd', label: `${sp.get('discount')}%+ off`, remove: () => set({ discount: null }) });
  if (!chips.length) return null;
  return (
    <ul className="mb-6 flex flex-wrap gap-2" aria-label="Active filters">
      {chips.map((c) => <li key={c.key}><button type="button" onClick={c.remove} className={cn('flex min-h-[34px] items-center gap-2 border border-gold/50 bg-white px-3 text-xs text-ink hover:border-danger hover:text-danger')} aria-label={`Remove filter ${c.label}`}>{c.label}<X size={13} /></button></li>)}
    </ul>
  );
}
