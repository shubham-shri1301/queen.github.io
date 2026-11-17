import type { Metadata } from 'next';
import { ShopView, type SP } from '@/components/store/ShopView';

export const metadata: Metadata = { title: 'New arrivals', description: 'The newest pieces, just landed.', alternates: { canonical: '/new-arrivals' } };

export default async function NewArrivals({ searchParams }: { searchParams: Promise<SP> }) {
  return <ShopView title="New Arrivals" subtitle="Discover the pieces everyone is talking about." basePath="/new-arrivals" searchParams={await searchParams} preset={{ flag: 'new', sort: 'newest' }} crumbs={[{ label: 'New arrivals' }]} />;
}
