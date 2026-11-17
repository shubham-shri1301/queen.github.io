import type { Metadata } from 'next';
import { ShopView, type SP } from '@/components/store/ShopView';
import { getSettings } from '@/lib/data';

export const metadata: Metadata = { title: 'Offers', description: 'Jewellery on offer — save on handpicked pieces.', alternates: { canonical: '/offers' } };

export default async function Offers({ searchParams }: { searchParams: Promise<SP> }) {
  const s = await getSettings();
  return <ShopView title="Offers" subtitle={s.announcement || 'Handpicked pieces at special prices.'} basePath="/offers" searchParams={await searchParams} preset={{ flag: 'sale', sort: 'featured' }} crumbs={[{ label: 'Offers' }]} />;
}
