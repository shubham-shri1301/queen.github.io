'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import type { CartLine, ProductCardData } from '@/lib/types';
import { FALLBACK_IMG, errMsg, sortedMedia } from '@/lib/utils';

// ── Toasts / UI state ───────────────────────────────────────────────
type Toast = { id: number; message: string; tone: 'success' | 'error' | 'info' };
type UI = {
  cartOpen: boolean; setCartOpen: (v: boolean) => void;
  searchOpen: boolean; setSearchOpen: (v: boolean) => void;
  menuOpen: boolean; setMenuOpen: (v: boolean) => void;
  quickView: ProductCardData | null; setQuickView: (p: ProductCardData | null) => void;
  toast: (message: string, tone?: Toast['tone']) => void;
};
const UICtx = createContext<UI | null>(null);

// ── Auth ────────────────────────────────────────────────────────────
type Auth = { user: User | null; loading: boolean; signOut: () => Promise<void> };
const AuthCtx = createContext<Auth | null>(null);

// ── Cart ────────────────────────────────────────────────────────────
type Cart = {
  lines: CartLine[]; count: number; subtotal: number; ready: boolean;
  add: (p: ProductCardData, qty?: number, openDrawer?: boolean) => void;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
};
const CartCtx = createContext<Cart | null>(null);

// ── Wishlist ────────────────────────────────────────────────────────
type Wishlist = { ids: string[]; has: (id: string) => boolean; toggle: (p: ProductCardData) => void; remove: (id: string) => void; ready: boolean };
const WishCtx = createContext<Wishlist | null>(null);

const CART_KEY = 'queen.cart.v1';
const WISH_KEY = 'queen.wishlist.v1';

const read = <T,>(key: string, fallback: T): T => {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
};
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ } };

const lineFrom = (p: ProductCardData, quantity: number): CartLine => ({
  product_id: p.id, quantity, slug: p.slug, name: p.name, price: p.price, original_price: p.original_price, image: p.image, stock: p.stock,
});

export function StoreProvider({ children }: { children: ReactNode }) {
  const supabase = useMemo(() => createClient(), []);

  // UI
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [quickView, setQuickView] = useState<ProductCardData | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);
  const toast = useCallback((message: string, tone: Toast['tone'] = 'success') => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  // Auth
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Cart + wishlist (guest = localStorage, signed-in = database, merged on login)
  const [lines, setLines] = useState<CartLine[]>([]);
  const [wish, setWish] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const userRef = useRef<User | null>(null);
  userRef.current = user;

  const loadFromDb = useCallback(async (uid: string) => {
    const [{ data: cartRows }, { data: wishRows }] = await Promise.all([
      supabase.from('cart_items').select('quantity, products(id, slug, name, price, original_price, stock, is_active, product_media(url, media_type, sort_order))').eq('user_id', uid),
      supabase.from('wishlist_items').select('product_id').eq('user_id', uid),
    ]);
    const dbLines: CartLine[] = [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const r of (cartRows ?? []) as any[]) {
      const p = r.products;
      if (!p || !p.is_active) continue;
      const img = sortedMedia(p.product_media).find((m) => m.media_type === 'image')?.url ?? FALLBACK_IMG;
      dbLines.push({ product_id: p.id, quantity: r.quantity, slug: p.slug, name: p.name, price: Number(p.price), original_price: p.original_price == null ? null : Number(p.original_price), image: img, stock: p.stock });
    }
    // merge guest cart into account cart
    const local = read<CartLine[]>(CART_KEY, []);
    const merged = new Map(dbLines.map((l) => [l.product_id, l]));
    for (const l of local) {
      const ex = merged.get(l.product_id);
      merged.set(l.product_id, ex ? { ...ex, quantity: Math.min(ex.quantity + l.quantity, Math.max(ex.stock, 1)) } : l);
    }
    const final = [...merged.values()];
    if (local.length) {
      await supabase.from('cart_items').upsert(final.map((l) => ({ user_id: uid, product_id: l.product_id, quantity: l.quantity })), { onConflict: 'user_id,product_id' });
      write(CART_KEY, []);
    }
    setLines(final);

    const dbWish = ((wishRows ?? []) as { product_id: string }[]).map((r) => r.product_id);
    const localWish = read<string[]>(WISH_KEY, []);
    const allWish = [...new Set([...dbWish, ...localWish])];
    if (localWish.length) {
      await supabase.from('wishlist_items').upsert(allWish.map((id) => ({ user_id: uid, product_id: id })), { onConflict: 'user_id,product_id' });
      write(WISH_KEY, []);
    }
    setWish(allWish);
  }, [supabase]);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      const u = data.session?.user ?? null;
      setUser(u);
      setAuthLoading(false);
      if (u) await loadFromDb(u.id).catch(() => undefined);
      else { setLines(read<CartLine[]>(CART_KEY, [])); setWish(read<string[]>(WISH_KEY, [])); }
      if (alive) setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange(async (event, session) => {
      const u = session?.user ?? null;
      const prev = userRef.current;
      setUser(u);
      if (event === 'SIGNED_IN' && u && u.id !== prev?.id) await loadFromDb(u.id).catch(() => undefined);
      if (event === 'SIGNED_OUT') { setLines([]); setWish([]); write(CART_KEY, []); }
    });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, [supabase, loadFromDb]);

  // persist guest state
  useEffect(() => { if (ready && !user) write(CART_KEY, lines); }, [lines, user, ready]);
  useEffect(() => { if (ready && !user) write(WISH_KEY, wish); }, [wish, user, ready]);

  // keep snapshots fresh (price / stock / availability) whenever the cart is first loaded
  const refreshed = useRef(false);
  useEffect(() => {
    if (!ready || refreshed.current || lines.length === 0) return;
    refreshed.current = true;
    supabase.from('products').select('id, price, original_price, stock, is_active').in('id', lines.map((l) => l.product_id)).then(({ data }) => {
      if (!data) return;
      const map = new Map((data as { id: string; price: number; original_price: number | null; stock: number }[]).map((p) => [p.id, p]));
      setLines((cur) => cur.filter((l) => map.has(l.product_id)).map((l) => {
        const p = map.get(l.product_id)!;
        return { ...l, price: Number(p.price), original_price: p.original_price == null ? null : Number(p.original_price), stock: p.stock };
      }));
    });
  }, [ready, lines, supabase]);

  const dbSync = useCallback((fn: (uid: string) => PromiseLike<unknown>) => {
    const u = userRef.current;
    if (u) Promise.resolve(fn(u.id)).catch((e) => toast(errMsg(e), 'error'));
  }, [toast]);

  const cart: Cart = useMemo(() => ({
    lines, ready,
    count: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal: lines.reduce((n, l) => n + l.price * l.quantity, 0),
    add: (p, qty = 1, openDrawer = true) => {
      if (p.stock <= 0) { toast('This piece is currently out of stock', 'error'); return; }
      const existing = lines.find((l) => l.product_id === p.id);
      const nextQty = Math.min((existing?.quantity ?? 0) + qty, p.stock);
      if (existing && existing.quantity >= p.stock) { toast(`Only ${p.stock} available`, 'info'); }
      setLines(existing ? lines.map((l) => (l.product_id === p.id ? { ...l, quantity: nextQty, stock: p.stock } : l)) : [...lines, lineFrom(p, nextQty)]);
      dbSync((uid) => supabase.from('cart_items').upsert({ user_id: uid, product_id: p.id, quantity: nextQty }, { onConflict: 'user_id,product_id' }).then(({ error }) => { if (error) throw error; }));
      if (openDrawer) setCartOpen(true); else toast('Added to cart');
    },
    setQty: (id, qty) => {
      const l = lines.find((x) => x.product_id === id);
      if (!l) return;
      if (qty <= 0) { cart.remove(id); return; }
      const q = Math.min(qty, Math.max(l.stock, 1));
      setLines(lines.map((x) => (x.product_id === id ? { ...x, quantity: q } : x)));
      dbSync((uid) => supabase.from('cart_items').update({ quantity: q }).eq('user_id', uid).eq('product_id', id).then(({ error }) => { if (error) throw error; }));
    },
    remove: (id) => {
      setLines((cur) => cur.filter((l) => l.product_id !== id));
      dbSync((uid) => supabase.from('cart_items').delete().eq('user_id', uid).eq('product_id', id).then(({ error }) => { if (error) throw error; }));
    },
    clear: () => {
      setLines([]); write(CART_KEY, []);
      dbSync((uid) => supabase.from('cart_items').delete().eq('user_id', uid).then(({ error }) => { if (error) throw error; }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [lines, ready, supabase, dbSync, toast]);

  const wishlist: Wishlist = useMemo(() => ({
    ids: wish, ready,
    has: (id) => wish.includes(id),
    toggle: (p) => {
      if (wish.includes(p.id)) {
        setWish(wish.filter((x) => x !== p.id));
        dbSync((uid) => supabase.from('wishlist_items').delete().eq('user_id', uid).eq('product_id', p.id).then(({ error }) => { if (error) throw error; }));
        toast('Removed from wishlist', 'info');
      } else {
        setWish([...wish, p.id]);
        dbSync((uid) => supabase.from('wishlist_items').upsert({ user_id: uid, product_id: p.id }, { onConflict: 'user_id,product_id' }).then(({ error }) => { if (error) throw error; }));
        toast('Saved to wishlist');
      }
    },
    remove: (id) => {
      setWish((cur) => cur.filter((x) => x !== id));
      dbSync((uid) => supabase.from('wishlist_items').delete().eq('user_id', uid).eq('product_id', id).then(({ error }) => { if (error) throw error; }));
    },
  }), [wish, ready, supabase, dbSync, toast]);

  const auth: Auth = useMemo(() => ({
    user, loading: authLoading,
    signOut: async () => { await supabase.auth.signOut(); window.location.href = '/'; },
  }), [user, authLoading, supabase]);

  const ui: UI = useMemo(() => ({ cartOpen, setCartOpen, searchOpen, setSearchOpen, menuOpen, setMenuOpen, quickView, setQuickView, toast }),
    [cartOpen, searchOpen, menuOpen, quickView, toast]);

  // lock page scroll while an overlay is open
  useEffect(() => {
    const lock = cartOpen || searchOpen || menuOpen || !!quickView;
    document.documentElement.style.overflow = lock ? 'hidden' : '';
    return () => { document.documentElement.style.overflow = ''; };
  }, [cartOpen, searchOpen, menuOpen, quickView]);

  return (
    <UICtx.Provider value={ui}>
      <AuthCtx.Provider value={auth}>
        <CartCtx.Provider value={cart}>
          <WishCtx.Provider value={wishlist}>
            {children}
            <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite">
              {toasts.map((t) => (
                <div key={t.id} role="status"
                  className={`pointer-events-auto animate-fade-up rounded-sm border px-5 py-3 text-sm shadow-lift ${t.tone === 'error' ? 'border-danger/40 bg-white text-danger' : 'border-gold/40 bg-ink text-ivory'}`}>
                  {t.message}
                </div>
              ))}
            </div>
          </WishCtx.Provider>
        </CartCtx.Provider>
      </AuthCtx.Provider>
    </UICtx.Provider>
  );
}

const need = <T,>(v: T | null): T => { if (!v) throw new Error('Store provider missing'); return v; };
export const useUI = () => need(useContext(UICtx));
export const useAuth = () => need(useContext(AuthCtx));
export const useCart = () => need(useContext(CartCtx));
export const useWishlist = () => need(useContext(WishCtx));
