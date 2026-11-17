'use client';
import { ChevronLeft, ChevronRight, Expand, Play, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Img } from '@/components/ui/Img';
import { cn } from '@/lib/utils';

type M = { url: string; type: 'image' | 'video' };

export function ProductGallery({ media, name }: { media: M[]; name: string }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [full, setFull] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  const items = media.length ? media : [{ url: '', type: 'image' as const }];

  const go = useCallback((n: number) => {
    const idx = (n + items.length) % items.length;
    setI(idx);
    const el = strip.current;
    if (el) el.scrollTo({ left: el.clientWidth * idx, behavior: 'smooth' });
  }, [items.length]);

  useEffect(() => {
    if (!full) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setFull(false); if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); };
    document.addEventListener('keydown', k);
    document.documentElement.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.documentElement.style.overflow = ''; };
  }, [full, i, go]);

  const slide = (m: M, idx: number, big = false) => m.type === 'video'
    ? <video src={m.url} controls playsInline preload="metadata" className="h-full w-full bg-ink object-contain" aria-label={`${name} video`} />
    : <Img src={m.url} alt={`${name} — view ${idx + 1}`} priority={idx === 0} sizes={big ? '100vw' : '(min-width:1024px) 45vw, 100vw'} quality={big ? 90 : 80} className={big ? 'object-contain' : ''} />;

  return (
    <div className="lg:grid lg:grid-cols-[84px_1fr] lg:gap-4">
      {/* thumbnails (desktop: vertical) */}
      <ul className="no-scrollbar order-2 mt-3 flex gap-2 overflow-x-auto lg:order-1 lg:mt-0 lg:max-h-[640px] lg:flex-col lg:overflow-y-auto" aria-label="Product images">
        {items.map((m, idx) => (
          <li key={idx} className="shrink-0">
            <button type="button" onClick={() => go(idx)} aria-label={`Show ${m.type} ${idx + 1}`} aria-current={idx === i}
              className={cn('relative block h-20 w-16 overflow-hidden border bg-ivory-200 transition lg:h-[104px] lg:w-[84px]', idx === i ? 'border-gold-600' : 'border-transparent opacity-70 hover:opacity-100')}>
              {m.type === 'video' ? <span className="flex h-full w-full items-center justify-center bg-ink text-ivory"><Play size={18} /></span> : <Img src={m.url} alt="" sizes="84px" />}
            </button>
          </li>
        ))}
      </ul>

      <div className="relative order-1 lg:order-2">
        <div ref={strip} onScroll={(e) => { const el = e.currentTarget; setI(Math.round(el.scrollLeft / el.clientWidth)); }}
          className="no-scrollbar flex aspect-[4/5] snap-x snap-mandatory overflow-x-auto bg-ivory-200">
          {items.map((m, idx) => (
            <div key={idx} className="relative h-full w-full shrink-0 snap-center overflow-hidden"
              onMouseMove={(e) => { if (m.type !== 'image' || !window.matchMedia('(hover:hover)').matches) return; const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
              onMouseLeave={() => setZoom(null)}>
              <div className="h-full w-full transition-transform duration-200 ease-out" style={idx === i && zoom ? { transform: 'scale(1.9)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}>{slide(m, idx)}</div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setFull(true)} aria-label="Open full-screen viewer" className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-ivory-50/90 text-ink shadow-soft backdrop-blur hover:bg-white"><Expand size={18} strokeWidth={1.4} /></button>
        {items.length > 1 && (
          <>
            <button type="button" onClick={() => go(i - 1)} aria-label="Previous image" className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-ivory-50/90 shadow-soft hover:bg-white lg:flex"><ChevronLeft size={20} strokeWidth={1.4} /></button>
            <button type="button" onClick={() => go(i + 1)} aria-label="Next image" className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-ivory-50/90 shadow-soft hover:bg-white lg:flex"><ChevronRight size={20} strokeWidth={1.4} /></button>
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 lg:hidden" aria-hidden>{items.map((_, k) => <span key={k} className={cn('h-1.5 rounded-full transition-all', k === i ? 'w-5 bg-gold-600' : 'w-1.5 bg-ink/30')} />)}</div>
          </>
        )}
      </div>

      {full && createPortal(
        <div className="fixed inset-0 z-[120] flex flex-col bg-ink/95 animate-fade-in" role="dialog" aria-modal="true" aria-label="Image viewer">
          <div className="flex items-center justify-between px-4 py-3 text-ivory"><span className="text-xs tracking-[0.2em]">{i + 1} / {items.length}</span><button type="button" onClick={() => setFull(false)} aria-label="Close viewer" className="flex h-11 w-11 items-center justify-center"><X size={24} strokeWidth={1.3} /></button></div>
          <div className="relative min-h-0 flex-1">{slide(items[i], i, true)}</div>
          {items.length > 1 && (
            <>
              <button type="button" onClick={() => go(i - 1)} aria-label="Previous image" className="absolute left-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/15 text-ivory hover:bg-ivory/30"><ChevronLeft /></button>
              <button type="button" onClick={() => go(i + 1)} aria-label="Next image" className="absolute right-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/15 text-ivory hover:bg-ivory/30"><ChevronRight /></button>
            </>
          )}
        </div>,
        document.body,
      )}
    </div>
  );
}
