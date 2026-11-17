'use client';
import { X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

type Props = { open: boolean; onClose: () => void; title?: string; children: ReactNode; side?: 'center' | 'right' | 'left' | 'bottom'; className?: string; hideHeader?: boolean; widthClass?: string };

/** One accessible overlay used for modals, slide-out drawers and bottom sheets. ESC + backdrop close, focus moves inside. */
export function Overlay({ open, onClose, title, children, side = 'center', className, hideHeader, widthClass = 'max-w-md' }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    panel.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open || !mounted) return null;
  const pos = {
    center: 'items-center justify-center p-4',
    right: 'justify-end', left: 'justify-start', bottom: 'items-end justify-center',
  }[side];
  const anim = { center: 'animate-fade-up', right: 'animate-slide-left', left: 'animate-slide-right', bottom: 'animate-slide-up' }[side];
  const shape = { center: `w-full ${widthClass} max-h-[92vh] rounded-sm`, right: `h-full w-full ${widthClass}`, left: `h-full w-full ${widthClass}`, bottom: 'w-full max-h-[90vh] rounded-t-2xl' }[side];
  // Portal to <body>: fixed overlays must escape any transformed/animated ancestor (page transitions) to sit above the sticky header.
  return createPortal(
    <div className={cn('fixed inset-0 z-[90] flex', pos)} role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade-in bg-ink/45 backdrop-blur-[2px]" onClick={onClose} />
      <div ref={panel} tabIndex={-1} className={cn('relative flex flex-col overflow-hidden bg-ivory-50 shadow-lift outline-none', shape, anim, className)}>
        {!hideHeader && (
          <div className="flex items-center justify-between border-b border-gold/25 px-5 py-4">
            <h2 className="font-serif text-xl tracking-wide text-ink">{title}</h2>
            <button onClick={onClose} aria-label="Close" className="-mr-2 rounded-full p-2 text-ink-500 transition hover:text-ink"><X size={20} strokeWidth={1.5} /></button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
