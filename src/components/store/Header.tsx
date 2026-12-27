'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Heart, Menu, Search, ShoppingBag, User, X, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth, useCart, useUI, useWishlist } from '@/components/providers/StoreProvider';
import { Img } from '@/components/ui/Img';
import { Overlay } from '@/components/ui/Modal';
import type { Category, StoreSettings } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Logo } from './Logo';

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/shop', label: 'Shop', mega: true },
  { href: '/collections', label: 'Collections' },
  { href: '/new-arrivals', label: 'New Arrivals' },
  { href: '/offers', label: 'Offers' },
  { href: '/about', label: 'About Us' },
];

const Badge = ({ n }: { n: number }) => n > 0 ? <span className="absolute -right-0.5 top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-gold-600 px-1 text-[10px] font-medium text-white">{n > 99 ? '99+' : n}</span> : null;

export function Header({ settings, categories }: { settings: StoreSettings; categories: Category[] }) {
  const path = usePathname();
  const ui = useUI();
  const cart = useCart();
  const wish = useWishlist();
  const { user } = useAuth();
  const [compact, setCompact] = useState(false);
  const [mega, setMega] = useState(false);

  useEffect(() => {
    // Hysteresis: the header shrinks by ~70px, which shifts the page. Using two different thresholds (shrink > 140, grow < 40)
    // makes it impossible for that shift to flip the state back and forth (the "shaking" while scrolling near the top).
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        setCompact((c) => (c ? y > 40 : y > 140));
      });
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', on); };
  }, []);
  useEffect(() => { setMega(false); ui.setMenuOpen(false); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [path]);

  const active = (href: string) => (href === '/' ? path === '/' : path.startsWith(href));
  const icon = 'relative flex h-11 w-11 items-center justify-center text-ink transition hover:text-gold-700';

  return (
    <header className={cn('sticky top-0 z-40 border-b border-gold/25 bg-ivory/95 backdrop-blur transition-all duration-300', compact && 'shadow-soft')} onMouseLeave={() => setMega(false)}>
      <div className={cn('container-x flex items-center justify-between transition-all duration-300', compact ? 'h-14 md:h-[60px]' : 'h-16 md:h-[84px]')}>
        <div className="flex items-center gap-1 lg:hidden">
          <button type="button" className={icon} aria-label="Open menu" onClick={() => ui.setMenuOpen(true)}><Menu size={22} strokeWidth={1.4} /></button>
        </div>
        <div className={cn('shrink-0 transition-transform duration-300 max-lg:absolute max-lg:left-1/2 max-lg:-translate-x-1/2', compact && 'lg:origin-left lg:scale-90')}>
          <Logo name={settings.store_name} />
        </div>
        <nav aria-label="Primary" className="hidden min-w-0 items-center gap-4 px-3 lg:flex xl:gap-9">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onMouseEnter={() => setMega(!!n.mega)} aria-current={active(n.href) ? 'page' : undefined}
              className={cn('relative whitespace-nowrap py-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ink transition hover:text-gold-700 xl:text-[12px] xl:tracking-[0.2em]', 'after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-gold-600 after:transition-transform hover:after:scale-x-100', active(n.href) && 'text-gold-700 after:scale-x-100')}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center">
          <button type="button" className={icon} aria-label="Search" onClick={() => ui.setSearchOpen(true)}><Search size={21} strokeWidth={1.4} /></button>
          <Link href="/wishlist" className={cn(icon, 'max-lg:hidden')} aria-label={`Wishlist (${wish.ids.length})`}><Heart size={21} strokeWidth={1.4} /><Badge n={wish.ids.length} /></Link>
          <Link href={user ? '/account' : '/login'} className={cn(icon, 'max-lg:hidden')} aria-label={user ? 'My account' : 'Sign in'}><User size={21} strokeWidth={1.4} /></Link>
          <button type="button" className={icon} aria-label={`Open cart (${cart.count} items)`} onClick={() => ui.setCartOpen(true)}><ShoppingBag size={21} strokeWidth={1.4} /><Badge n={cart.count} /></button>
        </div>
      </div>

      {/* category row */}
      <nav aria-label="Categories" className={cn('no-scrollbar hidden border-t border-gold/15 transition-all duration-300 lg:block', compact ? 'max-h-0 overflow-hidden border-transparent opacity-0' : 'max-h-14 overflow-x-auto opacity-100')}>
        {/* w-max + min-w-full: centred when it fits, scrolls sideways (never wraps to a 2nd line) when category names are long */}
        <ul className="container-x mx-auto flex w-max min-w-full items-center justify-center gap-6 xl:gap-9">
          {categories.map((c) => (
            <li key={c.id} className="min-w-0">
              <Link href={`/category/${c.slug}`} className={cn('block whitespace-nowrap py-3 text-[11.5px] uppercase tracking-[0.18em] text-ink-500 transition hover:text-gold-700', path === `/category/${c.slug}` && 'text-gold-700')}>{c.name}</Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* mega menu */}
      <div className={cn('absolute inset-x-0 top-full hidden border-b border-gold/25 bg-ivory-50 shadow-lift transition-all duration-300 lg:block', mega ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0')} onMouseEnter={() => setMega(true)}>
        <div className="container-x grid grid-cols-5 gap-x-6 gap-y-8 py-9 xl:grid-cols-10">
          {categories.map((c) => (
            <Link key={c.id} href={`/category/${c.slug}`} className="group text-center" tabIndex={mega ? 0 : -1}>
              <span className="relative mx-auto block aspect-square w-full max-w-[110px] overflow-hidden rounded-full border border-gold/40 bg-ivory-200">
                <Img src={c.image_url} alt={c.name} sizes="110px" className="transition duration-700 group-hover:scale-110" />
              </span>
              <span className="mt-3 block text-[11px] uppercase leading-tight tracking-[0.16em] text-ink group-hover:text-gold-700">{c.name}</span>
            </Link>
          ))}
        </div>
      </div>

      <MobileMenu categories={categories} />
    </header>
  );
}

function MobileMenu({ categories }: { categories: Category[] }) {
  const ui = useUI();
  const { user, signOut } = useAuth();
  const close = () => ui.setMenuOpen(false);
  return (
    <Overlay open={ui.menuOpen} onClose={close} side="left" title="Menu" widthClass="max-w-[88vw] sm:max-w-sm">
      <nav aria-label="Mobile" className="pb-8">
        <ul className="border-b border-gold/20 py-2">
          {NAV.map((n) => <li key={n.href}><Link href={n.href} onClick={close} className="flex min-h-[48px] items-center justify-between px-5 text-[13px] font-medium uppercase tracking-[0.2em] text-ink">{n.label}<ChevronRight size={16} className="text-gold-600" /></Link></li>)}
        </ul>
        <p className="px-5 pb-1 pt-6 text-[11px] uppercase tracking-luxe text-gold-600">Shop by category</p>
        <ul className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 p-3">
          {categories.map((c) => (
            <li key={c.id} className="min-w-0">
              <Link href={`/category/${c.slug}`} onClick={close} className="flex min-w-0 flex-col items-center gap-1.5 border border-gold/25 bg-white p-2 text-center">
                <span className="relative block h-9 w-9 shrink-0 overflow-hidden rounded-full bg-ivory-200"><Img src={c.image_url} alt="" sizes="36px" /></span>
                <span className="min-w-0 max-w-full text-[10px] uppercase leading-tight tracking-[0.08em] text-ink">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="space-y-1 border-t border-gold/20 px-2 pt-3">
          <Link href="/wishlist" onClick={close} className="flex min-h-[46px] items-center gap-3 px-3 text-sm text-ink"><Heart size={18} strokeWidth={1.4} /> Wishlist</Link>
          {user ? (
            <>
              <Link href="/account" onClick={close} className="flex min-h-[46px] items-center gap-3 px-3 text-sm text-ink"><User size={18} strokeWidth={1.4} /> My account</Link>
              <button type="button" onClick={() => { close(); signOut(); }} className="flex min-h-[46px] w-full items-center gap-3 px-3 text-sm text-ink-500"><X size={18} strokeWidth={1.4} /> Sign out</button>
            </>
          ) : (
            <Link href="/login" onClick={close} className="flex min-h-[46px] items-center gap-3 px-3 text-sm text-ink"><User size={18} strokeWidth={1.4} /> Sign in / Register</Link>
          )}
        </div>
      </nav>
    </Overlay>
  );
}
