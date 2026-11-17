import { unstable_cache } from 'next/cache';
import { createPublicClient } from './supabase/public';
import type { Category, Collection, HomepageSection, PaymentSettings, Product, Review, StoreSettings } from './types';

/** Every cached read below carries this tag. Admin saves call revalidateStorefront() which busts it → changes appear instantly. */
export const CATALOG_TAG = 'catalog';
const opts = (key: string, revalidate = 300) => ({ tags: [CATALOG_TAG], revalidate, key });

const PRODUCT_SELECT = '*, product_media(*), categories(name,slug), collections(name,slug)';

function fail(scope: string, error: { message: string } | null): never {
  throw new Error(`${scope}: ${error?.message ?? 'unknown error'}`);
}

function withSortedMedia(rows: Product[] | null): Product[] {
  return (rows ?? []).map((p) => ({ ...p, product_media: [...(p.product_media ?? [])].sort((a, b) => a.sort_order - b.sort_order) }));
}

// ── Settings ─────────────────────────────────────────────────────────
export const getSettings = unstable_cache(
  async (): Promise<StoreSettings> => {
    const { data, error } = await createPublicClient().from('store_settings').select('*').eq('id', 1).maybeSingle();
    if (error) fail('settings', error);
    return (data as StoreSettings) ?? ({ id: 1, store_name: 'Queen Jewellery', currency: 'INR', shipping_fee: 0, free_shipping_above: 0 } as StoreSettings);
  },
  ['settings'], { tags: [CATALOG_TAG], revalidate: 300 });

export const getPaymentSettings = unstable_cache(
  async (): Promise<PaymentSettings> => {
    const { data, error } = await createPublicClient().from('payment_settings').select('*').eq('id', 1).maybeSingle();
    if (error) fail('payment settings', error);
    return (data as PaymentSettings) ?? { id: 1, provider: 'none', public_key: null, mode: 'test', webhook_url: null, is_enabled: false, cod_enabled: true, extra: {} };
  },
  ['payment-settings'], { tags: [CATALOG_TAG], revalidate: 60 });

// ── Categories / collections ─────────────────────────────────────────
export const getCategories = unstable_cache(
  async (): Promise<Category[]> => {
    const { data, error } = await createPublicClient().from('categories').select('*').eq('is_active', true).order('sort_order');
    if (error) fail('categories', error);
    return (data ?? []) as Category[];
  },
  ['categories'], { tags: [CATALOG_TAG], revalidate: 300 });

export const getCollections = unstable_cache(
  async (): Promise<Collection[]> => {
    const { data, error } = await createPublicClient().from('collections').select('*').eq('is_active', true).order('sort_order');
    if (error) fail('collections', error);
    return (data ?? []) as Collection[];
  },
  ['collections'], { tags: [CATALOG_TAG], revalidate: 300 });

export async function getCategoryBySlug(slug: string) {
  return (await getCategories()).find((c) => c.slug === slug) ?? null;
}
export async function getCollectionBySlug(slug: string) {
  return (await getCollections()).find((c) => c.slug === slug) ?? null;
}

// ── Homepage ─────────────────────────────────────────────────────────
export const getHomepageSections = unstable_cache(
  async (): Promise<HomepageSection[]> => {
    const { data, error } = await createPublicClient().from('homepage_sections').select('*').eq('is_enabled', true).order('sort_order');
    if (error) fail('homepage', error);
    return (data ?? []) as HomepageSection[];
  },
  ['homepage-sections'], { tags: [CATALOG_TAG], revalidate: 300 });

// ── Products ─────────────────────────────────────────────────────────
export type SortKey = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'best';
export type ShopFilters = {
  q?: string;
  category?: string[]; // slugs
  collection?: string[]; // slugs
  gender?: string[];
  min?: number;
  max?: number;
  inStock?: boolean;
  minDiscount?: number;
  flag?: 'new' | 'bestseller' | 'featured' | 'sale';
  sort?: SortKey;
  page?: number;
  pageSize?: number;
};

export const getProducts = unstable_cache(
  async (f: ShopFilters = {}): Promise<{ products: Product[]; total: number }> => {
    const sb = createPublicClient();
    const pageSize = Math.min(Math.max(f.pageSize ?? 12, 1), 60);
    const page = Math.max(f.page ?? 1, 1);

    let q = sb.from('products').select(PRODUCT_SELECT, { count: 'exact' }).eq('is_active', true);

    if (f.q?.trim()) {
      const { data: ids, error } = await sb.rpc('search_product_ids', { q: f.q.trim() });
      if (error) fail('search', error);
      if (!ids || (ids as string[]).length === 0) return { products: [], total: 0 };
      q = q.in('id', ids as string[]);
    }
    if (f.category?.length) {
      const cats = await getCategories();
      const ids = cats.filter((c) => f.category!.includes(c.slug)).map((c) => c.id);
      if (!ids.length) return { products: [], total: 0 };
      q = q.in('category_id', ids);
    }
    if (f.collection?.length) {
      const cols = await getCollections();
      const ids = cols.filter((c) => f.collection!.includes(c.slug)).map((c) => c.id);
      if (!ids.length) return { products: [], total: 0 };
      q = q.in('collection_id', ids);
    }
    if (f.gender?.length) q = q.in('gender', f.gender.includes('women') || f.gender.includes('men') ? [...f.gender, 'unisex'] : f.gender);
    if (f.min != null) q = q.gte('price', f.min);
    if (f.max != null) q = q.lte('price', f.max);
    if (f.inStock) q = q.gt('stock', 0);
    if (f.minDiscount) q = q.gte('discount_percent', f.minDiscount);
    if (f.flag === 'new') q = q.eq('is_new_arrival', true);
    if (f.flag === 'bestseller') q = q.eq('is_bestseller', true);
    if (f.flag === 'featured') q = q.eq('is_featured', true);
    if (f.flag === 'sale') q = q.gt('discount_percent', 0);

    switch (f.sort) {
      case 'newest': q = q.order('created_at', { ascending: false }); break;
      case 'price-asc': q = q.order('price', { ascending: true }); break;
      case 'price-desc': q = q.order('price', { ascending: false }); break;
      case 'best': q = q.order('sold_count', { ascending: false }).order('is_bestseller', { ascending: false }); break;
      default: q = q.order('is_featured', { ascending: false }).order('is_bestseller', { ascending: false }).order('created_at', { ascending: false });
    }
    q = q.order('id');

    const from = (page - 1) * pageSize;
    const { data, count, error } = await q.range(from, from + pageSize - 1);
    if (error) fail('products', error);
    return { products: withSortedMedia(data as Product[]), total: count ?? 0 };
  },
  ['products'], { tags: [CATALOG_TAG], revalidate: 120 });

export const getProductBySlug = unstable_cache(
  async (slug: string): Promise<Product | null> => {
    const { data, error } = await createPublicClient().from('products').select(PRODUCT_SELECT).eq('slug', slug).eq('is_active', true).maybeSingle();
    if (error) fail('product', error);
    return data ? withSortedMedia([data as Product])[0] : null;
  },
  ['product-by-slug'], { tags: [CATALOG_TAG], revalidate: 120 });

export const getRelatedProducts = unstable_cache(
  async (productId: string, categoryId: string | null, limit = 8): Promise<Product[]> => {
    const sb = createPublicClient();
    let rows: Product[] = [];
    if (categoryId) {
      const { data, error } = await sb.from('products').select(PRODUCT_SELECT).eq('is_active', true).eq('category_id', categoryId).neq('id', productId)
        .order('sold_count', { ascending: false }).limit(limit);
      if (error) fail('related', error);
      rows = (data ?? []) as Product[];
    }
    if (rows.length < limit) {
      const { data } = await sb.from('products').select(PRODUCT_SELECT).eq('is_active', true).neq('id', productId)
        .not('id', 'in', `(${[productId, ...rows.map((r) => r.id)].join(',')})`).order('sold_count', { ascending: false }).limit(limit - rows.length);
      rows = [...rows, ...((data ?? []) as Product[])];
    }
    return withSortedMedia(rows);
  },
  ['related-products'], { tags: [CATALOG_TAG], revalidate: 300 });

export const getProductsByIds = unstable_cache(
  async (ids: string[]): Promise<Product[]> => {
    if (!ids.length) return [];
    const { data, error } = await createPublicClient().from('products').select(PRODUCT_SELECT).in('id', ids).eq('is_active', true);
    if (error) fail('products by id', error);
    return withSortedMedia(data as Product[]);
  },
  ['products-by-ids'], { tags: [CATALOG_TAG], revalidate: 120 });

export const getAllProductSlugs = unstable_cache(
  async (): Promise<{ slug: string; updated_at: string; image: string | null }[]> => {
    const { data, error } = await createPublicClient().from('products').select('slug, updated_at').eq('is_active', true).order('created_at', { ascending: false }).limit(5000);
    if (error) fail('slugs', error);
    return (data ?? []).map((d) => ({ ...(d as { slug: string; updated_at: string }), image: null }));
  },
  ['product-slugs'], { tags: [CATALOG_TAG], revalidate: 600 });

// ── Reviews ──────────────────────────────────────────────────────────
export const getHomeReviews = unstable_cache(
  async (): Promise<Review[]> => {
    const { data, error } = await createPublicClient().from('reviews').select('*').eq('status', 'approved').eq('show_on_home', true).order('created_at', { ascending: false }).limit(12);
    if (error) fail('reviews', error);
    return (data ?? []) as Review[];
  },
  ['home-reviews'], { tags: [CATALOG_TAG], revalidate: 300 });

export const getProductReviews = unstable_cache(
  async (productId: string): Promise<Review[]> => {
    const { data, error } = await createPublicClient().from('reviews').select('*').eq('product_id', productId).eq('status', 'approved').order('created_at', { ascending: false }).limit(30);
    if (error) fail('product reviews', error);
    return (data ?? []) as Review[];
  },
  ['product-reviews'], { tags: [CATALOG_TAG], revalidate: 300 });
