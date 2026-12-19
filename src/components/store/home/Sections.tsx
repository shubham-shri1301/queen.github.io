import Link from 'next/link';
import { ArrowRight, Gem, Headset, Instagram, Package, ShieldCheck, Sparkles, Truck, Heart, Award, Lock, type LucideIcon } from 'lucide-react';
import { Carousel } from '../Carousel';
import { ProductCard, ProductGrid } from '../ProductCard';
import { Img } from '@/components/ui/Img';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Stars } from '@/components/ui/Stars';
import { getCategories, getCollections, getHomeReviews, getProducts, type ShopFilters } from '@/lib/data';
import type { HomepageSection } from '@/lib/types';
import { toCard } from '@/lib/utils';

export async function CategoriesSection({ s }: { s: HomepageSection }) {
  const cats = await getCategories();
  if (!cats.length) return null;
  return (
    <section className="w-full overflow-hidden" aria-label="Shop by category">
      {(s.title || s.subtitle) && <div className="container-x pt-8 md:pt-10"><Reveal><SectionHeading title={s.title || 'Shop by Category'} subtitle={s.subtitle} /></Reveal></div>}
      <div className="mt-0"><Reveal>
        <Carousel label="Categories" className="!-mx-4 !gap-0 !px-0 md:!mx-0">
          {cats.map((c) => (
            <Link key={c.id} href={`/category/${c.slug}`} className="group relative block w-[72vw] shrink-0 snap-start sm:w-[42vw] md:w-[28vw] lg:w-[20vw]">
              <span className="relative block aspect-[4/5] overflow-hidden bg-ivory-200">
                <Img src={c.image_url} alt={c.name} sizes="(min-width:1024px) 18vw, 42vw" className="transition-transform duration-[1100ms] ease-out group-hover:scale-110" />
                <span className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 text-ivory">
                  <span className="font-serif text-lg uppercase leading-tight tracking-[0.1em] transition-transform duration-500 group-hover:-translate-y-1">{c.name}</span>
                  <ArrowRight size={18} strokeWidth={1.4} className="-translate-x-2 opacity-0 transition-all duration-500 group-hover:translate-x-0 group-hover:opacity-100" />
                </span>
              </span>
            </Link>
          ))}
        </Carousel>
      </Reveal></div>
    </section>
  );
}

export async function ProductsSection({ s, flag, kind }: { s: HomepageSection; flag: ShopFilters['flag']; kind: 'grid' | 'carousel' }) {
  const limit = Number(s.content?.limit) || (kind === 'grid' ? 8 : 10);
  const { products } = await getProducts({ flag, pageSize: limit, sort: flag === 'new' ? 'newest' : flag === 'bestseller' ? 'best' : 'featured' });
  if (!products.length) return null;
  const cards = products.map(toCard);
  const viewAll = flag === 'new' ? '/new-arrivals' : flag === 'bestseller' ? '/shop?sort=best' : '/shop';
  return (
    <section className="container-x pt-20 md:pt-28" aria-label={s.title ?? s.label}>
      <Reveal><SectionHeading title={s.title || s.label} subtitle={s.subtitle} /></Reveal>
      <Reveal>
        {kind === 'grid' ? <ProductGrid products={cards} /> : (
          <Carousel label={s.title || s.label}>
            {cards.map((p) => <div key={p.id} className="w-[56vw] shrink-0 snap-start sm:w-[34vw] md:w-[27%] lg:w-[23.5%]"><ProductCard p={p} showRating sizes="(min-width:1024px) 24vw, 56vw" /></div>)}
          </Carousel>
        )}
      </Reveal>
      <div className="mt-12 text-center"><Link href={viewAll} className="btn-outline">View all</Link></div>
    </section>
  );
}

type FC = { image_url?: string; eyebrow?: string; heading?: string; body?: string; cta_label?: string; cta_href?: string; reverse?: boolean };
export function FeaturedCollection({ c }: { c: FC }) {
  return (
    <section className="mt-20 bg-ivory-100 md:mt-28" aria-label={c.heading}>
      <div className={`grid md:grid-cols-2 ${c.reverse ? 'md:[&>*:first-child]:order-2' : ''}`}>
        <div className="relative aspect-[4/5] overflow-hidden md:aspect-auto md:min-h-[640px]">
          <Img src={c.image_url} alt={c.heading || 'Featured collection'} sizes="(min-width:768px) 50vw, 100vw" className="animate-reveal" />
        </div>
        <Reveal className="flex items-center px-6 py-16 md:px-16 lg:px-24">
          <div className="max-w-md">
            {c.eyebrow && <p className="text-[11px] uppercase tracking-luxe text-gold-600">{c.eyebrow}</p>}
            <h2 className="mt-4 font-serif text-4xl uppercase leading-tight tracking-[0.1em] text-ink md:text-5xl">{c.heading}</h2>
            <div className="my-6 h-px w-16 bg-gold" aria-hidden />
            <p className="text-[15px] leading-[1.9] text-ink-500">{c.body}</p>
            {c.cta_label && <Link href={c.cta_href || '/collections'} className="btn-primary mt-9">{c.cta_label}</Link>}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export async function StylesSection({ s }: { s: HomepageSection }) {
  const cols = (await getCollections()).filter((c) => c.show_in_styles);
  if (!cols.length) return null;
  return (
    <section className="container-x pt-20 md:pt-28" aria-label="Shop by style">
      <Reveal><SectionHeading title={s.title || 'Shop by Style'} subtitle={s.subtitle} /></Reveal>
      <Reveal>
        <Carousel label="Styles">
          {cols.map((c) => (
            <Link key={c.id} href={`/collections/${c.slug}`} className="group relative block w-[64vw] shrink-0 snap-start sm:w-[40vw] md:w-[31%] lg:w-[23.7%]">
              <span className="relative block aspect-[4/5] overflow-hidden bg-ivory-200">
                <Img src={c.image_url} alt={c.name} sizes="(min-width:1024px) 24vw, 64vw" className="transition-transform duration-[1100ms] group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/5 to-transparent" />
                <span className="absolute inset-x-5 bottom-5 text-ivory">
                  <span className="block font-serif text-2xl uppercase leading-tight tracking-[0.08em]">{c.name}</span>
                  <span className="mt-2 inline-flex items-center gap-2 border-b border-gold/70 pb-1 text-[11px] uppercase tracking-[0.2em] transition-all group-hover:gap-3">{c.cta_label || 'Shop now'} <ArrowRight size={14} /></span>
                </span>
              </span>
            </Link>
          ))}
        </Carousel>
      </Reveal>
    </section>
  );
}

type Banner = { id: string; enabled?: boolean; image_url?: string; heading?: string; body?: string; cta_label?: string; cta_href?: string };
export function PromoBanners({ s }: { s: HomepageSection }) {
  const banners = ((s.content?.banners ?? []) as Banner[]).filter((b) => b.enabled !== false);
  if (!banners.length) return null;
  return (
    <>
      {banners.map((b) => (
        <section key={b.id} className="relative isolate mt-0 flex min-h-[380px] items-center justify-center overflow-hidden bg-ink text-center md:min-h-[460px]" aria-label={b.heading}>
          <Img src={b.image_url} alt="" sizes="100vw" className="-z-10 opacity-70" />
          <div className="absolute inset-0 -z-10 bg-ink/45" />
          <Reveal className="container-x max-w-3xl py-16">
            <div className="mx-auto mb-6 h-px w-14 bg-gold" aria-hidden />
            <h2 className="font-serif text-3xl uppercase leading-tight tracking-[0.12em] text-ivory md:text-5xl">{b.heading}</h2>
            {b.body && <p className="mx-auto mt-5 max-w-lg text-[15px] leading-relaxed text-ivory/85">{b.body}</p>}
            {b.cta_label && <Link href={b.cta_href || '/shop'} className="btn-gold mt-8">{b.cta_label}</Link>}
          </Reveal>
        </section>
      ))}
    </>
  );
}

export function InstagramSection({ s }: { s: HomepageSection }) {
  const images = ((s.content?.images ?? []) as { url: string }[]).filter((i) => i.url).slice(0, 8);
  if (!images.length) return null;
  const url = 'https://www.instagram.com/queen_jewellery.in';
  const subtitle = (s.subtitle ?? '').replace(/@QueenJewellery\.in/gi, '@queen_jewellery.in').replace(/@queen\.imitation/gi, '@queen_jewellery.in');
  return (
    <section className="container-x pt-20 md:pt-28" aria-label="Instagram">
      <Reveal><SectionHeading title={s.title || 'As seen on you'} subtitle={subtitle} /></Reveal>
      <Reveal>
        <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 md:gap-3 lg:grid-cols-8">
          {images.map((im, i) => (
            <li key={i}>
              <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Instagram post ${i + 1}`} className="group relative block aspect-square overflow-hidden bg-ivory-200">
                <Img src={im.url} alt={`Customer styled jewellery ${i + 1}`} sizes="(min-width:1024px) 12vw, 25vw" className="transition-transform duration-700 group-hover:scale-110" />
                <span className="absolute inset-0 flex items-center justify-center bg-ink/0 text-ivory opacity-0 transition-all duration-500 group-hover:bg-ink/35 group-hover:opacity-100"><Instagram size={26} strokeWidth={1.3} /></span>
              </a>
            </li>
          ))}
        </ul>
      </Reveal>
      <div className="mt-10 text-center">
        <a href={url} target="_blank" rel="noopener noreferrer" className="btn-outline"><Instagram size={16} strokeWidth={1.4} /> Follow us · @queen_jewellery.in</a>
      </div>
    </section>
  );
}

export async function Testimonials({ s }: { s: HomepageSection }) {
  const reviews = await getHomeReviews();
  if (!reviews.length) return null;
  return (
    <section className="mt-20 bg-ivory-100 py-20 md:mt-28 md:py-28" aria-label="Customer reviews">
      <div className="container-x">
        <Reveal><SectionHeading title={s.title || 'Loved by our customers'} subtitle={s.subtitle} /></Reveal>
        <Reveal>
          <Carousel label="Customer reviews">
            {reviews.map((r) => (
              <figure key={r.id} className="flex w-[84vw] shrink-0 snap-start flex-col border border-gold/30 bg-white p-7 sm:w-[46vw] lg:w-[31.8%]">
                <Stars value={r.rating} size={16} />
                <blockquote className="mt-4 flex-1 font-serif text-xl leading-relaxed text-ink">“{r.body}”</blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-gold/20 pt-5">
                  <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-full bg-ivory-200"><Img src={r.avatar_url} alt={r.customer_name} sizes="48px" /></span>
                  <span><span className="block text-sm font-medium text-ink">{r.customer_name}</span>{r.product_label && <span className="block text-xs text-ink-400">Purchased: {r.product_label}</span>}</span>
                </figcaption>
              </figure>
            ))}
          </Carousel>
        </Reveal>
      </div>
    </section>
  );
}

const ICONS: Record<string, LucideIcon> = { gem: Gem, package: Package, headset: Headset, shield: ShieldCheck, sparkles: Sparkles, truck: Truck, heart: Heart, award: Award, lock: Lock };
export function TrustSection({ s }: { s: HomepageSection }) {
  const items = (s.content?.items ?? []) as { icon: string; title: string; text: string }[];
  if (!items.length) return null;
  return (
    <section className="container-x pt-20 md:pt-28" aria-label="Why shop with us">
      <ul className="grid gap-px border border-gold/30 bg-gold/30 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((it, i) => {
          const Icon = ICONS[it.icon] ?? Gem;
          return (
            <li key={i} className="bg-ivory p-8 text-center">
              <Icon size={30} strokeWidth={1} className="mx-auto text-gold-600" aria-hidden />
              <h3 className="mt-4 text-[12px] font-medium uppercase tracking-[0.2em] text-ink">{it.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{it.text}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
