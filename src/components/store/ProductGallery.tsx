'use client';
import { ChevronLeft, ChevronRight, Expand, Play, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';
import { ProductShareButton } from './ProductShareButton';
import { ResponsiveProductImage } from './ResponsiveProductImage';

type M = { url: string; type: 'image' | 'video' };

export function ProductGallery({ media, name, price }: { media: M[]; name: string; price: number }) {
  const [i, setI] = useState(0);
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
    ? <video src={m.url} controls playsInline preload="metadata" className="h-full w-full bg-ivory-100 object-contain" aria-label={`${name} video`} />
    : <ResponsiveProductImage src={m.url} alt={`${name} — view ${idx + 1}`} priority={idx === 0} sizes={big ? '100vw' : '(min-width:1024px) 24vw, 100vw'} quality={big ? 90 : 80} />;

  return (
    <div className="mx-auto w-full min-w-0">
      <div className="mb-3 flex h-10 items-center justify-end gap-2">
        <ProductShareButton name={name} price={price} image={items[i]?.type === 'image' ? items[i].url : null} className="flex h-9 w-9 items-center justify-center border border-gold/40 bg-ivory-50 text-ink transition hover:border-gold-600" />
        <button type="button" onClick={() => setFull(true)} aria-label="Open full-screen viewer" className="flex h-9 w-9 items-center justify-center border border-gold/40 bg-ivory-50 text-ink transition hover:border-gold-600"><Expand size={17} strokeWidth={1.4} /></button>
      </div>

      {/* Mobile: one square at a time, advanced by swiping. */}
      <div className="relative lg:hidden">
        <div ref={strip} onScroll={(e) => { const el = e.currentTarget; setI(Math.round(el.scrollLeft / el.clientWidth)); }}
          className="no-scrollbar flex aspect-square w-full snap-x snap-mandatory overflow-x-auto bg-ivory-100">
          {items.map((m, idx) => <div key={idx} className="relative h-full w-full shrink-0 snap-center overflow-hidden bg-ivory-100">{slide(m, idx)}</div>)}
        </div>
        {items.length > 1 && <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-label={`Image ${i + 1} of ${items.length}`}>
          {items.map((_, k) => <button type="button" key={k} onClick={() => go(k)} aria-label={`Show image ${k + 1}`} aria-current={k === i} className={cn('h-2 rounded-full transition-all', k === i ? 'w-5 bg-gold-600' : 'w-2 bg-ink/40')} />)}
        </div>}
      </div>

      {/* Desktop: every image is visible in an equal square tile. */}
      <div className="hidden grid-cols-2 gap-6 lg:grid">
        {items.map((m, idx) => <div key={idx} className="relative aspect-square overflow-hidden bg-ivory-100">
          {m.type === 'video' ? slide(m, idx) : <button type="button" onClick={() => { setI(idx); setFull(true); }} aria-label={`Open image ${idx + 1} full-screen`} className="absolute inset-0 block focus-visible:outline-gold-600">{slide(m, idx)}</button>}
          {m.type === 'video' && <span className="pointer-events-none absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-ivory-50/90 text-ink"><Play size={16} /></span>}
        </div>)}
      </div>

        {full && createPortal(
        <div className="fixed inset-0 z-[120] flex flex-col bg-ink/95 animate-fade-in" role="dialog" aria-modal="true" aria-label="Image viewer">
          <div className="flex items-center justify-between px-4 py-3 text-ivory"><span className="text-xs tracking-[0.2em]">{i + 1} / {items.length}</span><button type="button" onClick={() => setFull(false)} aria-label="Close viewer" className="flex h-11 w-11 items-center justify-center"><X size={24} strokeWidth={1.3} /></button></div>
          <div className="relative min-h-0 flex-1 bg-ivory-100">{slide(items[i], i, true)}</div>
          <div className="absolute right-16 top-3"><ProductShareButton name={name} price={price} image={items[i]?.type === 'image' ? items[i].url : null} className="flex h-11 w-11 items-center justify-center text-ivory hover:bg-ivory/15" /></div>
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
