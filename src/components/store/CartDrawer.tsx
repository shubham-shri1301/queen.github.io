'use client';
import Link from 'next/link';
import { Heart, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useCart, useUI, useWishlist } from '@/components/providers/StoreProvider';
import { Img } from '@/components/ui/Img';
import { Overlay } from '@/components/ui/Modal';
import { Price } from '@/components/ui/Price';
import { createClient } from '@/lib/supabase/client';
import type { ProductCardData, StoreSettings } from '@/lib/types';
import { FALLBACK_IMG, formatPrice, sortedMedia, toCard } from '@/lib/utils';
import type { Product } from '@/lib/types';
import { QtyStepper } from './QtyStepper';
import { shippingFor, useCoupon } from './useCoupon';

export function CartDrawer({ settings }: { settings: StoreSettings }) {
  const ui = useUI();
  const cart = useCart();
  const wish = useWishlist();
  const coupon = useCoupon();
  const [code, setCode] = useState('');
  const [rec, setRec] = useState<ProductCardData[]>([]);
  const [recFailed, setRecFailed] = useState(false);
  const [tick, setTick] = useState(0);
  const close = () => ui.setCartOpen(false);

  useEffect(() => {
    if (!ui.cartOpen) return;
    let alive = true;
    setRecFailed(false);
    createClient().from('products').select('*, product_media(*), categories(name,slug)').eq('is_active', true).gt('stock', 0).order('sold_count', { ascending: false }).limit(12)
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) { setRecFailed(true); return; }
        const inCart = new Set(cart.lines.map((l) => l.product_id));
        setRec(((data ?? []) as Product[]).filter((p) => !inCart.has(p.id)).slice(0, 4).map((p) => toCard({ ...p, product_media: sortedMedia(p.product_media) })));
      });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui.cartOpen, tick]);

  const after = Math.max(cart.subtotal - coupon.discount, 0);
  const ship = shippingFor(after, Number(settings.shipping_fee), Number(settings.free_shipping_above));
  const toFree = Number(settings.free_shipping_above) - after;

  return (
    <Overlay open={ui.cartOpen} onClose={close} side="right" title={`Your cart${cart.count ? ` (${cart.count})` : ''}`} widthClass="max-w-[440px]">
      {cart.lines.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center px-8 py-16 text-center">
          <ShoppingBag size={34} strokeWidth={1.1} className="text-gold" />
          <p className="mt-4 font-serif text-2xl text-ink">Your cart is empty</p>
          <p className="mt-2 text-sm text-ink-500">Discover something you’ll wear for years.</p>
          <Link href="/shop" onClick={close} className="btn-primary mt-6">Shop collection</Link>
          {rec.length > 0 && <Recs items={rec} onClose={close} />}
        </div>
      ) : (
        <div className="flex min-h-full flex-col">
          {Number(settings.free_shipping_above) > 0 && (
            <div className="border-b border-gold/20 bg-ivory-100 px-5 py-3 text-center text-xs text-ink-700">
              {toFree > 0 ? <>Add <b>{formatPrice(toFree)}</b> more for free shipping</> : <>You’ve unlocked <b>free shipping</b> ✨</>}
              <div className="mx-auto mt-2 h-1 max-w-[260px] overflow-hidden rounded bg-gold/20"><div className="h-full bg-gold transition-all duration-500" style={{ width: `${Math.min(100, (after / Number(settings.free_shipping_above)) * 100)}%` }} /></div>
            </div>
          )}
          <ul className="divide-y divide-gold/20 px-5">
            {cart.lines.map((l) => (
              <li key={l.product_id} className="flex gap-4 py-5">
                <Link href={`/product/${l.slug}`} onClick={close} className="relative block h-28 w-[88px] shrink-0 overflow-hidden bg-ivory-200"><Img src={l.image || FALLBACK_IMG} alt={l.name} sizes="88px" /></Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link href={`/product/${l.slug}`} onClick={close} className="line-clamp-2 text-sm text-ink hover:text-gold-700">{l.name}</Link>
                  <Price price={l.price} original={l.original_price} size="sm" className="mt-1" />
                  {l.stock <= 0 && <p className="mt-1 text-xs text-danger">Out of stock — remove to continue</p>}
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <QtyStepper small value={l.quantity} max={Math.max(l.stock, 1)} onChange={(n) => cart.setQty(l.product_id, n)} />
                    <div className="flex">
                      <button type="button" aria-label={`Move ${l.name} to wishlist`} title="Move to wishlist" className="flex h-10 w-10 items-center justify-center text-ink-500 hover:text-gold-700"
                        onClick={() => { if (!wish.has(l.product_id)) wish.toggle({ id: l.product_id, slug: l.slug, name: l.name, price: l.price, original_price: l.original_price, image: l.image, stock: l.stock } as ProductCardData); cart.remove(l.product_id); }}>
                        <Heart size={17} strokeWidth={1.4} className={wish.has(l.product_id) ? 'fill-danger text-danger' : ''} />
                      </button>
                      <button type="button" aria-label={`Remove ${l.name}`} className="flex h-10 w-10 items-center justify-center text-ink-500 hover:text-danger" onClick={() => cart.remove(l.product_id)}><Trash2 size={17} strokeWidth={1.4} /></button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="border-t border-gold/20 px-5 py-4">
            {coupon.code ? (
              <div className="flex items-center justify-between rounded-sm border border-success/40 bg-success/5 px-3 py-2.5 text-sm"><span className="flex items-center gap-2 text-success"><Tag size={15} /> {coupon.code} applied</span><button type="button" className="text-xs uppercase tracking-wider text-ink-500 hover:text-danger" onClick={coupon.remove}>Remove</button></div>
            ) : (
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); coupon.apply(code); }}>
                <label htmlFor="cart-coupon" className="sr-only">Coupon code</label>
                <input id="cart-coupon" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Coupon code" className="field !py-2.5 uppercase" />
                <button className="btn-outline btn-sm shrink-0" disabled={coupon.busy || !code.trim()}>{coupon.busy ? '…' : 'Apply'}</button>
              </form>
            )}
            {coupon.message && !coupon.code && <p className="field-error">{coupon.message}</p>}
          </div>

          <div className="mt-auto border-t border-gold/30 bg-ivory-50 px-5 py-5">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink-500">Subtotal</dt><dd>{formatPrice(cart.subtotal)}</dd></div>
              {coupon.discount > 0 && <div className="flex justify-between text-success"><dt>Discount</dt><dd>− {formatPrice(coupon.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-ink-500">Shipping</dt><dd>{ship === 0 ? 'Free' : formatPrice(ship)}</dd></div>
              <div className="flex justify-between border-t border-gold/25 pt-3 font-serif text-xl"><dt>Estimated total</dt><dd>{formatPrice(after + ship)}</dd></div>
            </dl>
            <Link href="/checkout" onClick={close} className="btn-primary mt-4 w-full" aria-disabled={cart.lines.some((l) => l.stock <= 0)}>Checkout</Link>
            <button type="button" onClick={close} className="btn-ghost mt-3 w-full justify-center">Continue shopping</button>
          </div>

          {recFailed ? (
            <div className="px-5 pb-6 text-center text-xs text-ink-500">Couldn’t load suggestions. <button className="underline" onClick={() => setTick((t) => t + 1)}>Retry</button></div>
          ) : rec.length > 0 && <Recs items={rec} onClose={close} />}
        </div>
      )}
    </Overlay>
  );
}

function Recs({ items, onClose }: { items: ProductCardData[]; onClose: () => void }) {
  return (
    <section className="w-full border-t border-gold/20 px-5 py-6" aria-label="You may also like">
      <h3 className="mb-4 text-center text-[11px] font-medium uppercase tracking-luxe text-gold-600">You may also like</h3>
      <ul className="grid grid-cols-2 gap-3">
        {items.map((p) => (
          <li key={p.id}>
            <Link href={`/product/${p.slug}`} onClick={onClose} className="block text-left">
              <span className="relative block aspect-square overflow-hidden bg-ivory-200"><Img src={p.image} alt={p.name} sizes="180px" /></span>
              <span className="mt-2 line-clamp-1 block text-xs text-ink">{p.name}</span>
              <span className="text-xs text-ink-500">{formatPrice(p.price)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
