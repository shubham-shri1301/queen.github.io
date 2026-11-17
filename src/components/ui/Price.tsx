import { cn, formatPrice } from '@/lib/utils';

export function Price({ price, original, discount, className, size = 'md' }: { price: number; original?: number | null; discount?: number; className?: string; size?: 'sm' | 'md' | 'lg' }) {
  const hasDiscount = original != null && original > price;
  return (
    <div className={cn('flex flex-wrap items-baseline gap-x-2 gap-y-0.5', className)}>
      <span className={cn('font-medium text-ink', size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-sm' : 'text-[15px]')}>{formatPrice(price)}</span>
      {hasDiscount && <span className={cn('text-ink-400 line-through', size === 'lg' ? 'text-base' : 'text-xs')}>{formatPrice(original)}</span>}
      {hasDiscount && !!discount && <span className={cn('font-medium tracking-wide text-gold-700', size === 'lg' ? 'text-sm' : 'text-[11px]')}>{discount}% OFF</span>}
    </div>
  );
}
