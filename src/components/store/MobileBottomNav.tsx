'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Gem, Heart, Home, Search, User } from 'lucide-react';
import { useAuth, useUI, useWishlist } from '@/components/providers/StoreProvider';
import { cn } from '@/lib/utils';

export function MobileBottomNav() {
  const path = usePathname();
  const ui = useUI();
  const wish = useWishlist();
  const { user } = useAuth();
  const item = 'relative flex min-h-[58px] flex-1 flex-col items-center justify-center gap-1 text-[10px] uppercase tracking-wider';
  const cls = (on: boolean) => cn(item, on ? 'text-gold-700' : 'text-ink-500');
  if (path.startsWith('/checkout')) return null;
  return (
    <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-gold/30 bg-ivory-50/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <Link href="/" className={cls(path === '/')}><Home size={20} strokeWidth={1.4} />Home</Link>
      <Link href="/shop" className={cls(path.startsWith('/shop') || path.startsWith('/category'))}><Gem size={20} strokeWidth={1.4} />Shop</Link>
      <button type="button" className={cls(false)} onClick={() => ui.setSearchOpen(true)}><Search size={20} strokeWidth={1.4} />Search</button>
      <Link href="/wishlist" className={cls(path === '/wishlist')}><span className="relative"><Heart size={20} strokeWidth={1.4} />{wish.ids.length > 0 && <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-600 px-1 text-[9px] text-white">{wish.ids.length}</span>}</span>Wishlist</Link>
      <Link href={user ? '/account' : '/login'} className={cls(path.startsWith('/account') || path === '/login')}><User size={20} strokeWidth={1.4} />Account</Link>
    </nav>
  );
}
