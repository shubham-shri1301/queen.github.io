import type { Metadata } from 'next';
import { ShopView, type SP } from '@/components/store/ShopView';

export const metadata: Metadata = { title: 'Shop all jewellery', description: 'Browse necklaces, earrings, rings, bracelets, mangalsutra, bugadi, anklets and more.', alternates: { canonical: '/shop' } };

export default async function ShopPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  return <ShopView title={q ? `Results for “${q}”` : 'Shop all jewellery'} subtitle={q ? undefined : 'Timeless pieces, thoughtfully chosen for every moment.'} basePath="/shop" searchParams={sp} crumbs={[{ label: 'Shop' }]} />;
}
