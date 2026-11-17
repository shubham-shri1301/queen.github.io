'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { BarChart3, CreditCard, ExternalLink, Gem, Image as ImageIcon, LayoutTemplate, LogOut, Menu, MessageSquareQuote, Package, Settings, ShoppingBag, Tag, Ticket, Users, UserCog, X, FolderTree, Layers } from 'lucide-react';
import { AdminToastProvider } from './AdminToast';
import { createClient } from '@/lib/supabase/client';
import type { AdminRole } from '@/lib/types';
import { cn } from '@/lib/utils';

const RoleCtx = createContext<AdminRole>('admin');
export const useAdminRole = () => useContext(RoleCtx);

const C: AdminRole[] = ['super_admin', 'admin', 'content_manager'];
const O: AdminRole[] = ['super_admin', 'admin', 'order_manager'];
const A: AdminRole[] = ['super_admin', 'admin'];
const NAV: { href: string; label: string; icon: typeof Gem; roles: AdminRole[]; group: string }[] = [
  { href: '/admin', label: 'Dashboard', icon: BarChart3, roles: ['super_admin', 'admin', 'content_manager', 'order_manager'], group: 'Overview' },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingBag, roles: O, group: 'Sales' },
  { href: '/admin/customers', label: 'Customers', icon: Users, roles: O, group: 'Sales' },
  { href: '/admin/coupons', label: 'Coupons & offers', icon: Ticket, roles: A, group: 'Sales' },
  { href: '/admin/products', label: 'Products', icon: Package, roles: C, group: 'Catalogue' },
  { href: '/admin/categories', label: 'Categories', icon: FolderTree, roles: C, group: 'Catalogue' },
  { href: '/admin/collections', label: 'Collections & styles', icon: Layers, roles: C, group: 'Catalogue' },
  { href: '/admin/homepage', label: 'Homepage builder', icon: LayoutTemplate, roles: C, group: 'Content' },
  { href: '/admin/media', label: 'Media library', icon: ImageIcon, roles: C, group: 'Content' },
  { href: '/admin/reviews', label: 'Reviews', icon: MessageSquareQuote, roles: C, group: 'Content' },
  { href: '/admin/payments', label: 'Payment settings', icon: CreditCard, roles: ['super_admin'], group: 'Store' },
  { href: '/admin/settings', label: 'Store settings', icon: Settings, roles: A, group: 'Store' },
  { href: '/admin/team', label: 'Team & roles', icon: UserCog, roles: ['super_admin'], group: 'Store' },
];

const ROLE_LABEL: Record<AdminRole, string> = { super_admin: 'Super Admin', admin: 'Admin', content_manager: 'Content Manager', order_manager: 'Order Manager' };

export function AdminShell({ role, email, storeName, children }: { role: AdminRole; email: string; storeName: string; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [path]);

  const items = NAV.filter((n) => n.roles.includes(role));
  const groups = [...new Set(items.map((i) => i.group))];
  const active = (href: string) => (href === '/admin' ? path === '/admin' : path.startsWith(href));

  const nav = (
    <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Admin">
      {groups.map((g) => (
        <div key={g} className="mb-5">
          <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory/40">{g}</p>
          {items.filter((i) => i.group === g).map((i) => (
            <Link key={i.href} href={i.href} aria-current={active(i.href) ? 'page' : undefined}
              className={cn('flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition', active(i.href) ? 'bg-gold/20 text-gold-300' : 'text-ivory/75 hover:bg-white/5 hover:text-ivory')}>
              <i.icon size={17} strokeWidth={1.6} />{i.label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );

  async function signOut() {
    await createClient().auth.signOut();
    router.replace('/admin/login');
    router.refresh();
  }

  return (
    <RoleCtx.Provider value={role}>
      <AdminToastProvider>
        <div className="min-h-screen bg-ivory-100 lg:grid lg:grid-cols-[250px_1fr]">
          <aside className="sticky top-0 hidden h-screen flex-col bg-ink lg:flex print:hidden">
            <div className="flex items-center gap-2 border-b border-white/10 px-5 py-5"><Gem className="text-gold" size={20} strokeWidth={1.4} /><span className="font-serif text-lg tracking-wide text-ivory">{storeName}</span></div>
            {nav}
          </aside>

          {open && (
            <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
              <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
              <aside className="relative flex h-full w-[270px] animate-slide-right flex-col bg-ink">
                <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                  <span className="font-serif text-lg text-ivory">{storeName}</span>
                  <button onClick={() => setOpen(false)} aria-label="Close menu" className="text-ivory/70"><X size={20} /></button>
                </div>
                {nav}
              </aside>
            </div>
          )}

          <div className="min-w-0">
            <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-ink/10 bg-white/90 px-4 py-3 backdrop-blur print:hidden md:px-6">
              <button className="a-btn !px-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={18} /></button>
              <div className="flex-1" />
              <Link href="/" target="_blank" className="a-btn hidden sm:inline-flex"><ExternalLink size={14} />View store</Link>
              <div className="hidden text-right leading-tight sm:block">
                <p className="max-w-[200px] truncate text-xs text-ink-700">{email}</p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-700">{ROLE_LABEL[role]}</p>
              </div>
              <button className="a-btn" onClick={signOut}><LogOut size={14} /><span className="hidden sm:inline">Sign out</span></button>
            </header>
            <main className="mx-auto max-w-[1400px] p-4 md:p-6">{children}</main>
          </div>
        </div>
      </AdminToastProvider>
    </RoleCtx.Provider>
  );
}
