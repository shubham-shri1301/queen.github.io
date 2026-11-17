import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ShopView, type SP } from '@/components/store/ShopView';
import { getCategoryBySlug } from '@/lib/data';

type P = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = await getCategoryBySlug((await params).slug);
  if (!c) return { title: 'Not found' };
  return {
    title: (c.seo_title || c.name).replace(/\s*\|\s*[^|]*Jewellery$/i, ''), description: c.seo_description || c.description || undefined, keywords: c.seo_keywords || undefined,
    alternates: { canonical: `/category/${c.slug}` },
    openGraph: { title: c.seo_title || c.name, description: c.seo_description || c.description || undefined, images: c.image_url ? [c.image_url] : undefined },
  };
}

export default async function CategoryPage({ params, searchParams }: P) {
  const { slug } = await params;
  const c = await getCategoryBySlug(slug);
  if (!c) notFound();
  return <ShopView title={c.name} subtitle={c.description} basePath={`/category/${c.slug}`} searchParams={await searchParams} preset={{ category: [c.slug] }} hide={['category']} crumbs={[{ label: 'Shop', href: '/shop' }, { label: c.name }]} />;
}
