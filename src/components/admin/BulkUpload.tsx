'use client';
import { FileUp, Download, CheckCircle2, XCircle } from 'lucide-react';
import { useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { slugify, errMsg } from '@/lib/utils';
import { downloadFile, parseCSV, toCSV } from './csv';
import { AdminModal, Spinner } from './ui';
import { publishChanges } from './hooks';
import { useToast } from './AdminToast';

export const PRODUCT_CSV_COLUMNS = ['name', 'sku', 'category_slug', 'subcategory', 'collection_slug', 'gender', 'description', 'price', 'original_price', 'stock', 'material', 'weight', 'size', 'colour', 'finish', 'tags', 'image_urls', 'is_featured', 'is_bestseller', 'is_new_arrival', 'is_active'];

type Row = { n: number; data: Record<string, string>; errors: string[]; status?: 'ok' | 'error'; message?: string };
const bool = (v: string | undefined, d = false) => (v == null || v.trim() === '' ? d : /^(1|true|yes|y)$/i.test(v.trim()));

export function downloadTemplate() {
  downloadFile('products-template.csv', toCSV([
    PRODUCT_CSV_COLUMNS,
    ['Sample Gold Necklace', 'AN-NK-900', 'necklace', 'Pendant', 'everyday-elegance', 'women', 'A graceful everyday pendant.', 4999, 6499, 25, 'Brass, gold plated', '12 g', '18 in', 'Gold', 'Polished', 'pendant|gold necklace|everyday', 'https://example.com/photo-1.jpg|https://example.com/photo-2.jpg', 'false', 'true', 'true', 'true'],
  ]));
}

export function BulkUpload({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const ref = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [cats, setCats] = useState<Map<string, string>>(new Map());
  const [cols, setCols] = useState<Map<string, string>>(new Map());
  const [done, setDone] = useState(false);

  async function onFile(f: File | undefined) {
    if (!f) return;
    setDone(false); setFileName(f.name);
    const sb = createClient();
    const [{ data: c }, { data: co }] = await Promise.all([sb.from('categories').select('id,slug'), sb.from('collections').select('id,slug')]);
    const cm = new Map((c ?? []).map((x: { id: string; slug: string }) => [x.slug, x.id])); const com = new Map((co ?? []).map((x: { id: string; slug: string }) => [x.slug, x.id]));
    setCats(cm); setCols(com);
    const table = parseCSV(await f.text());
    if (table.length < 2) { toast('The file has no data rows', 'error'); setRows([]); return; }
    const head = table[0].map((h) => h.trim().toLowerCase());
    const seenSku = new Set<string>();
    setRows(table.slice(1).map((r, i) => {
      const data: Record<string, string> = {};
      head.forEach((h, j) => { data[h] = (r[j] ?? '').trim(); });
      const errors: string[] = [];
      if (!data.name) errors.push('name is required');
      if (!data.sku) errors.push('sku is required'); else if (seenSku.has(data.sku.toLowerCase())) errors.push('duplicate sku in file'); else seenSku.add(data.sku.toLowerCase());
      if (data.price === '' || isNaN(Number(data.price)) || Number(data.price) < 0) errors.push('price must be a number');
      if (data.original_price && isNaN(Number(data.original_price))) errors.push('original_price must be a number');
      if (data.stock && (!/^\d+$/.test(data.stock))) errors.push('stock must be a whole number');
      if (data.gender && !['women', 'men', 'unisex'].includes(data.gender.toLowerCase())) errors.push('gender must be women, men or unisex');
      if (data.category_slug && !cm.has(data.category_slug)) errors.push(`unknown category "${data.category_slug}"`);
      if (data.collection_slug && !com.has(data.collection_slug)) errors.push(`unknown collection "${data.collection_slug}"`);
      return { n: i + 2, data, errors };
    }));
  }

  async function run() {
    const valid = rows.filter((r) => !r.errors.length);
    if (!valid.length) return;
    setBusy(true); setProgress(0);
    const sb = createClient();
    const { data: existing } = await sb.from('products').select('id,sku,slug');
    const bySku = new Map((existing ?? []).map((p: { id: string; sku: string }) => [p.sku.toLowerCase(), p.id]));
    const slugs = new Set((existing ?? []).map((p: { slug: string }) => p.slug));
    const next = [...rows];
    let ok = 0;
    for (let i = 0; i < valid.length; i++) {
      const r = valid[i]; const d = r.data;
      const idx = next.findIndex((x) => x.n === r.n);
      try {
        const id = bySku.get(d.sku.toLowerCase());
        const payload: Record<string, unknown> = {
          name: d.name, sku: d.sku, category_id: d.category_slug ? cats.get(d.category_slug) : null, subcategory: d.subcategory || null,
          collection_id: d.collection_slug ? cols.get(d.collection_slug) : null, gender: (d.gender || 'women').toLowerCase(), description: d.description || null,
          price: Number(d.price), original_price: d.original_price ? Number(d.original_price) : null, stock: d.stock ? Number(d.stock) : 0,
          material: d.material || null, weight: d.weight || null, size: d.size || null, colour: d.colour || null, finish: d.finish || null,
          tags: d.tags ? d.tags.split('|').map((t) => t.trim()).filter(Boolean) : [],
          is_featured: bool(d.is_featured), is_bestseller: bool(d.is_bestseller), is_new_arrival: bool(d.is_new_arrival), is_active: bool(d.is_active, true),
        };
        let pid = id;
        if (id) {
          const { error } = await sb.from('products').update(payload).eq('id', id); if (error) throw error;
        } else {
          let slug = slugify(d.name) || slugify(d.sku); let k = 2; const base = slug;
          while (slugs.has(slug)) slug = `${base}-${k++}`;
          slugs.add(slug);
          const { data: ins, error } = await sb.from('products').insert({ ...payload, slug }).select('id').single(); if (error) throw error;
          pid = ins.id; bySku.set(d.sku.toLowerCase(), pid!);
        }
        const urls = (d.image_urls || '').split('|').map((u) => u.trim()).filter(Boolean);
        if (urls.length && pid) {
          await sb.from('product_media').delete().eq('product_id', pid);
          const { error } = await sb.from('product_media').insert(urls.map((url, k) => ({ product_id: pid, url, sort_order: k, media_type: /\.(mp4|webm|mov)(\?|$)/i.test(url) ? 'video' : 'image' })));
          if (error) throw error;
        }
        next[idx] = { ...next[idx], status: 'ok', message: id ? 'Updated' : 'Created' }; ok++;
      } catch (e) {
        next[idx] = { ...next[idx], status: 'error', message: errMsg(e) };
      }
      setRows([...next]); setProgress(Math.round(((i + 1) / valid.length) * 100));
    }
    setBusy(false); setDone(true);
    await publishChanges();
    toast(`${ok} of ${valid.length} products imported`, ok === valid.length ? 'success' : 'error');
    if (ok) onDone();
  }

  const invalid = rows.filter((r) => r.errors.length).length;
  return (
    <AdminModal open={open} onClose={() => !busy && onClose()} title="Bulk upload products" wide>
      <div className="space-y-4 p-5">
        <p className="text-sm text-ink-500">Upload a CSV to create or update products. Rows are matched by <strong>SKU</strong> — existing SKUs are updated. Use “|” to separate tags and image URLs (upload images in the Media library first, then paste their URLs).</p>
        <div className="flex flex-wrap gap-2">
          <button className="a-btn" onClick={downloadTemplate}><Download size={15} />Download template</button>
          <input ref={ref} type="file" accept=".csv,text/csv" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          <button className="a-btn-primary" onClick={() => ref.current?.click()} disabled={busy}><FileUp size={15} />{fileName ? 'Choose another file' : 'Choose CSV file'}</button>
          {fileName && <span className="self-center text-sm text-ink-500">{fileName}</span>}
        </div>
        {rows.length > 0 && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>{rows.length} rows · <span className="text-success">{rows.length - invalid} valid</span>{invalid > 0 && <> · <span className="text-danger">{invalid} with errors (skipped)</span></>}</span>
              {busy && <span className="flex items-center gap-2 text-ink-500"><Spinner />{progress}%</span>}
            </div>
            <div className="max-h-72 overflow-auto rounded border border-ink/10">
              <table className="w-full min-w-[520px] text-sm">
                <thead className="sticky top-0 bg-ivory-100"><tr><th className="a-th">Row</th><th className="a-th">Name</th><th className="a-th">SKU</th><th className="a-th">Price</th><th className="a-th">Result</th></tr></thead>
                <tbody className="divide-y divide-ink/5">
                  {rows.map((r) => (
                    <tr key={r.n}>
                      <td className="px-4 py-2 text-ink-400">{r.n}</td><td className="px-4 py-2">{r.data.name}</td><td className="px-4 py-2">{r.data.sku}</td><td className="px-4 py-2">{r.data.price}</td>
                      <td className="px-4 py-2">
                        {r.errors.length ? <span className="flex items-start gap-1 text-danger"><XCircle size={14} className="mt-0.5 shrink-0" />{r.errors.join('; ')}</span>
                          : r.status === 'ok' ? <span className="flex items-center gap-1 text-success"><CheckCircle2 size={14} />{r.message}</span>
                          : r.status === 'error' ? <span className="flex items-start gap-1 text-danger"><XCircle size={14} className="mt-0.5 shrink-0" />{r.message}</span>
                          : <span className="text-ink-400">Ready</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <div className="flex justify-end gap-2">
          <button className="a-btn" onClick={onClose} disabled={busy}>{done ? 'Close' : 'Cancel'}</button>
          {!done && <button className="a-btn-primary" disabled={busy || rows.length - invalid === 0} onClick={run}>{busy && <Spinner />}Import {rows.length - invalid || ''} products</button>}
        </div>
      </div>
    </AdminModal>
  );
}
