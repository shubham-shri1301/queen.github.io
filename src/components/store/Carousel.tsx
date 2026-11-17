'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Horizontal scroll-snap carousel with arrow buttons (desktop) and native swipe (touch). Children should set their own widths. */
export function Carousel({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [can, setCan] = useState({ l: false, r: true });
  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCan({ l: el.scrollLeft > 4, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, []);
  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update, children]);
  const go = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <div className="group/car relative" role="region" aria-roledescription="carousel" aria-label={label}>
      <div ref={ref} onScroll={update} className={cn('no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 md:-mx-0 md:gap-5 md:px-0', className)}>
        {children}
      </div>
      <button type="button" aria-label="Previous" onClick={() => go(-1)} disabled={!can.l}
        className="absolute -left-4 top-[38%] z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-gold/50 bg-ivory-50 text-ink shadow-soft transition hover:bg-ink hover:text-ivory disabled:pointer-events-none disabled:opacity-0 lg:flex">
        <ChevronLeft size={20} strokeWidth={1.4} />
      </button>
      <button type="button" aria-label="Next" onClick={() => go(1)} disabled={!can.r}
        className="absolute -right-4 top-[38%] z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-gold/50 bg-ivory-50 text-ink shadow-soft transition hover:bg-ink hover:text-ivory disabled:pointer-events-none disabled:opacity-0 lg:flex">
        <ChevronRight size={20} strokeWidth={1.4} />
      </button>
    </div>
  );
}
