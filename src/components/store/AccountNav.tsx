'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/components/providers/StoreProvider';
import { cn } from '@/lib/utils';

const LINKS = [{ href: '/account', label: 'Overview' }, { href: '/account/orders', label: 'My orders' }, { href: '/wishlist', label: 'Wishlist' }, { href: '/account/addresses', label: 'Addresses' }, { href: '/account/profile', label: 'Profile' }];

export function AccountNav() {
  const path = usePathname();
  const { signOut } = useAuth();
  return (
    <nav aria-label="Account" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto border-b border-gold/25 px-4 lg:mx-0 lg:flex-col lg:gap-0 lg:border-b-0 lg:border-r lg:px-0 lg:pr-6">
      {LINKS.map((l) => {
        const on = l.href === '/account' ? path === l.href : path.startsWith(l.href);
        return <Link key={l.href} href={l.href} aria-current={on ? 'page' : undefined} className={cn('flex min-h-[46px] shrink-0 items-center whitespace-nowrap px-4 text-[12px] font-medium uppercase tracking-[0.18em] transition lg:px-0', on ? 'border-b-2 border-gold-600 text-ink lg:border-b-0 lg:text-gold-700' : 'text-ink-500 hover:text-ink')}>{l.label}</Link>;
      })}
      <button type="button" onClick={signOut} className="flex min-h-[46px] shrink-0 items-center whitespace-nowrap px-4 text-[12px] font-medium uppercase tracking-[0.18em] text-ink-500 hover:text-danger lg:px-0">Sign out</button>
    </nav>
  );
}
