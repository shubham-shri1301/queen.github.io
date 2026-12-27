'use client';
import { Copy, Film, FolderInput, ImagePlus, Search, Trash2, UploadCloud } from 'lucide-react';
import { useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { deleteMedia, formatBytes, uploadMedia } from '@/lib/upload';
import type { Category, HomepageSection, MediaItem } from '@/lib/types';
import { errMsg, formatDate } from '@/lib/utils';
import { AdminEmpty, AdminError, AdminModal, ConfirmDialog, Field, ImgThumb, PageHeader, Spinner } from '@/components/admin/ui';
import { CONTENT, RoleGuard } from '@/components/admin/RoleGuard';
import { publishChanges, useLoad } from '@/components/admin/hooks';
import { useToast } from '@/components/admin/AdminToast';

export default function MediaPage() { return <RoleGuard allow={CONTENT}><Inner /></RoleGuard>; }

function Inner() {
  const sb = createClient();
  const toast = useToast();
  const { data, setData, loading, error, reload } = useLoad(async () => {
    const { data, error } = await sb.from('media').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data as MediaItem[];
  });
  const items = data ?? [];
  const [q, setQ] = useState('');
  const [folder, setFolder] = useState('');
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [drag, setDrag] = useState(false);
  const [sel, setSel] = useState<MediaItem | null>(null);
  const [del, setDel] = useState<MediaItem | null>(null);
  const [form, setForm] = useState({ name: '', alt: '', folder: '' });
  const [cats, setCats] = useState<Category[]>([]);
  const [catId, setCatId] = useState('');
  const [saving, setSaving] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  const folders = [...new Set(items.map((i) => i.folder))].sort();
  const shown = items.filter((i) => (!folder || i.folder === folder) && (!q.trim() || `${i.name} ${i.alt ?? ''}`.toLowerCase().includes(q.toLowerCase())));

  async function upload(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/') || f.type.startsWith('video/'));
    if (!list.length) return toast('Choose image or video files', 'error');
    setBusy({ done: 0, total: list.length });
    const added: MediaItem[] = [];
    for (const f of list) {
      try { added.push(await uploadMedia(f, folder || 'general')); } catch (e) { toast(`${f.name}: ${errMsg(e)}`, 'error'); }
      setBusy((b) => (b ? { ...b, done: b.done + 1 } : b));
    }
    setBusy(null);
    if (ref.current) ref.current.value = '';
    if (added.length) { setData([...added, ...items]); toast(`${added.length} file${added.length > 1 ? 's' : ''} uploaded & optimised`); }
  }

  function open(m: MediaItem) {
    setSel(m); setForm({ name: m.name, alt: m.alt ?? '', folder: m.folder }); setCatId('');
    if (!cats.length) sb.from('categories').select('*').order('sort_order').then(({ data }) => setCats((data ?? []) as Category[]));
  }

  async function saveMeta() {
    if (!sel) return;
    setSaving(true);
    const patch = { name: form.name.trim() || sel.name, alt: form.alt.trim() || null, folder: form.folder.trim().toLowerCase().replace(/[^a-z0-9-_]+/g, '-') || 'general' };
    const { error } = await sb.from('media').update(patch).eq('id', sel.id);
    setSaving(false);
    if (error) return toast(error.message, 'error');
    const next = { ...sel, ...patch }; setSel(next); setData(items.map((x) => (x.id === sel.id ? next : x))); toast('Saved');
  }

  async function remove() {
    if (!del) return;
    try { await deleteMedia(del); setData(items.filter((x) => x.id !== del.id)); if (sel?.id === del.id) setSel(null); toast('File deleted'); }
    catch (e) { toast(errMsg(e), 'error'); }
    setDel(null);
  }

  async function homepage(update: (s: HomepageSection) => Record<string, unknown>, key: string, ok: string) {
    if (!sel) return;
    const { data: s, error } = await sb.from('homepage_sections').select('*').eq('key', key).maybeSingle();
    if (error || !s) return toast(error?.message ?? 'Section not found', 'error');
    const { error: e2 } = await sb.from('homepage_sections').update({ content: update(s as HomepageSection) }).eq('id', s.id);
    if (e2) return toast(e2.message, 'error');
    await publishChanges(); toast(ok);
  }
  const setHero = () => homepage((s) => ({ ...s.content, image_url: sel!.url }), 'hero', 'Set as hero image — live on the homepage');
  const setBanner = (asNew: boolean) => homepage((s) => {
    const banners = [...(s.content.banners ?? [])];
    if (asNew || !banners.length) banners.push({ id: `b${Date.now()}`, enabled: true, image_url: sel!.url, heading: 'NEW BANNER', body: '', cta_label: 'SHOP NOW', cta_href: '/shop' });
    else banners[0] = { ...banners[0], image_url: sel!.url };
    return { ...s.content, banners };
  }, 'promo_banner', asNew ? 'Added as a new banner' : 'Set as banner 1');
  async function setCategory() {
    if (!sel || !catId) return toast('Choose a category first', 'error');
    const { error } = await sb.from('categories').update({ image_url: sel.url }).eq('id', catId);
    if (error) return toast(error.message, 'error');
    await publishChanges(); toast('Category image updated');
  }
  const copy = async () => { try { await navigator.clipboard.writeText(sel!.url); toast('URL copied'); } catch { toast('Copy failed — select the URL manually', 'error'); } };

  return (
    <>
      <PageHeader title="Media library" subtitle="Upload once, reuse everywhere. Images are compressed and converted to WebP automatically."
        actions={<><input ref={ref} type="file" multiple accept="image/*,video/mp4,video/webm" hidden onChange={(e) => e.target.files && upload(e.target.files)} />
          <button className="a-btn-primary" onClick={() => ref.current?.click()} disabled={!!busy}>{busy ? <Spinner /> : <UploadCloud size={15} />}Upload files</button></>} />

      <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}
        className={`mb-4 flex flex-col items-center gap-1 rounded-md border-2 border-dashed px-4 py-6 text-center text-sm transition ${drag ? 'border-gold-600 bg-gold/10' : 'border-ink/15 text-ink-500'}`}>
        <ImagePlus className="text-gold-600" size={24} />
        {busy ? <span>Uploading {busy.done}/{busy.total}…</span> : <span>Drag & drop images or videos here{folder ? <> (saved to <strong>{folder}</strong>)</> : ''}</span>}
        <span className="text-xs text-ink-400">Recommended size: 1200 x 1200 px (1:1)</span>
      </div>

      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_200px]">
        <div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" /><input className="a-input !pl-9" placeholder="Search images" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search media" /></div>
        <select className="a-input" value={folder} onChange={(e) => setFolder(e.target.value)} aria-label="Folder"><option value="">All folders</option>{folders.map((f) => <option key={f}>{f}</option>)}</select>
      </div>

      {loading && !data ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">{Array.from({ length: 12 }).map((_, i) => <div key={i} className="skeleton aspect-square rounded-md" />)}</div>
        : error ? <AdminError message={error} onRetry={reload} />
        : shown.length === 0 ? <AdminEmpty title="No media found" text={items.length ? 'Try another search or folder.' : 'Upload your first image to get started.'} />
        : <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {shown.map((m) => (
              <li key={m.id}><button onClick={() => open(m)} className="a-card group block w-full overflow-hidden text-left transition hover:shadow-soft" title={m.name}>
                <div className="aspect-square">{m.media_type === 'video' ? <div className="flex h-full items-center justify-center bg-ink text-ivory"><Film /></div> : <ImgThumb src={m.url} alt={m.alt || m.name} className="h-full w-full" />}</div>
                <div className="px-2 py-1.5"><p className="truncate text-xs">{m.name}</p><p className="text-[10px] text-ink-400">{m.folder} · {formatBytes(m.size_bytes)}</p></div>
              </button></li>
            ))}
          </ul>}

      <AdminModal open={!!sel} onClose={() => setSel(null)} title="Media details" wide>
        {sel && (
          <div className="grid gap-5 p-5 md:grid-cols-[1fr_1fr]">
            <div>
              <div className="overflow-hidden rounded-md bg-ivory-200">{sel.media_type === 'video' ? <video src={sel.url} controls className="w-full" /> : <ImgThumb src={sel.url} alt={sel.alt || sel.name} className="max-h-[360px] w-full !object-contain" />}</div>
              <p className="mt-2 text-xs text-ink-500">{sel.width && sel.height ? `${sel.width}×${sel.height} · ` : ''}{formatBytes(sel.size_bytes)} · {formatDate(sel.created_at)}</p>
              <div className="mt-2 flex gap-2"><input className="a-input !text-xs" readOnly value={sel.url} aria-label="File URL" onFocus={(e) => e.currentTarget.select()} /><button className="a-btn" onClick={copy}><Copy size={14} />Copy</button></div>
            </div>
            <div className="space-y-3">
              <Field label="Name"><input className="a-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
              <Field label="Alt text (accessibility & SEO)"><input className="a-input" value={form.alt} onChange={(e) => setForm({ ...form, alt: e.target.value })} /></Field>
              <Field label="Folder"><div className="flex items-center gap-2"><FolderInput size={16} className="text-ink-400" /><input className="a-input" list="folders" value={form.folder} onChange={(e) => setForm({ ...form, folder: e.target.value })} /><datalist id="folders">{folders.map((f) => <option key={f} value={f} />)}</datalist></div></Field>
              <button className="a-btn-primary" onClick={saveMeta} disabled={saving}>{saving && <Spinner />}Save details</button>
              {sel.media_type === 'image' && (
                <div className="space-y-2 border-t border-ink/10 pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">Use this image as…</p>
                  <div className="flex flex-wrap gap-2">
                    <button className="a-btn" onClick={setHero}>Hero image</button>
                    <button className="a-btn" onClick={() => setBanner(false)}>Banner 1</button>
                    <button className="a-btn" onClick={() => setBanner(true)}>New banner</button>
                  </div>
                  <div className="flex gap-2"><select className="a-input" value={catId} onChange={(e) => setCatId(e.target.value)} aria-label="Category"><option value="">Choose category…</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><button className="a-btn" onClick={setCategory}>Set</button></div>
                </div>
              )}
              <button className="a-btn-danger" onClick={() => setDel(sel)}><Trash2 size={14} />Delete file</button>
            </div>
          </div>
        )}
      </AdminModal>
      <ConfirmDialog open={!!del} title="Delete this file?" text="It will be removed from storage. Anything still using this URL will show a placeholder." onConfirm={remove} onClose={() => setDel(null)} />
    </>
  );
}
