'use client';
import { ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Accordion({ items, defaultOpen = 0 }: { items: { title: string; content: ReactNode }[]; defaultOpen?: number | null }) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  return (
    <div className="divide-y divide-gold/25 border-y border-gold/25">
      {items.map((it, i) => (
        <div key={it.title}>
          <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}
            className="flex w-full items-center justify-between py-4 text-left text-[13px] font-medium uppercase tracking-[0.16em] text-ink">
            {it.title}
            <ChevronDown size={18} strokeWidth={1.5} className={cn('text-gold-600 transition-transform duration-300', open === i && 'rotate-180')} />
          </button>
          <div className={cn('grid transition-all duration-300', open === i ? 'grid-rows-[1fr] pb-5' : 'grid-rows-[0fr]')}>
            <div className="overflow-hidden text-sm leading-relaxed text-ink-500">{it.content}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
