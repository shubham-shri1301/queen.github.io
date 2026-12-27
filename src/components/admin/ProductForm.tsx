'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Film, ImagePlus, Library, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { uploadMedia } from '@/lib/upload';
import type { Category, Collection, Product } from '@/lib/types';
import { errMsg, isVideoUrl, slugify } from '@/lib/utils';
import { Field, ImgThumb, Spinner, Switch, useReorder } from './ui';
import { ImageField } from './ImageField';
import { MediaPicker } from './MediaPicker';
import { publishChanges } from './hooks';
import { useToast } from './AdminToast';

type MediaRow = { key: string; url: string; type: 'image' | 'video'; file?: File };
type Form = {
  name: string; slug: string; sku: string; category_id: string; subcategory: string; collection_id: string; gender: string; description: string;
  price: string; original_price: string; stock: string; low_stock_threshold: string; material: string; weight: string; size: string; colour: string; finish: string; care: string;
  tags: string[]; is_featured: boolean; is_bestseller: boolean; is_new_arrival: boolean; is_active: boolean;
  seo_title: string; seo_description: string; seo_keywords: string; og_image: string;
};
const empty: Form = {
  name: '', slug: '', sku: '', category_id: '', subcategory: '', collection_id: '', gender: 'women', description: '', price: '', original_price: '', stock: '0', low_stock_threshold: '5',
  material: '', weight: '', size: '', colour: '', finish: '', care: 'Store in a dry pouch. Avoid contact with perfume, water and chemicals. Wipe gently with a soft cloth after wear.',
  tags: [], is_featured: false, is_bestseller: false, is_new_arrival: false, is_active: true, seo_title: '', seo_description: '', seo_keywords: '', og_image: '',
};

const fromProduct = (p: Product): Form => ({
  name: p.name, slug: p.slug, sku: p.sku, category_id: p.category_id ?? '', subcategory: p.subcategory ?? '', collection_id: p.collection_id ?? '', gender: p.gender, description: p.description ?? '',
  price: String(p.price), original_price: p.original_price == null ? '' : String(p.original_price), stock: String(p.stock), low_stock_threshold: String(p.low_stock_threshold),
  material: p.material ?? '', weight: p.weight ?? '', size: p.size ?? '', colour: p.colour ?? '', finish: p.finish ?? '', care: p.care ?? '', tags: p.tags ?? [],
  is_featured: p.is_featured, is_bestseller: p.is_bestseller, is_new_arrival: p.is_new_arrival, is_active: p.is_active,
  seo_title: p.seo_title ?? '', seo_description: p.seo_description ?? '', seo_keywords: p.seo_keywords ?? '', og_image: p.og_image ?? '',
});

export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const toast = useToast();
  const sb = useMemo(() => createClient(), []);
  const [f, setF] = useState<Form>(product ? fromProduct(product) : empty);
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [media, setMedia] = useState<MediaRow[]>(() =>
    [...(product?.product_media ?? [])].sort((a, b) => a.sort_order - b.sort_order).map((m) => ({ key: m.id, url: m.url, type: m.media_type })));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [pick, setPick] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [cats, setCats] = useState<Category[]>([]);
  const [cols, setCols] = useState<Collection[]>([]);
  const imgRef = useRef<HTMLInputElement>(null);
  const vidRef = useRef<HTMLInputElement>(null);
  const reorder = useReorder(media, setMedia);

  useEffect(() => {
    Promise.all([sb.from('categories').select('*').order('sort_order'), sb.from('collections').select('*').order('sort_order')]).then(([c, co]) => {
      setCats((c.data ?? []) as Category[]); setCols((co.data ?? []) as Collection[]);
    });
  }, [sb]);
  // free local previews on unmount
  const mediaRef = useRef(media); mediaRef.current = media;
  useEffect(() => () => mediaRef.current.forEach((m) => m.file && URL.revokeObjectURL(m.url)), []);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((cur) => ({ ...cur, [k]: v }));
  const price = Number(f.price), orig = Number(f.original_price);
  const discount = f.original_price && orig > price && price >= 0 ? Math.round(((orig - price) / orig) * 100) : 0;

  function addFiles(list: FileList | null, type: 'image' | 'video') {
    if (!list) return;
    const rows: MediaRow[] = [];
    Array.from(list).forEach((file) => {
      if (!file.type.startsWith(type + '/')) { toast(`${file.name} is not a${type === 'image' ? 'n image' : ' video'}`, 'error'); return; }
      rows.push({ key: `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, url: URL.createObjectURL(file), type, file });
    });
    setMedia((m) => [...m, ...rows]);
    if (imgRef.current) imgRef.current.value = ''; if (vidRef.current) vidRef.current.value = '';
  }
  function removeMedia(k: string) { setMedia((m) => { const x = m.find((r) => r.key === k); if (x?.file) URL.revokeObjectURL(x.url); return m.filter((r) => r.key !== k); }); }

  function addTag(raw: string) {
    const tags = raw.split(',').map((t) => t.trim().toLowerCase()).filter((t) => t && !f.tags.includes(t));
    if (tags.length) set('tags', [...f.tags, ...tags]);
    setTagInput('');
  }

  function validate() {
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = 'Name is required';
    if (!f.slug.trim()) e.slug = 'Slug is required'; else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.slug)) e.slug = 'Use lowercase letters, numbers and hyphens';
    if (!f.sku.trim()) e.sku = 'SKU is required';
    if (f.price === '' || isNaN(price) || price < 0) e.price = 'Enter a valid price';
    if (f.original_price !== '' && (isNaN(orig) || orig < 0)) e.original_price = 'Enter a valid amount';
    else if (f.original_price !== '' && orig < price) e.original_price = 'Original price should be higher than the selling price';
    if (!/^\d+$/.test(f.stock)) e.stock = 'Whole number, 0 or more';
    if (!/^\d+$/.test(f.low_stock_threshold)) e.low_stock_threshold = 'Whole number';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function save() {
    if (!validate()) { toast('Please fix the highlighted fields', 'error'); return; }
    setSaving(true);
    try {
      // 1. upload pending files
      const finalMedia: { url: string; type: 'image' | 'video' }[] = [];
      for (const m of media) {
        if (m.file) { const up = await uploadMedia(m.file, 'products'); finalMedia.push({ url: up.url, type: m.type }); } else finalMedia.push({ url: m.url, type: m.type });
      }
      // 2. product row
      const payload = {
        name: f.name.trim(), slug: f.slug.trim(), sku: f.sku.trim(), category_id: f.category_id || null, subcategory: f.subcategory.trim() || null, collection_id: f.collection_id || null,
        gender: f.gender, description: f.description.trim() || null, price, original_price: f.original_price === '' ? null : orig, stock: Number(f.stock), low_stock_threshold: Number(f.low_stock_threshold),
        material: f.material.trim() || null, weight: f.weight.trim() || null, size: f.size.trim() || null, colour: f.colour.trim() || null, finish: f.finish.trim() || null, care: f.care.trim() || null,
        tags: f.tags, is_featured: f.is_featured, is_bestseller: f.is_bestseller, is_new_arrival: f.is_new_arrival, is_active: f.is_active,
        seo_title: f.seo_title.trim() || null, seo_description: f.seo_description.trim() || null, seo_keywords: f.seo_keywords.trim() || null, og_image: f.og_image || null,
      };
      let id = product?.id;
      if (id) {
        const { error } = await sb.from('products').update(payload).eq('id', id); if (error) throw error;
      } else {
        const { data, error } = await sb.from('products').insert(payload).select('id').single(); if (error) throw error;
        id = data.id as string;
      }
      // 3. replace media rows
      await sb.from('product_media').delete().eq('product_id', id);
      if (finalMedia.length) {
        const { error } = await sb.from('product_media').insert(finalMedia.map((m, i) => ({ product_id: id, url: m.url, media_type: m.type, sort_order: i })));
        if (error) throw error;
      }
      await publishChanges();
      toast(product ? 'Product saved' : 'Product created');
      router.push('/admin/products'); router.refresh();
    } catch (e) {
      const msg = errMsg(e);
      if (/duplicate key|unique/i.test(msg)) {
        if (/slug/i.test(msg)) setErrors((x) => ({ ...x, slug: 'Another product already uses this slug' }));
        else if (/sku/i.test(msg)) setErrors((x) => ({ ...x, sku: 'Another product already uses this SKU' }));
        toast('Slug or SKU already exists', 'error');
      } else toast(msg, 'error');
      setSaving(false);
    }
  }

  const section = 'a-card space-y-4 p-5';
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} noValidate className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/products" className="mb-1 inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink"><ArrowLeft size={14} />Products</Link>
          <h1 className="font-serif text-3xl">{product ? 'Edit product' : 'Add product'}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/products" className="a-btn">Cancel</Link>
          <button className="a-btn-primary" disabled={saving}>{saving && <Spinner />}{product ? 'Save changes' : 'Create product'}</button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <section className={section}>
            <h2 className="font-serif text-xl">Basics</h2>
            <Field label="Product name *" error={errors.name}>
              <input className="a-input" value={f.name} onChange={(e) => { set('name', e.target.value); if (!slugTouched) set('slug', slugify(e.target.value)); }} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Slug (URL) *" error={errors.slug} hint={`/product/${f.slug || '…'}`}><input className="a-input" value={f.slug} onChange={(e) => { setSlugTouched(true); set('slug', slugify(e.target.value)); }} /></Field>
              <Field label="SKU *" error={errors.sku}><input className="a-input" value={f.sku} onChange={(e) => set('sku', e.target.value)} /></Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category"><select className="a-input" value={f.category_id} onChange={(e) => set('category_id', e.target.value)}><option value="">— None —</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
              <Field label="Subcategory"><input className="a-input" value={f.subcategory} onChange={(e) => set('subcategory', e.target.value)} placeholder="e.g. Choker, Jhumka" /></Field>
              <Field label="Collection / style"><select className="a-input" value={f.collection_id} onChange={(e) => set('collection_id', e.target.value)}><option value="">— None —</option>{cols.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
              <Field label="Gender"><select className="a-input" value={f.gender} onChange={(e) => set('gender', e.target.value)}><option value="women">Women</option><option value="men">Men</option><option value="unisex">Unisex</option></select></Field>
            </div>
            <Field label="Description"><textarea className="a-input min-h-[120px]" value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
            <div>
              <span className="a-label">Tags (used by search)</span>
              <div className="flex flex-wrap gap-1.5 rounded-md border border-ink/15 bg-white p-2">
                {f.tags.map((t) => <span key={t} className="inline-flex items-center gap-1 rounded-full bg-gold/20 px-2.5 py-0.5 text-xs text-gold-700">{t}<button type="button" aria-label={`Remove tag ${t}`} onClick={() => set('tags', f.tags.filter((x) => x !== t))}><X size={12} /></button></span>)}
                <input className="min-w-[140px] flex-1 border-0 bg-transparent px-1 py-0.5 text-sm outline-none" placeholder="Type a tag, press Enter" value={tagInput} aria-label="Add tag"
                  onChange={(e) => (e.target.value.endsWith(',') ? addTag(e.target.value) : setTagInput(e.target.value))}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(tagInput); } if (e.key === 'Backspace' && !tagInput && f.tags.length) set('tags', f.tags.slice(0, -1)); }} onBlur={() => tagInput && addTag(tagInput)} />
              </div>
            </div>
          </section>

          <section className={section}>
            <div className="flex items-center justify-between"><h2 className="font-serif text-xl">Images & video</h2><span className="text-xs text-ink-400">First image is the main photo; second shows on hover</span></div>
            {media.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-ink/20 py-10 text-sm text-ink-500"><ImagePlus className="text-gold-600" />No media yet — add photos below.</div>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {media.map((m, i) => (
                  <li key={m.key} {...reorder.props(i)} className={`group relative cursor-grab overflow-hidden rounded-md border bg-white ${reorder.dragging === i ? 'opacity-40' : 'border-ink/10'}`}>
                    <div className="aspect-square bg-ivory-100">{m.type === 'video' || isVideoUrl(m.url) ? <video src={m.url} muted className="h-full w-full object-contain" /> : <ImgThumb src={m.url} className="h-full w-full bg-ivory-100 object-contain" />}</div>
                    {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-ink px-1.5 py-0.5 text-[10px] text-ivory">Main</span>}
                    {m.type === 'video' && <span className="absolute left-1.5 bottom-9 flex items-center gap-1 rounded bg-ink/80 px-1.5 py-0.5 text-[10px] text-ivory"><Film size={10} />Video</span>}
                    {m.file && <span className="absolute right-1.5 top-1.5 rounded bg-gold px-1.5 py-0.5 text-[10px] text-ink">Unsaved</span>}
                    <div className="flex items-center justify-between border-t border-ink/10 bg-white px-1 py-1">
                      <button type="button" className="rounded p-1 hover:bg-ivory-200 disabled:opacity-30" disabled={i === 0} onClick={() => reorder.move(i, i - 1)} aria-label="Move earlier"><ArrowLeft size={14} /></button>
                      <button type="button" className="rounded p-1 text-danger hover:bg-danger/10" onClick={() => removeMedia(m.key)} aria-label="Remove media"><Trash2 size={14} /></button>
                      <button type="button" className="rounded p-1 hover:bg-ivory-200 disabled:opacity-30" disabled={i === media.length - 1} onClick={() => reorder.move(i, i + 1)} aria-label="Move later"><ArrowRight size={14} /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap gap-2">
              <input ref={imgRef} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles(e.target.files, 'image')} />
              <input ref={vidRef} type="file" accept="video/mp4,video/webm" hidden onChange={(e) => addFiles(e.target.files, 'video')} />
              <button type="button" className="a-btn" onClick={() => imgRef.current?.click()}><Upload size={15} />Upload images</button>
              <button type="button" className="a-btn" onClick={() => vidRef.current?.click()}><Film size={15} />Upload video</button>
              <button type="button" className="a-btn" onClick={() => setPick(true)}><Library size={15} />Choose from library</button>
            </div>
            <p className="text-xs text-ink-400">Recommended size: 1200 x 1200 px (1:1). Images keep their original proportions. Drag tiles to reorder. Uploads are compressed to WebP automatically and are stored when you save.</p>
            <MediaPicker open={pick} onClose={() => setPick(false)} multiple kind="any" folder="products"
              onSelect={(urls, items) => setMedia((m) => [...m, ...urls.map((url, i) => ({ key: `lib-${Date.now()}-${i}`, url, type: (items[i]?.media_type ?? 'image') as 'image' | 'video' }))])} />
          </section>

          <section className={section}>
            <h2 className="font-serif text-xl">Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Material"><input className="a-input" value={f.material} onChange={(e) => set('material', e.target.value)} /></Field>
              <Field label="Weight"><input className="a-input" value={f.weight} onChange={(e) => set('weight', e.target.value)} placeholder="e.g. 12 g" /></Field>
              <Field label="Size"><input className="a-input" value={f.size} onChange={(e) => set('size', e.target.value)} placeholder="e.g. 18 in / Adjustable" /></Field>
              <Field label="Colour"><input className="a-input" value={f.colour} onChange={(e) => set('colour', e.target.value)} /></Field>
              <Field label="Finish"><input className="a-input" value={f.finish} onChange={(e) => set('finish', e.target.value)} placeholder="Polished, Matte…" /></Field>
            </div>
            <Field label="Care instructions"><textarea className="a-input min-h-[80px]" value={f.care} onChange={(e) => set('care', e.target.value)} /></Field>
          </section>

          <section className={section}>
            <h2 className="font-serif text-xl">Search engine listing (SEO)</h2>
            <Field label="SEO title" hint={`${f.seo_title.length}/60 characters`}><input className="a-input" value={f.seo_title} onChange={(e) => set('seo_title', e.target.value)} placeholder={f.name ? `${f.name} | Queen Jewellery` : ''} /></Field>
            <Field label="SEO description" hint={`${f.seo_description.length}/160 characters`}><textarea className="a-input min-h-[70px]" value={f.seo_description} onChange={(e) => set('seo_description', e.target.value)} /></Field>
            <Field label="SEO keywords" hint="Comma separated"><input className="a-input" value={f.seo_keywords} onChange={(e) => set('seo_keywords', e.target.value)} /></Field>
            <ImageField label="Open Graph image (social sharing)" value={f.og_image} onChange={(u) => set('og_image', u)} folder="seo" hint="Defaults to the main product photo" />
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          <section className={section}>
            <h2 className="font-serif text-xl">Pricing & stock</h2>
            <Field label="Selling price (₹) *" error={errors.price}><input className="a-input" inputMode="decimal" value={f.price} onChange={(e) => set('price', e.target.value)} /></Field>
            <Field label="Original price (₹)" error={errors.original_price} hint="Shown struck-through when higher than the selling price"><input className="a-input" inputMode="decimal" value={f.original_price} onChange={(e) => set('original_price', e.target.value)} /></Field>
            <div className="rounded-md bg-ivory-100 px-3 py-2 text-sm">Discount: <strong className={discount ? 'text-gold-700' : 'text-ink-400'}>{discount ? `${discount}% off` : 'none'}</strong> <span className="text-xs text-ink-400">(calculated)</span></div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Stock *" error={errors.stock}><input className="a-input" inputMode="numeric" value={f.stock} onChange={(e) => set('stock', e.target.value)} /></Field>
              <Field label="Low-stock alert at" error={errors.low_stock_threshold}><input className="a-input" inputMode="numeric" value={f.low_stock_threshold} onChange={(e) => set('low_stock_threshold', e.target.value)} /></Field>
            </div>
          </section>
          <section className={section}>
            <h2 className="font-serif text-xl">Visibility</h2>
            {([['is_active', 'Active (visible in store)'], ['is_featured', 'Featured product'], ['is_bestseller', 'Bestseller'], ['is_new_arrival', 'New arrival']] as const).map(([k, label]) => (
              <div key={k} className="flex items-center justify-between gap-3 text-sm"><span>{label}</span><Switch checked={f[k]} onChange={(v) => set(k, v)} label={label} /></div>
            ))}
          </section>
          <button className="a-btn-primary w-full" disabled={saving}>{saving && <Spinner />}{product ? 'Save changes' : 'Create product'}</button>
        </aside>
      </div>
    </form>
  );
}
