import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { ProductGallery } from '@/components/store/ProductGallery';
import { ProductInfo } from '@/components/store/ProductInfo';
import { ProductReviews } from '@/components/store/ProductReviews';
import { RecentlyViewed } from '@/components/store/RecentlyViewed';
import { Carousel } from '@/components/store/Carousel';
import { ProductCard } from '@/components/store/ProductCard';
import { Accordion } from '@/components/ui/Accordion';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getProductBySlug, getProductReviews, getRelatedProducts, getSettings } from '@/lib/data';
import { absUrl, isVideoUrl, sortedMedia, toCard } from '@/lib/utils';

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return { title: 'Product not found' };
  const img = p.og_image || sortedMedia(p.product_media).find((m) => m.media_type === 'image')?.url;
  const title = (p.seo_title || p.name).replace(/\s*\|\s*[^|]*Jewellery$/i, '');
  const description = p.seo_description || p.description?.slice(0, 160) || undefined;
  return {
    title, description, keywords: p.seo_keywords || p.tags.join(', ') || undefined,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { type: 'website', siteName: 'Queen Jewellery', title, description, url: absUrl(`/product/${p.slug}`), images: img ? [{ url: absUrl(img), alt: p.name }] : undefined },
    twitter: { card: 'summary_large_image', title, description, images: img ? [absUrl(img)] : undefined },
  };
}

const Prose = ({ text }: { text: string | null }) => <p className="whitespace-pre-line pr-4">{text || 'Details coming soon.'}</p>;

export default async function ProductPage({ params }: P) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const [settings, related, reviews] = await Promise.all([getSettings(), getRelatedProducts(product.id, product.category_id, 8), getProductReviews(product.id)]);
  const card = toCard(product);
  const media = sortedMedia(product.product_media).map((m) => ({ url: m.url, type: (m.media_type === 'video' || isVideoUrl(m.url) ? 'video' : 'image') as 'image' | 'video' }));
  const details = ([['Material', product.material], ['Size', product.size], ['Weight', product.weight], ['Colour', product.colour], ['Finish', product.finish], ['Care', product.care ? 'See jewellery care below' : null]] as [string, string | null][]).filter((d): d is [string, string] => !!d[1]);

  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: product.name, sku: product.sku, description: product.description ?? undefined,
    image: media.filter((m) => m.type === 'image').map((m) => absUrl(m.url)), material: product.material ?? undefined, color: product.colour ?? undefined,
    brand: { '@type': 'Brand', name: settings.store_name },
    ...(product.rating_count > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: Number(product.rating_avg), reviewCount: product.rating_count } } : {}),
    offers: { '@type': 'Offer', url: absUrl(`/product/${product.slug}`), priceCurrency: 'INR', price: Number(product.price), availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', itemCondition: 'https://schema.org/NewCondition' },
  };

  return (
    <article className="pb-24 lg:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <div className="container-x pt-6 md:pt-10">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-ink-400">
          <Link href="/" className="hover:text-ink">Home</Link><ChevronRight size={12} />
          <Link href="/shop" className="hover:text-ink">Shop</Link>
          {product.categories && <><ChevronRight size={12} /><Link href={`/category/${product.categories.slug}`} className="hover:text-ink">{product.categories.name}</Link></>}
          <ChevronRight size={12} /><span className="text-ink">{product.name}</span>
        </nav>
        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <ProductGallery media={media} name={product.name} price={Number(product.price)} />
          <div className="lg:sticky lg:top-28 lg:self-start">
            <ProductInfo p={card} category={product.categories?.name ?? null} details={details} />
            <div className="mt-10">
              <Accordion defaultOpen={null} items={[
                { title: 'Delivery information', content: <Prose text={settings.delivery_info} /> },
                { title: 'Return policy', content: <Prose text={settings.return_policy} /> },
                { title: 'Jewellery care', content: <Prose text={product.care || 'Store in a dry pouch. Avoid perfume, water and chemicals. Wipe gently with a soft cloth after wear.'} /> },
                { title: 'FAQ', content: (
                  <dl className="space-y-3 pr-4">
                    <div><dt className="font-medium text-ink">Is the jewellery skin-friendly?</dt><dd>Yes — our pieces use skin-friendly materials and are nickel-conscious. Remove before bathing or sleeping to keep the finish lasting.</dd></div>
                    <div><dt className="font-medium text-ink">Can I exchange or return it?</dt><dd>Unused pieces in original packaging can be returned within 2 days of delivery.</dd></div>
                    <div><dt className="font-medium text-ink">Will it arrive gift-ready?</dt><dd>Every order ships in our signature protective packaging.</dd></div>
                  </dl>
                ) },
              ]} />
            </div>
          </div>
        </div>
      </div>

      <div className="container-x mt-20 md:mt-28"><ProductReviews productId={product.id} productName={product.name} reviews={reviews} avg={Number(product.rating_avg)} count={product.rating_count} /></div>

      {related.length > 0 && (
        <section className="container-x mt-20 md:mt-28" aria-label="You may also like">
          <SectionHeading title="You may also like" />
          <Carousel label="Related products">
            {related.map((r) => <div key={r.id} className="w-[56vw] shrink-0 snap-start sm:w-[34vw] md:w-[27%] lg:w-[23.5%]"><ProductCard p={toCard(r)} showRating sizes="(min-width:1024px) 24vw, 56vw" /></div>)}
          </Carousel>
        </section>
      )}
      <RecentlyViewed current={card} />
    </article>
  );
}
