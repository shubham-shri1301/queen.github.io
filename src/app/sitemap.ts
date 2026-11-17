import type { MetadataRoute } from 'next';
import { getAllProductSlugs, getCategories, getCollections } from '@/lib/data';
import { isSupabaseConfigured } from '@/lib/env';
import { absUrl } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticPages = ['', '/shop', '/collections', '/new-arrivals', '/offers', '/about', '/policies/return-policy', '/policies/privacy-policy', '/policies/terms', '/policies/delivery']
    .map((p) => ({ url: absUrl(p || '/'), lastModified: now, changeFrequency: 'weekly' as const, priority: p === '' ? 1 : 0.7 }));
  if (!isSupabaseConfigured()) return staticPages;
  try {
    const [cats, cols, prods] = await Promise.all([getCategories(), getCollections(), getAllProductSlugs()]);
    return [
      ...staticPages,
      ...cats.map((c) => ({ url: absUrl(`/category/${c.slug}`), lastModified: now, changeFrequency: 'weekly' as const, priority: 0.8 })),
      ...cols.map((c) => ({ url: absUrl(`/collections/${c.slug}`), lastModified: now, changeFrequency: 'weekly' as const, priority: 0.6 })),
      ...prods.map((p) => ({ url: absUrl(`/product/${p.slug}`), lastModified: new Date(p.updated_at), changeFrequency: 'weekly' as const, priority: 0.8 })),
    ];
  } catch {
    return staticPages;
  }
}
