import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { EmptyState } from '@/components/ui/States';
import { Img } from '@/components/ui/Img';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getCollections } from '@/lib/data';

export const metadata: Metadata = { title: 'Collections', description: 'Curated jewellery edits for every mood and occasion.', alternates: { canonical: '/collections' } };

export default async function CollectionsPage() {
  const cols = await getCollections();
  return (
    <div className="container-x py-14 md:py-20">
      <SectionHeading eyebrow="Curated edits" title="Collections" subtitle="Jewellery stories for every mood, moment and milestone." />
      {cols.length === 0 ? <EmptyState title="Collections are coming soon" action={{ href: '/shop', label: 'Shop all jewellery' }} /> : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cols.map((c, i) => (
            <li key={c.id}>
              <Reveal delay={(i % 3) * 80}>
                <Link href={`/collections/${c.slug}`} className="group relative block aspect-[4/5] overflow-hidden bg-ivory-200">
                  <Img src={c.image_url} alt={c.name} sizes="(min-width:1024px) 33vw, 50vw" className="transition-transform duration-[1100ms] group-hover:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
                  <span className="absolute inset-x-6 bottom-6 text-ivory">
                    <span className="block font-serif text-3xl uppercase tracking-[0.08em]">{c.name}</span>
                    {c.description && <span className="mt-2 block text-sm text-ivory/80">{c.description}</span>}
                    <span className="mt-4 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em]">{c.cta_label || 'Explore'} <ArrowRight size={14} /></span>
                  </span>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
