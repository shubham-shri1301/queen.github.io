'use client';
import type { ReactNode } from 'react';
import type { Category, StoreSettings } from '@/lib/types';
import { CartDrawer } from './CartDrawer';
import { Footer } from './Footer';
import { Header } from './Header';
import { MobileBottomNav } from './MobileBottomNav';
import { QuickView } from './QuickView';
import { SearchOverlay } from './SearchOverlay';
import { PromoPopup } from './PromoPopup';

export function StoreChrome({ settings, categories, children }: { settings: StoreSettings; categories: Category[]; children: ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:bg-ink focus:px-4 focus:py-2 focus:text-ivory">Skip to content</a>
      {settings.announcement && (
        <div className="bg-ink px-4 py-2 text-center text-[11px] uppercase tracking-[0.2em] text-ivory/90" role="note">{settings.announcement}</div>
      )}
      <Header settings={settings} categories={categories} />
      <main id="main">{children}</main>
      <Footer settings={settings} categories={categories} />
      <MobileBottomNav />
      <SearchOverlay categories={categories} />
      <CartDrawer settings={settings} />
      <QuickView />
      <PromoPopup logoUrl={settings.logo_url} />
    </>
  );
}
