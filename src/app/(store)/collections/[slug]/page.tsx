import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ShopView, type SP } from '@/components/store/ShopView';
import { getCollectionBySlug } from '@/lib/data';

type P = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = await getCollectionBySlug((await params).slug);
  if (!c) return { title: 'Not found' };
  return {
    title: (c.seo_title || c.name).replace(/\s*\|\s*[^|]*Jewellery$/i, ''), description: c.seo_description || c.description || undefined, keywords: c.seo_keywords || undefined,
    alternates: { canonical: `/collections/${c.slug}` },
    openGraph: { title: c.seo_title || c.name, images: c.image_url ? [c.image_url] : undefined },
  };
}

export default async function CollectionPage({ params, searchParams }: P) {
  const c = await getCollectionBySlug((await params).slug);
  if (!c) notFound();
  return <ShopView title={c.name} subtitle={c.description} basePath={`/collections/${c.slug}`} searchParams={await searchParams} preset={{ collection: [c.slug] }} hide={['collection']} crumbs={[{ label: 'Collections', href: '/collections' }, { label: c.name }]} />;
}
