'use client';
import Link from 'next/link';
import { Heart, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useCart, useWishlist } from '@/components/providers/StoreProvider';
import { Img } from '@/components/ui/Img';
import { Price } from '@/components/ui/Price';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { ProductGridSkeleton } from '@/components/ui/Skeleton';
import { createClient } from '@/lib/supabase/client';
import type { Product, ProductCardData } from '@/lib/types';
import { sortedMedia, toCard } from '@/lib/utils';

export function WishlistView() {
  const wish = useWishlist();
  const cart = useCart();
  const [items, setItems] = useState<ProductCardData[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tick, setTick] = useState(0);
  const key = wish.ids.join(',');

  useEffect(() => {
    if (!wish.ready) return;
    if (!wish.ids.length) { setItems([]); return; }
    let alive = true;
    setFailed(false);
    createClient().from('products').select('*, product_media(*), categories(name,slug)').in('id', wish.ids).eq('is_active', true).then(({ data, error }) => {
      if (!alive) return;
      if (error) { setFailed(true); return; }
      setItems(((data ?? []) as Product[]).map((p) => toCard({ ...p, product_media: sortedMedia(p.product_media) })));
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wish.ready, key, tick]);

  if (failed) return <ErrorState title="Couldn’t load your wishlist" onRetry={() => setTick((t) => t + 1)} />;
  if (!wish.ready || items === null) return <ProductGridSkeleton count={4} />;
  const shown = items.filter((p) => wish.ids.includes(p.id));
  if (!shown.length) return <EmptyState title="Your wishlist is empty" text="Tap the heart on any piece to save it here." action={{ href: '/shop', label: 'Discover jewellery' }} />;
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {shown.map((p) => (
        <li key={p.id} className="flex gap-4 border border-gold/25 bg-white p-3 md:p-4">
          <Link href={`/product/${p.slug}`} className="relative block h-36 w-28 shrink-0 overflow-hidden bg-ivory-200"><Img src={p.image} alt={p.name} sizes="112px" /></Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <Link href={`/product/${p.slug}`} className="line-clamp-2 text-sm text-ink hover:text-gold-700">{p.name}</Link>
            <Price price={p.price} original={p.original_price} discount={p.discount_percent} className="mt-1.5" />
            <p className={`mt-1 text-xs ${p.stock > 0 ? 'text-success' : 'text-danger'}`}>{p.stock > 0 ? 'In stock' : 'Out of stock'}</p>
            <div className="mt-auto flex items-center gap-2 pt-3">
              <button type="button" className="btn-primary btn-sm flex-1" disabled={p.stock <= 0} onClick={() => cart.add(p)}>Add to cart</button>
              <button type="button" aria-label={`Remove ${p.name} from wishlist`} className="flex h-[38px] w-[38px] items-center justify-center border border-gold/40 text-ink-500 hover:text-danger" onClick={() => wish.remove(p.id)}><Trash2 size={16} strokeWidth={1.4} /></button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export const WishlistIcon = Heart;
