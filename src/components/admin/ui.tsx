'use client';
import Link from 'next/link';
import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, Loader2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Overlay } from '@/components/ui/Modal';
import { cn } from '@/lib/utils';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 print:hidden">
      <div>
        <h1 className="font-serif text-3xl font-medium text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, href, tone }: { label: string; value: ReactNode; hint?: string; href?: string; tone?: 'warn' }) {
  const inner = (
    <div className={cn('a-card h-full p-4 transition hover:shadow-soft', tone === 'warn' && 'border-danger/30')}>
      <p className="text-xs font-medium uppercase tracking-wider text-ink-500">{label}</p>
      <p className={cn('mt-2 font-serif text-3xl font-medium', tone === 'warn' ? 'text-danger' : 'text-ink')}>{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-400">{hint}</p>}
    </div>
  );
  return href ? <Link href={href} className="block">{inner}</Link> : inner;
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:opacity-50', checked ? 'bg-gold-600' : 'bg-ink/20')}>
      <span className={cn('inline-block h-5 w-5 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-[22px]' : 'translate-x-0.5')} />
    </button>
  );
}

export function Field({ label, children, hint, error, className }: { label: string; children: ReactNode; hint?: string; error?: string; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="a-label">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-ink-400">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  );
}

export function Badge({ children, tone = 'gray' }: { children: ReactNode; tone?: 'gray' | 'green' | 'red' | 'gold' | 'blue' | 'amber' }) {
  const t = { gray: 'bg-ink/5 text-ink-700', green: 'bg-success/10 text-success', red: 'bg-danger/10 text-danger', gold: 'bg-gold/20 text-gold-700', blue: 'bg-sky-100 text-sky-800', amber: 'bg-amber-100 text-amber-800' }[tone];
  return <span className={cn('inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium', t)}>{children}</span>;
}

export const statusTone = (s: string): 'gray' | 'green' | 'red' | 'gold' | 'blue' | 'amber' =>
  ({ pending: 'amber', confirmed: 'blue', packed: 'gold', shipped: 'blue', delivered: 'green', cancelled: 'red', refunded: 'gray', paid: 'green', failed: 'red' } as const)[s as 'pending'] ?? 'gray';

export function Spinner({ className }: { className?: string }) { return <Loader2 className={cn('animate-spin', className)} size={16} />; }

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="a-card divide-y divide-ink/5 p-4" aria-busy aria-label="Loading">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 py-3">
          {Array.from({ length: cols }).map((__, c) => <div key={c} className="skeleton h-5 flex-1 rounded" />)}
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ n = 4 }: { n?: number }) {
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-busy>{Array.from({ length: n }).map((_, i) => <div key={i} className="skeleton h-24 rounded-md" />)}</div>;
}

export function AdminError({ message, onRetry }: { message?: string | null; onRetry?: () => void }) {
  return (
    <div role="alert" className="a-card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <AlertTriangle className="text-danger" size={28} />
      <p className="font-medium text-ink">Couldn’t load this</p>
      <p className="max-w-md text-sm text-ink-500">{message || 'Something went wrong.'}</p>
      {onRetry && <button className="a-btn" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function AdminEmpty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="a-card flex flex-col items-center gap-2 px-6 py-14 text-center">
      <Inbox className="text-gold-600" size={28} strokeWidth={1.3} />
      <p className="font-serif text-xl text-ink">{title}</p>
      {text && <p className="max-w-sm text-sm text-ink-500">{text}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Pagination({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return <p className="px-1 pt-3 text-xs text-ink-400">{total} result{total === 1 ? '' : 's'}</p>;
  return (
    <div className="flex items-center justify-between pt-3 text-sm">
      <span className="text-xs text-ink-500">{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}</span>
      <div className="flex items-center gap-2">
        <button className="a-btn !min-h-[34px] !px-2" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
        <span className="text-xs text-ink-500">Page {page} / {pages}</span>
        <button className="a-btn !min-h-[34px] !px-2" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
    </div>
  );
}

/** Confirmation dialog. Use: <ConfirmDialog open title text confirmLabel onConfirm onClose /> */
export function ConfirmDialog({ open, title, text, confirmLabel = 'Delete', danger = true, onConfirm, onClose }: {
  open: boolean; title: string; text?: ReactNode; confirmLabel?: string; danger?: boolean; onConfirm: () => Promise<void> | void; onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Overlay open={open} onClose={() => !busy && onClose()} title={title} widthClass="max-w-sm" className="!bg-white">
      <div className="p-5">
        {text && <div className="text-sm text-ink-500">{text}</div>}
        <div className="mt-5 flex justify-end gap-2">
          <button className="a-btn" onClick={onClose} disabled={busy}>Cancel</button>
          <button className={danger ? 'a-btn-danger' : 'a-btn-primary'} disabled={busy}
            onClick={async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); } }}>
            {busy && <Spinner />}{confirmLabel}
          </button>
        </div>
      </div>
    </Overlay>
  );
}

/** Generic modal with admin styling */
export function AdminModal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  return <Overlay open={open} onClose={onClose} title={title} widthClass={wide ? 'max-w-3xl' : 'max-w-xl'} className="!bg-white">{children}</Overlay>;
}

export function ImgThumb({ src, alt = '', className }: { src?: string | null; alt?: string; className?: string }) {
  // plain <img>: admin previews may be remote uploads, local blob: URLs or SVG placeholders
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src || '/placeholders/fallback.svg'} alt={alt} loading="lazy" className={cn('bg-ivory-200 object-cover', className)}
    onError={(e) => { const t = e.currentTarget; if (!t.dataset.f) { t.dataset.f = '1'; t.src = '/placeholders/fallback.svg'; } }} />;
}

export function useReorder<T>(items: T[], setItems: (v: T[]) => void) {
  const [drag, setDrag] = useState<number | null>(null);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items]; const [it] = next.splice(from, 1); next.splice(to, 0, it); setItems(next);
  };
  const props = (i: number) => ({
    draggable: true,
    onDragStart: (e: React.DragEvent) => { setDrag(i); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(i)); } catch { /* ignore */ } },
    onDragOver: (e: React.DragEvent) => { if (drag !== null) e.preventDefault(); },
    onDrop: (e: React.DragEvent) => { e.preventDefault(); if (drag !== null) move(drag, i); setDrag(null); },
    onDragEnd: () => setDrag(null),
  });
  return { move, props, dragging: drag };
}
