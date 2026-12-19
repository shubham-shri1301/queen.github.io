import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/cormorant-garamond';
import '@fontsource-variable/inter';
import './globals.css';
import { getSettings } from '@/lib/data';
import { isSupabaseConfigured } from '@/lib/env';
import { SITE_URL } from '@/lib/utils';
import { ServiceWorkerRegister } from '@/components/store/ServiceWorkerRegister';

export async function generateMetadata(): Promise<Metadata> {
  // Brand name comes from Admin → Store settings so titles, tabs and social cards always match the logo.
  let name = 'Queen Jewellery';
  let tagline = 'Timeless jewellery for every moment';
  if (isSupabaseConfigured()) {
    try { const s = await getSettings(); name = s.store_name || name; tagline = s.tagline || tagline; } catch { /* fall back to defaults */ }
  }
  return {
    metadataBase: new URL(SITE_URL),
    manifest: '/manifest.webmanifest',
    title: { default: `${name} — ${tagline}`, template: `%s | ${name}` },
    description: 'Premium Indian jewellery: necklaces, earrings, mangalsutra, bugadi, oxidised and men’s jewellery. Thoughtfully chosen for every moment.',
    openGraph: { type: 'website', siteName: name, locale: 'en_IN' },
    twitter: { card: 'summary_large_image' },
    robots: { index: true, follow: true },
    verification: { google: 'rTPxKniHzDyOzU2oF8Oia3yswoidCjwhwagv3Sw6a1g' },
  };
}

export const viewport: Viewport = { themeColor: '#211629', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <ServiceWorkerRegister />
        <noscript><style>{'.reveal{opacity:1!important;transform:none!important}'}</style></noscript>
        {children}
      </body>
    </html>
  );
}
