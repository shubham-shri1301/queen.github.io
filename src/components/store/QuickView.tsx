'use client';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { useState } from 'react';
import { useCart, useUI, useWishlist } from '@/components/providers/StoreProvider';
import { Img } from '@/components/ui/Img';
import { Overlay } from '@/components/ui/Modal';
import { Price } from '@/components/ui/Price';
import { Stars } from '@/components/ui/Stars';
import { cn } from '@/lib/utils';
import { QtyStepper } from './QtyStepper';

export function QuickView() {
  const { quickView: p, setQuickView } = useUI();
  const cart = useCart();
  const wish = useWishlist();
  const [qty, setQty] = useState(1);
  const close = () => { setQuickView(null); setQty(1); };
  return (
    <Overlay open={!!p} onClose={close} title="Quick view" hideHeader widthClass="max-w-3xl">
      {p && (
        <div className="grid md:grid-cols-2">
          <div className="relative aspect-[3/4] bg-ivory-100 md:aspect-[3/4]"><Img src={p.image} alt={p.name} sizes="(min-width:768px) 380px, 100vw" className="object-contain" /></div>
          <div className="flex flex-col p-6 md:p-8">
            <button onClick={close} className="mb-2 self-end text-xs uppercase tracking-[0.16em] text-ink-500 hover:text-ink" aria-label="Close quick view">Close ✕</button>
            {p.category && <p className="text-[11px] uppercase tracking-luxe text-gold-600">{p.category}</p>}
            <h2 className="mt-2 font-serif text-3xl leading-tight text-ink">{p.name}</h2>
            {p.rating_count > 0 && <div className="mt-2"><Stars value={p.rating_avg} count={p.rating_count} /></div>}
            <Price price={p.price} original={p.original_price} discount={p.discount_percent} size="lg" className="mt-3" />
            {p.description && <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-ink-500">{p.description}</p>}
            <dl className="mt-4 grid grid-cols-2 gap-2 text-xs text-ink-500">
              {p.material && <div><dt className="uppercase tracking-wider text-ink-400">Material</dt><dd className="text-ink">{p.material}</dd></div>}
              {p.colour && <div><dt className="uppercase tracking-wider text-ink-400">Colour</dt><dd className="text-ink">{p.colour}</dd></div>}
            </dl>
            <p className={cn('mt-4 text-xs', p.stock > 0 ? 'text-success' : 'text-danger')}>{p.stock <= 0 ? 'Currently out of stock' : p.stock <= 5 ? `Only ${p.stock} left` : 'In stock'}</p>
            <div className="mt-5 flex items-center gap-3">
              <QtyStepper value={qty} max={Math.max(p.stock, 1)} onChange={setQty} />
              <button className="btn-primary flex-1" disabled={p.stock <= 0} onClick={() => { cart.add(p, qty); close(); }}>Add to cart</button>
              <button type="button" aria-label="Save to wishlist" aria-pressed={wish.has(p.id)} onClick={() => wish.toggle(p)} className="flex h-[46px] w-[46px] items-center justify-center border border-gold/50 hover:bg-white">
                <Heart size={19} strokeWidth={1.5} className={cn(wish.has(p.id) && 'fill-danger text-danger')} />
              </button>
            </div>
            <Link href={`/product/${p.slug}`} onClick={close} className="btn-ghost mt-6 self-start">View full details →</Link>
          </div>
        </div>
      )}
    </Overlay>
  );
}
