'use client';
import Link from 'next/link';
import { AlertTriangle, Gem } from 'lucide-react';
import type { ReactNode } from 'react';

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: { href: string; label: string } | ReactNode }) {
  const a = action as { href?: string; label?: string } | undefined;
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
      <Gem className="mb-4 text-gold" size={30} strokeWidth={1.2} />
      <h3 className="font-serif text-2xl text-ink">{title}</h3>
      {text && <p className="mt-2 text-sm text-ink-500">{text}</p>}
      {a && typeof a === 'object' && 'href' in a && a.href ? <Link href={a.href} className="btn-outline mt-6">{a.label}</Link> : (action as ReactNode) ? <div className="mt-6">{action as ReactNode}</div> : null}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', text = 'We could not load this right now. Please try again.', onRetry }: { title?: string; text?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <AlertTriangle className="mb-4 text-danger" size={30} strokeWidth={1.4} />
      <h3 className="font-serif text-2xl text-ink">{title}</h3>
      <p className="mt-2 text-sm text-ink-500">{text}</p>
      {onRetry && <button onClick={onRetry} className="btn-primary mt-6">Try again</button>}
    </div>
  );
}
