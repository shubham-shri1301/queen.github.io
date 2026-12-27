'use client';
import { useRouter } from 'next/navigation';
import { Heart, ShieldCheck, Truck } from 'lucide-react';
import { useState } from 'react';
import { useCart, useWishlist } from '@/components/providers/StoreProvider';
import { Price } from '@/components/ui/Price';
import { Stars } from '@/components/ui/Stars';
import type { ProductCardData } from '@/lib/types';
import { cn } from '@/lib/utils';
import { QtyStepper } from './QtyStepper';
import { ProductShareButton } from './ProductShareButton';

export function ProductInfo({ p, category, details }: { p: ProductCardData; category: string | null; details: [string, string][] }) {
  const cart = useCart();
  const wish = useWishlist();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const out = p.stock <= 0;
  const liked = wish.has(p.id);

  const stock = out ? <span className="text-danger">Currently out of stock</span> : p.stock <= 5 ? <span className="text-danger">Only {p.stock} left — order soon</span> : <span className="text-success">In stock — ready to ship</span>;

  return (
    <div>
      {category && <p className="text-[11px] uppercase tracking-luxe text-gold-600">{category}</p>}
      <h1 className="mt-2 font-serif text-3xl leading-tight text-ink md:text-[40px]">{p.name}</h1>
      <div className="mt-3 flex items-center gap-4">
        {p.rating_count > 0 ? <a href="#reviews" className="flex items-center"><Stars value={p.rating_avg} count={p.rating_count} size={16} showValue /></a> : <span className="text-xs text-ink-400">No reviews yet</span>}
        <span className="text-xs text-ink-400">SKU {p.sku}</span>
      </div>
      <Price price={p.price} original={p.original_price} discount={p.discount_percent} size="lg" className="mt-5" />
      <p className="mt-1 text-[11px] text-ink-400">Inclusive of all taxes</p>
      {p.description && <p className="mt-6 text-[15px] leading-[1.85] text-ink-500">{p.description}</p>}

      <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-gold/25 py-6">
        {details.map(([k, v]) => <div key={k}><dt className="text-[10.5px] uppercase tracking-[0.16em] text-ink-400">{k}</dt><dd className="mt-0.5 text-sm text-ink">{v}</dd></div>)}
      </dl>

      <p className="mt-5 text-sm" aria-live="polite">{stock}</p>

      <div className="mt-5 flex items-center gap-3">
        <QtyStepper value={qty} max={Math.max(p.stock, 1)} onChange={setQty} />
        <ProductShareButton name={p.name} price={p.price} image={p.image} />
        <button type="button" onClick={() => wish.toggle(p)} aria-pressed={liked} aria-label={liked ? 'Remove from wishlist' : 'Save to wishlist'} className="flex h-[46px] w-[46px] items-center justify-center border border-gold/50 bg-white transition hover:border-gold-600">
          <Heart size={19} strokeWidth={1.5} className={cn(liked && 'fill-danger text-danger')} />
        </button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <button type="button" className="btn-outline" disabled={out} onClick={() => cart.add(p, qty)}>Add to cart</button>
        <button type="button" className="btn-primary" disabled={out} onClick={() => { cart.add(p, qty, false); router.push('/checkout'); }}>Buy now</button>
      </div>

      <ul className="mt-7 grid gap-3 text-xs text-ink-500 sm:grid-cols-2">
        <li className="flex items-center gap-3"><Truck size={18} strokeWidth={1.2} className="text-gold-600" /> Dispatched in 1–2 working days</li>
        <li className="flex items-center gap-3"><ShieldCheck size={18} strokeWidth={1.2} className="text-gold-600" /> Easy 2-day returns</li>
      </ul>

      {/* sticky mobile bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-gold/30 bg-ivory-50/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <div className="min-w-0 flex-1"><p className="truncate text-xs text-ink-500">{p.name}</p><p className="font-medium text-ink">₹{p.price.toLocaleString('en-IN')}</p></div>
        <button type="button" className="btn-primary shrink-0 !px-6" disabled={out} onClick={() => cart.add(p, qty)}>{out ? 'Sold out' : 'Add to cart'}</button>
      </div>
    </div>
  );
}
