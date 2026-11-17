'use client';
import { Check, ImagePlus, Search, Upload, Film } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { uploadMedia } from '@/lib/upload';
import type { MediaItem } from '@/lib/types';
import { errMsg } from '@/lib/utils';
import { AdminModal, ImgThumb, Spinner } from './ui';
import { useToast } from './AdminToast';

/** Modal to pick from the media library or upload new files. `onSelect` receives the chosen URLs. */
export function MediaPicker({ open, onClose, onSelect, kind = 'image', multiple = false, folder = 'general' }: {
  open: boolean; onClose: () => void; onSelect: (urls: string[], items: MediaItem[]) => void; kind?: 'image' | 'video' | 'any'; multiple?: boolean; folder?: string;
}) {
  const toast = useToast();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    let query = createClient().from('media').select('*').order('created_at', { ascending: false }).limit(200);
    if (kind !== 'any') query = query.eq('media_type', kind);
    const { data, error: e } = await query;
    if (e) setError(e.message); else setItems((data ?? []) as MediaItem[]);
    setLoading(false);
  }, [kind]);
  useEffect(() => { if (open) { setSel([]); setQ(''); load(); } }, [open, load]);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    const done: MediaItem[] = [];
    for (const f of Array.from(files)) {
      if (kind === 'image' && !f.type.startsWith('image/')) { toast(`${f.name} is not an image`, 'error'); continue; }
      if (kind === 'video' && !f.type.startsWith('video/')) { toast(`${f.name} is not a video`, 'error'); continue; }
      try { done.push(await uploadMedia(f, folder)); } catch (e) { toast(`${f.name}: ${errMsg(e)}`, 'error'); }
    }
    setBusy(false);
    if (fileRef.current) fileRef.current.value = '';
    if (!done.length) return;
    if (!multiple) { onSelect([done[0].url], [done[0]]); onClose(); return; }
    setItems((cur) => [...done, ...cur]);
    setSel((s) => [...s, ...done.map((d) => d.url)]);
  }

  const shown = items.filter((i) => !q.trim() || i.name.toLowerCase().includes(q.toLowerCase()) || i.folder.toLowerCase().includes(q.toLowerCase()));
  const toggle = (u: string) => setSel((s) => (multiple ? (s.includes(u) ? s.filter((x) => x !== u) : [...s, u]) : [u]));

  return (
    <AdminModal open={open} onClose={onClose} title={kind === 'video' ? 'Choose a video' : 'Choose from media library'} wide>
      <div className="p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input className="a-input !pl-9" placeholder="Search by name or folder" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search media" />
          </div>
          <input ref={fileRef} type="file" hidden multiple={multiple} accept={kind === 'video' ? 'video/*' : kind === 'image' ? 'image/*' : 'image/*,video/*'} onChange={(e) => upload(e.target.files)} />
          <button className="a-btn" onClick={() => fileRef.current?.click()} disabled={busy}>{busy ? <Spinner /> : <Upload size={15} />}Upload new</button>
        </div>
        {loading ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton aspect-square rounded" />)}</div>
        ) : error ? (
          <div className="py-10 text-center text-sm text-danger">{error} <button className="underline" onClick={load}>Retry</button></div>
        ) : shown.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-ink-500"><ImagePlus className="text-gold-600" size={26} />Nothing here yet. Upload your first file.</div>
        ) : (
          <ul className="grid max-h-[50vh] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4 md:grid-cols-5">
            {shown.map((m) => {
              const on = sel.includes(m.url);
              return (
                <li key={m.id}>
                  <button type="button" onClick={() => toggle(m.url)} aria-pressed={on} title={m.name}
                    className={`relative block aspect-square w-full overflow-hidden rounded border-2 ${on ? 'border-gold-600' : 'border-transparent hover:border-ink/20'}`}>
                    {m.media_type === 'video' ? <span className="flex h-full w-full items-center justify-center bg-ink/90 text-ivory"><Film /></span> : <ImgThumb src={m.url} alt={m.alt || m.name} className="h-full w-full" />}
                    {on && <span className="absolute right-1 top-1 rounded-full bg-gold-600 p-0.5 text-white"><Check size={14} /></span>}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-4 flex items-center justify-between border-t border-ink/10 pt-3">
          <span className="text-xs text-ink-500">{sel.length} selected</span>
          <div className="flex gap-2">
            <button className="a-btn" onClick={onClose}>Cancel</button>
            <button className="a-btn-primary" disabled={!sel.length} onClick={() => { onSelect(sel, items.filter((i) => sel.includes(i.url))); onClose(); }}>Use selected</button>
          </div>
        </div>
      </div>
    </AdminModal>
  );
}
