import Link from 'next/link';
import { Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { Category, StoreSettings } from '@/lib/types';
import { Logo } from './Logo';

export function Footer({ settings, categories }: { settings: StoreSettings; categories: Category[] }) {
  const wa = settings.whatsapp ? `https://wa.me/${settings.whatsapp.replace(/\D/g, '')}` : null;
  const h = 'mb-5 text-[11px] font-medium uppercase tracking-luxe text-gold-700';
  const a = 'inline-flex min-h-[32px] items-center text-sm text-ink-500 transition hover:text-ink';
  return (
    <footer className="mt-24 border-t border-gold/40 bg-ivory-100 pb-24 lg:pb-0">
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <Logo name={settings.store_name} logoUrl={settings.logo_url} />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-ink-500">{settings.tagline}</p>
          <div className="mt-6 flex gap-2">
            <a href="https://www.instagram.com/QueenJewellery.in/" target="_blank" rel="noopener noreferrer" aria-label="Instagram @QueenJewellery.in" className="flex h-11 w-11 items-center justify-center border border-gold/40 text-ink transition hover:bg-ink hover:text-ivory"><Instagram size={18} strokeWidth={1.4} /></a>
            {wa && <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="flex h-11 w-11 items-center justify-center border border-gold/40 text-ink transition hover:bg-ink hover:text-ivory"><MessageCircle size={18} strokeWidth={1.4} /></a>}
            {settings.email && <a href={`mailto:${settings.email}`} aria-label="Email" className="flex h-11 w-11 items-center justify-center border border-gold/40 text-ink transition hover:bg-ink hover:text-ivory"><Mail size={18} strokeWidth={1.4} /></a>}
          </div>
          <a href="https://www.instagram.com/QueenJewellery.in/" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs text-ink-500 transition hover:text-gold-700">@QueenJewellery.in</a>
        </div>
        <nav aria-label="Shop links">
          <h2 className={h}>Shop</h2>
          <ul>
            {categories.slice(0, 7).map((c) => <li key={c.id}><Link className={a} href={`/category/${c.slug}`}>{c.name}</Link></li>)}
            <li><Link className={a} href="/shop">All jewellery</Link></li>
          </ul>
        </nav>
        <nav aria-label="Help links">
          <h2 className={h}>Help</h2>
          <ul>
            <li><Link className={a} href="/about">About us</Link></li>
            <li><Link className={a} href="/account/orders">Track my order</Link></li>
            <li><Link className={a} href="/policies/delivery">Delivery information</Link></li>
            <li><Link className={a} href="/policies/return-policy">Returns &amp; refunds</Link></li>
            <li><Link className={a} href="/policies/privacy-policy">Privacy policy</Link></li>
            <li><Link className={a} href="/policies/terms">Terms &amp; conditions</Link></li>
            <li><Link className={a} href="/offers">Offers</Link></li>
          </ul>
        </nav>
        <div>
          <h2 className={h}>Contact</h2>
          <address className="space-y-3 text-sm not-italic text-ink-500">
            {settings.address && <p className="flex gap-3"><MapPin size={16} strokeWidth={1.4} className="mt-0.5 shrink-0 text-gold-700" />{settings.address}</p>}
            {settings.phone && <p className="flex gap-3"><Phone size={16} strokeWidth={1.4} className="mt-0.5 shrink-0 text-gold-700" /><a className="hover:text-ink" href={`tel:${settings.phone.replace(/\s/g, '')}`}>{settings.phone}</a></p>}
            {settings.email && <p className="flex gap-3"><Mail size={16} strokeWidth={1.4} className="mt-0.5 shrink-0 text-gold-700" /><a className="hover:text-ink" href={`mailto:${settings.email}`}>{settings.email}</a></p>}
          </address>
          {settings.gst_number && <p className="mt-4 text-xs text-ink-400">GSTIN: {settings.gst_number}</p>}
        </div>
      </div>
      <div className="border-t border-gold/30 py-5 text-center text-xs tracking-wide text-ink-400">© {new Date().getFullYear()} {settings.store_name}. All rights reserved.</div>
    </footer>
  );
}
