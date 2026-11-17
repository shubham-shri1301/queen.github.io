'use client';
import { ImagePlus, Trash2, Film } from 'lucide-react';
import { useState } from 'react';
import { isVideoUrl } from '@/lib/utils';
import { MediaPicker } from './MediaPicker';
import { ImgThumb } from './ui';

/** Label + preview + choose/remove. Value is the URL ('' when empty). */
export function ImageField({ label, value, onChange, kind = 'image', folder, hint, aspect = 'aspect-[4/3]' }: {
  label: string; value: string | null | undefined; onChange: (url: string) => void; kind?: 'image' | 'video'; folder?: string; hint?: string; aspect?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <span className="a-label">{label}</span>
      <div className="flex items-start gap-3">
        <div className={`${aspect} w-32 shrink-0 overflow-hidden rounded-md border border-ink/10 bg-ivory-100`}>
          {value ? (kind === 'video' || isVideoUrl(value) ? <video src={value} className="h-full w-full object-cover" muted /> : <ImgThumb src={value} className="h-full w-full" />)
            : <div className="flex h-full w-full items-center justify-center text-ink-300">{kind === 'video' ? <Film size={22} /> : <ImagePlus size={22} />}</div>}
        </div>
        <div className="flex flex-col gap-2">
          <button type="button" className="a-btn" onClick={() => setOpen(true)}>{value ? 'Change' : 'Choose'} {kind}</button>
          {value && <button type="button" className="a-btn-danger" onClick={() => onChange('')}><Trash2 size={14} />Remove</button>}
          {hint && <span className="max-w-[220px] text-xs text-ink-400">{hint}</span>}
        </div>
      </div>
      <MediaPicker open={open} onClose={() => setOpen(false)} kind={kind} folder={folder} onSelect={(u) => onChange(u[0])} />
    </div>
  );
}
