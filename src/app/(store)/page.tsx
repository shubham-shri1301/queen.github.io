import type { Metadata } from 'next';
import { Hero } from '@/components/store/home/Hero';
import { CategoriesSection, FeaturedCollection, InstagramSection, ProductsSection, PromoBanners, StylesSection, Testimonials, TrustSection } from '@/components/store/home/Sections';
import { getHomepageSections, getSettings } from '@/lib/data';
import { PromoPopup } from '@/components/store/PromoPopup';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { title: { absolute: `${s.store_name} — ${s.tagline ?? 'Premium jewellery'}` }, description: s.tagline ?? undefined, alternates: { canonical: '/' } };
}

export default async function HomePage() {
  const settingsPromise = getSettings();
  const sections = (await getHomepageSections()).sort((a, b) => {
    const priority = (key: string) => key === 'hero' ? 0 : key === 'categories' ? 1 : 2;
    return priority(a.key) - priority(b.key) || a.sort_order - b.sort_order;
  });
  const settings = await settingsPromise;
  return (
    <>
      <PromoPopup logoUrl={settings.logo_url} />
      {sections.map((s) => {
        switch (s.key) {
          case 'hero': return <Hero key={s.id} c={s.content} />;
          case 'categories': return <CategoriesSection key={s.id} s={s} />;
          case 'new_arrivals': return <ProductsSection key={s.id} s={s} flag="new" kind="grid" />;
          case 'featured_collection': return <FeaturedCollection key={s.id} c={s.content} />;
          case 'styles': return <StylesSection key={s.id} s={s} />;
          case 'bestsellers': return <ProductsSection key={s.id} s={s} flag="bestseller" kind="carousel" />;
          case 'featured_products': return <ProductsSection key={s.id} s={s} flag="featured" kind="grid" />;
          case 'promo_banner': return <PromoBanners key={s.id} s={s} />;
          case 'instagram': return <InstagramSection key={s.id} s={s} />;
          case 'testimonials': return <Testimonials key={s.id} s={s} />;
          case 'trust': return <TrustSection key={s.id} s={s} />;
          default: return null;
        }
      })}
    </>
  );
}
