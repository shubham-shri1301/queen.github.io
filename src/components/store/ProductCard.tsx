'use client';
import Link from 'next/link';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { useCart, useUI, useWishlist } from '@/components/providers/StoreProvider';
import { ResponsiveProductImage } from './ResponsiveProductImage';
import { Price } from '@/components/ui/Price';
import { Stars } from '@/components/ui/Stars';
import type { ProductCardData } from '@/lib/types';
import { cn } from '@/lib/utils';

export function ProductCard({ p, priority = false, showRating = false, className, sizes }: { p: ProductCardData; priority?: boolean; showRating?: boolean; className?: string; sizes?: string }) {
  const cart = useCart();
  const wish = useWishlist();
  const ui = useUI();
  const liked = wish.has(p.id);
  const soldOut = p.stock <= 0;
  return (
    <article className={cn('group/card relative', className)}>
      <div className="relative aspect-square overflow-hidden bg-ivory-100">
        <Link href={`/product/${p.slug}`} className="absolute inset-0 z-[1]" aria-label={p.name}>
          <ResponsiveProductImage src={p.image} alt={p.name} priority={priority} sizes={sizes} />
          {p.image2 && <span className="absolute inset-0 opacity-0 transition-opacity duration-700 group-hover/card:opacity-100"><ResponsiveProductImage src={p.image2} alt="" sizes={sizes} /></span>}
        </Link>
        <div className="pointer-events-none absolute left-2.5 top-2.5 z-[2] flex flex-col gap-1.5">
          {soldOut ? <span className="bg-ink px-2 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-ivory">Sold out</span>
            : p.is_new_arrival ? <span className="bg-ivory-50/95 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-ink">New</span>
            : p.is_bestseller ? <span className="bg-gold px-2 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-ink">Bestseller</span> : null}
        </div>
        <div className="absolute right-2 top-2 z-[2] flex flex-col gap-1.5">
          <button type="button" onClick={() => wish.toggle(p)} aria-pressed={liked} aria-label={liked ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-ivory-50/90 text-ink backdrop-blur transition hover:bg-white">
            <Heart size={18} strokeWidth={1.5} className={cn('transition', liked && 'fill-danger text-danger')} />
          </button>
          <button type="button" onClick={() => ui.setQuickView(p)} aria-label={`Quick view ${p.name}`}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-ivory-50/90 text-ink backdrop-blur transition hover:bg-white lg:translate-x-12 lg:opacity-0 lg:group-hover/card:translate-x-0 lg:group-hover/card:opacity-100 lg:focus-visible:translate-x-0 lg:focus-visible:opacity-100">
            <Eye size={18} strokeWidth={1.5} />
          </button>
        </div>
        <div className="absolute inset-x-0 bottom-0 z-[2] transition-transform duration-500 lg:translate-y-full lg:group-hover/card:translate-y-0 lg:group-focus-within/card:translate-y-0">
          <button type="button" disabled={soldOut} onClick={() => cart.add(p, 1, false)}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 bg-ink/90 text-[11px] font-medium uppercase tracking-[0.2em] text-ivory backdrop-blur transition hover:bg-gold-600 disabled:bg-ink-400">
            <ShoppingBag size={15} strokeWidth={1.5} /> {soldOut ? 'Sold out' : 'Add to cart'}
          </button>
        </div>
      </div>
      <div className="px-0.5 pt-3.5">
        <h3 className="line-clamp-2 min-h-[2.6em] font-sans text-[13px] leading-snug tracking-wide text-ink md:text-sm"><Link href={`/product/${p.slug}`} className="hover:text-gold-700">{p.name}</Link></h3>
        {showRating && p.rating_count > 0 && <div className="mt-1"><Stars value={p.rating_avg} count={p.rating_count} size={12} /></div>}
        <Price price={p.price} original={p.original_price} discount={p.discount_percent} className="mt-1.5" />
      </div>
    </article>
  );
}

export function ProductGrid({ products, className, showRating }: { products: ProductCardData[]; className?: string; showRating?: boolean }) {
  return (
    <div className={cn('mx-auto grid w-full max-w-[1480px] grid-cols-[repeat(2,minmax(0,1fr))] gap-x-3 gap-y-9 sm:grid-cols-[repeat(3,minmax(0,1fr))] md:gap-x-5 lg:grid-cols-[repeat(4,minmax(0,1fr))] xl:grid-cols-[repeat(5,minmax(0,1fr))]', className)}>
      {products.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 4} showRating={showRating} />)}
    </div>
  );
}
