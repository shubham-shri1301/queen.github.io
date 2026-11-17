'use client';
import Link from 'next/link';
import { ArrowDown, ArrowUp, ChevronDown, ExternalLink, GripVertical, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { HomepageSection } from '@/lib/types';
import { cn, errMsg } from '@/lib/utils';
import { AdminError, Field, ImgThumb, PageHeader, Spinner, Switch, TableSkeleton, useReorder } from '@/components/admin/ui';
import { ImageField } from '@/components/admin/ImageField';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { CONTENT, RoleGuard } from '@/components/admin/RoleGuard';
import { publishChanges, useLoad } from '@/components/admin/hooks';
import { useToast } from '@/components/admin/AdminToast';

const DESCRIPTIONS: Record<string, string> = {
  hero: 'Full-width banner at the top of the homepage', categories: 'Horizontal category cards', new_arrivals: 'Newest products grid', featured_collection: 'Editorial split-screen block',
  styles: 'Visual style collections', bestsellers: 'Product carousel of bestsellers', featured_products: 'Handpicked featured products', promo_banner: 'Full-width promotional banners',
  instagram: 'Square image gallery', testimonials: 'Customer review carousel', trust: 'Four trust badges',
};
const LINKS: Record<string, { href: string; label: string }> = {
  categories: { href: '/admin/categories', label: 'Manage categories' }, styles: { href: '/admin/collections', label: 'Manage collections & styles' },
  new_arrivals: { href: '/admin/products', label: 'Mark products as “New arrival”' }, bestsellers: { href: '/admin/products', label: 'Mark products as “Bestseller”' },
  featured_products: { href: '/admin/products', label: 'Mark products as “Featured”' }, testimonials: { href: '/admin/reviews', label: 'Manage reviews' },
};
const HAS_LIMIT = ['new_arrivals', 'bestsellers', 'featured_products'];
const ICONS = ['gem', 'package', 'headset', 'shield', 'truck', 'heart', 'sparkles', 'award'];

export default function HomepageBuilder() { return <RoleGuard allow={CONTENT}><Builder /></RoleGuard>; }

function Builder() {
  const sb = createClient();
  const toast = useToast();
  const { data, setData, loading, error, reload } = useLoad(async () => {
    const { data, error } = await sb.from('homepage_sections').select('*').order('sort_order');
    if (error) throw new Error(error.message);
    return data as HomepageSection[];
  });
  const items = data ?? [];
  const [open, setOpen] = useState<string | null>(null);

  async function persistOrder(next: HomepageSection[]) {
    const prev = data; setData(next);
    const res = await Promise.all(next.map((s, i) => sb.from('homepage_sections').update({ sort_order: i + 1 }).eq('id', s.id)));
    const bad = res.find((r) => r.error);
    if (bad?.error) { toast(bad.error.message, 'error'); setData(prev); return; }
    await publishChanges(); toast('Section order saved');
  }
  const reorder = useReorder(items, persistOrder);

  async function toggle(s: HomepageSection, v: boolean) {
    const { error } = await sb.from('homepage_sections').update({ is_enabled: v }).eq('id', s.id);
    if (error) return toast(error.message, 'error');
    setData(items.map((x) => (x.id === s.id ? { ...x, is_enabled: v } : x))); await publishChanges(); toast(v ? 'Section enabled' : 'Section hidden');
  }
  function replace(s: HomepageSection) { setData(items.map((x) => (x.id === s.id ? s : x))); }

  return (
    <>
      <PageHeader title="Homepage builder" subtitle="Reorder, hide and edit every section of the homepage — no developer needed."
        actions={<Link href="/" target="_blank" className="a-btn"><ExternalLink size={15} />Preview homepage</Link>} />
      {loading && !data ? <TableSkeleton rows={8} cols={2} /> : error ? <AdminError message={error} onRetry={reload} /> : (
        <ul className="space-y-3">
          {items.map((s, i) => (
            <li key={s.id} {...reorder.props(i)} className={cn('a-card transition', reorder.dragging === i && 'opacity-40', !s.is_enabled && 'bg-ivory-100/60')}>
              <div className="flex items-center gap-3 p-3">
                <GripVertical size={18} className="hidden shrink-0 cursor-grab text-ink-300 sm:block" aria-hidden />
                <span className="w-6 text-center text-sm text-ink-300">{i + 1}</span>
                <button className="min-w-0 flex-1 text-left" onClick={() => setOpen(open === s.key ? null : s.key)} aria-expanded={open === s.key}>
                  <p className={cn('font-medium', !s.is_enabled && 'text-ink-400')}>{s.label}</p>
                  <p className="truncate text-xs text-ink-400">{DESCRIPTIONS[s.key] ?? s.key}</p>
                </button>
                <div className="flex items-center gap-1">
                  <button className="rounded border border-ink/15 p-1.5 disabled:opacity-30" disabled={i === 0} onClick={() => reorder.move(i, i - 1)} aria-label={`Move ${s.label} up`}><ArrowUp size={14} /></button>
                  <button className="rounded border border-ink/15 p-1.5 disabled:opacity-30" disabled={i === items.length - 1} onClick={() => reorder.move(i, i + 1)} aria-label={`Move ${s.label} down`}><ArrowDown size={14} /></button>
                </div>
                <Switch checked={s.is_enabled} onChange={(v) => toggle(s, v)} label={`${s.label} visible`} />
                <button className="a-btn !px-3" onClick={() => setOpen(open === s.key ? null : s.key)}>Edit<ChevronDown size={14} className={cn('transition', open === s.key && 'rotate-180')} /></button>
              </div>
              {open === s.key && <div className="border-t border-ink/10 p-4"><SectionEditor section={s} onSaved={replace} /></div>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type C = Record<string, any>;

function SectionEditor({ section, onSaved }: { section: HomepageSection; onSaved: (s: HomepageSection) => void }) {
  const sb = createClient();
  const toast = useToast();
  const [title, setTitle] = useState(section.title ?? '');
  const [subtitle, setSubtitle] = useState(section.subtitle ?? '');
  const [c, setC] = useState<C>(section.content ?? {});
  const [saving, setSaving] = useState(false);
  const k = section.key;
  const set = (key: string, v: unknown) => setC((cur) => ({ ...cur, [key]: v }));

  async function save() {
    if (k === 'hero' && !String(c.heading ?? '').trim()) return toast('Hero heading is required', 'error');
    setSaving(true);
    try {
      const patch = { title: title.trim() || null, subtitle: subtitle.trim() || null, content: c };
      const { error } = await sb.from('homepage_sections').update(patch).eq('id', section.id);
      if (error) throw error;
      onSaved({ ...section, ...patch }); await publishChanges(); toast(`${section.label} saved — live on the store`);
    } catch (e) { toast(errMsg(e), 'error'); } finally { setSaving(false); }
  }

  const showTitles = k !== 'hero' && k !== 'featured_collection' && k !== 'promo_banner' && k !== 'trust';
  return (
    <div className="space-y-5">
      {showTitles && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Section title"><input className="a-input" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Subtitle"><input className="a-input" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} /></Field>
        </div>
      )}
      {HAS_LIMIT.includes(k) && <Field label="Number of products to show" className="max-w-[200px]"><input type="number" min={2} max={24} className="a-input" value={c.limit ?? 8} onChange={(e) => set('limit', Math.max(2, Math.min(24, Number(e.target.value) || 8)))} /></Field>}
      {LINKS[k] && <Link href={LINKS[k].href} className="inline-flex text-sm text-gold-700 underline">{LINKS[k].label} →</Link>}

      {k === 'hero' && (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <ImageField label="Hero image" value={c.image_url} onChange={(u) => set('image_url', u)} folder="hero" aspect="aspect-video" hint="Wide, high-resolution image (1920×1080+)" />
            <ImageField label="Hero video (optional)" kind="video" value={c.video_url} onChange={(u) => set('video_url', u)} folder="hero" aspect="aspect-video" hint="MP4/WebM. Plays muted in a loop over the image." />
          </div>
          <Field label="Heading *"><input className="a-input" value={c.heading ?? ''} onChange={(e) => set('heading', e.target.value)} /></Field>
          <Field label="Subheading"><textarea className="a-input" rows={2} value={c.subheading ?? ''} onChange={(e) => set('subheading', e.target.value)} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Primary button label"><input className="a-input" value={c.primary_label ?? ''} onChange={(e) => set('primary_label', e.target.value)} /></Field>
            <Field label="Primary button link"><input className="a-input" value={c.primary_href ?? ''} onChange={(e) => set('primary_href', e.target.value)} placeholder="/shop" /></Field>
            <Field label="Secondary button label"><input className="a-input" value={c.secondary_label ?? ''} onChange={(e) => set('secondary_label', e.target.value)} /></Field>
            <Field label="Secondary button link"><input className="a-input" value={c.secondary_href ?? ''} onChange={(e) => set('secondary_href', e.target.value)} placeholder="/new-arrivals" /></Field>
          </div>
          <Field label={`Dark overlay: ${c.overlay ?? 35}%`} hint="Improves text readability on bright images"><input type="range" min={0} max={80} value={c.overlay ?? 35} onChange={(e) => set('overlay', Number(e.target.value))} className="w-full accent-[#A98543]" /></Field>
        </>
      )}

      {k === 'featured_collection' && (
        <>
          <ImageField label="Lifestyle image" value={c.image_url} onChange={(u) => set('image_url', u)} folder="featured" hint="Portrait works best" aspect="aspect-[4/5]" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Small heading above"><input className="a-input" value={c.eyebrow ?? ''} onChange={(e) => set('eyebrow', e.target.value)} /></Field>
            <Field label="Heading"><input className="a-input" value={c.heading ?? ''} onChange={(e) => set('heading', e.target.value)} /></Field>
          </div>
          <Field label="Description"><textarea className="a-input" rows={3} value={c.body ?? ''} onChange={(e) => set('body', e.target.value)} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Button label"><input className="a-input" value={c.cta_label ?? ''} onChange={(e) => set('cta_label', e.target.value)} /></Field>
            <Field label="Button link"><input className="a-input" value={c.cta_href ?? ''} onChange={(e) => set('cta_href', e.target.value)} placeholder="/collections" /></Field>
          </div>
          <div className="flex items-center gap-3 text-sm"><Switch checked={!!c.reverse} onChange={(v) => set('reverse', v)} label="Image on the right" />Show image on the right</div>
        </>
      )}

      {k === 'promo_banner' && (
        <ListEditor<C> items={c.banners ?? []} onChange={(v) => set('banners', v)} addLabel="Add banner" make={() => ({ id: `b${Date.now()}`, enabled: true, image_url: '', heading: 'NEW BANNER', body: '', cta_label: 'SHOP NOW', cta_href: '/shop' })}
          title={(b, i) => b.heading || `Banner ${i + 1}`}>
          {(b, upd) => (
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-sm"><Switch checked={b.enabled !== false} onChange={(v) => upd({ ...b, enabled: v })} label="Banner enabled" />Enabled</div>
              <ImageField label="Banner image" value={b.image_url} onChange={(u) => upd({ ...b, image_url: u })} folder="banners" aspect="aspect-[3/1]" hint="Wide image, about 1920×640" />
              <Field label="Heading"><input className="a-input" value={b.heading ?? ''} onChange={(e) => upd({ ...b, heading: e.target.value })} /></Field>
              <Field label="Text"><textarea className="a-input" rows={2} value={b.body ?? ''} onChange={(e) => upd({ ...b, body: e.target.value })} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Button label"><input className="a-input" value={b.cta_label ?? ''} onChange={(e) => upd({ ...b, cta_label: e.target.value })} /></Field>
                <Field label="Button link"><input className="a-input" value={b.cta_href ?? ''} onChange={(e) => upd({ ...b, cta_href: e.target.value })} /></Field>
              </div>
            </div>
          )}
        </ListEditor>
      )}

      {k === 'instagram' && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Instagram handle"><input className="a-input" value={c.handle ?? ''} onChange={(e) => set('handle', e.target.value)} placeholder="@yourbrand" /></Field>
            <Field label="Profile link (Follow us)"><input className="a-input" value={c.url ?? ''} onChange={(e) => set('url', e.target.value)} placeholder="https://instagram.com/…" /></Field>
          </div>
          <InstagramImages images={c.images ?? []} onChange={(v) => set('images', v)} />
        </>
      )}

      {k === 'trust' && (
        <ListEditor<C> items={c.items ?? []} onChange={(v) => set('items', v)} addLabel="Add badge" max={6} make={() => ({ icon: 'gem', title: 'New badge', text: '' })} title={(b, i) => b.title || `Badge ${i + 1}`}>
          {(b, upd) => (
            <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
              <Field label="Icon"><select className="a-input" value={b.icon} onChange={(e) => upd({ ...b, icon: e.target.value })}>{ICONS.map((i) => <option key={i}>{i}</option>)}</select></Field>
              <Field label="Title"><input className="a-input" value={b.title ?? ''} onChange={(e) => upd({ ...b, title: e.target.value })} /></Field>
              <Field label="Text" className="sm:col-span-2"><textarea className="a-input" rows={2} value={b.text ?? ''} onChange={(e) => upd({ ...b, text: e.target.value })} /></Field>
            </div>
          )}
        </ListEditor>
      )}

      <div className="flex justify-end"><button className="a-btn-primary" onClick={save} disabled={saving}>{saving && <Spinner />}Save {section.label.toLowerCase()}</button></div>
    </div>
  );
}

/** Reorderable list of editable cards with add / remove. */
function ListEditor<T>({ items, onChange, make, title, children, addLabel, max = 10 }: {
  items: T[]; onChange: (v: T[]) => void; make: () => T; title: (item: T, i: number) => string; children: (item: T, update: (n: T) => void) => React.ReactNode; addLabel: string; max?: number;
}) {
  const r = useReorder(items, onChange);
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} {...r.props(i)} className={cn('rounded-md border border-ink/10 bg-ivory-50 p-3', r.dragging === i && 'opacity-40')}>
          <div className="mb-3 flex items-center gap-2">
            <GripVertical size={16} className="cursor-grab text-ink-300" aria-hidden />
            <span className="flex-1 truncate text-sm font-medium">{title(it, i)}</span>
            <button type="button" className="rounded border border-ink/15 p-1 disabled:opacity-30" disabled={i === 0} onClick={() => r.move(i, i - 1)} aria-label="Move up"><ArrowUp size={14} /></button>
            <button type="button" className="rounded border border-ink/15 p-1 disabled:opacity-30" disabled={i === items.length - 1} onClick={() => r.move(i, i + 1)} aria-label="Move down"><ArrowDown size={14} /></button>
            <button type="button" className="rounded border border-danger/30 p-1 text-danger" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 size={14} /></button>
          </div>
          {children(it, (n) => onChange(items.map((x, j) => (j === i ? n : x))))}
        </div>
      ))}
      {items.length < max && <button type="button" className="a-btn" onClick={() => onChange([...items, make()])}><Plus size={15} />{addLabel}</button>}
    </div>
  );
}

function InstagramImages({ images, onChange }: { images: { url: string }[]; onChange: (v: { url: string }[]) => void }) {
  const [pick, setPick] = useState<number | 'new' | null>(null);
  const r = useReorder(images, onChange);
  return (
    <div>
      <span className="a-label">Gallery images ({images.length}) — 6 to 8 recommended</span>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {images.map((im, i) => (
          <li key={i} {...r.props(i)} className={cn('overflow-hidden rounded-md border border-ink/10 bg-white', r.dragging === i && 'opacity-40')}>
            <button type="button" className="block aspect-square w-full" onClick={() => setPick(i)} aria-label={`Replace image ${i + 1}`}><ImgThumb src={im.url} className="h-full w-full" /></button>
            <div className="flex justify-between px-1 py-0.5">
              <button type="button" className="p-1 disabled:opacity-30" disabled={i === 0} onClick={() => r.move(i, i - 1)} aria-label="Move earlier"><ArrowUp size={12} className="-rotate-90" /></button>
              <button type="button" className="p-1 text-danger" onClick={() => onChange(images.filter((_, j) => j !== i))} aria-label="Remove image"><Trash2 size={12} /></button>
              <button type="button" className="p-1 disabled:opacity-30" disabled={i === images.length - 1} onClick={() => r.move(i, i + 1)} aria-label="Move later"><ArrowDown size={12} className="-rotate-90" /></button>
            </div>
          </li>
        ))}
        {images.length < 12 && <li><button type="button" onClick={() => setPick('new')} className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed border-ink/25 text-xs text-ink-500 hover:border-gold-600"><Plus size={18} />Add</button></li>}
      </ul>
      <MediaPicker open={pick !== null} onClose={() => setPick(null)} multiple={pick === 'new'} folder="instagram"
        onSelect={(urls) => { if (pick === 'new') onChange([...images, ...urls.map((url) => ({ url }))]); else if (typeof pick === 'number') onChange(images.map((x, j) => (j === pick ? { url: urls[0] } : x))); }} />
    </div>
  );
}
