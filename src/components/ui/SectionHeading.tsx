import { cn } from '@/lib/utils';

export function SectionHeading({ eyebrow, title, subtitle, align = 'center', className }: { eyebrow?: string; title: string; subtitle?: string | null; align?: 'center' | 'left'; className?: string }) {
  return (
    <header className={cn('mb-8 md:mb-12', align === 'center' ? 'text-center' : 'text-left', className)}>
      {eyebrow && <p className="mb-3 text-[11px] font-medium uppercase tracking-luxe text-gold-600">{eyebrow}</p>}
      <h2 className="font-serif text-[28px] font-medium uppercase leading-tight tracking-[0.12em] text-ink md:text-4xl">{title}</h2>
      <div className={cn('mt-4 flex items-center gap-3', align === 'center' ? 'justify-center' : 'justify-start')} aria-hidden>
        <span className="h-px w-10 bg-gold/60" /><span className="h-1.5 w-1.5 rotate-45 border border-gold" /><span className="h-px w-10 bg-gold/60" />
      </div>
      {subtitle && <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ink-500 md:text-[15px]">{subtitle}</p>}
    </header>
  );
}
