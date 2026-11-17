import type { Metadata } from 'next';
import { Img } from '@/components/ui/Img';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getSettings } from '@/lib/data';

export const metadata: Metadata = { title: 'About us', description: 'The story behind our jewellery — craftsmanship, comfort and care.', alternates: { canonical: '/about' } };

export default async function AboutPage() {
  const s = await getSettings();
  return (
    <div className="container-x py-14 md:py-20">
      <SectionHeading eyebrow="Our story" title={`About ${s.store_name.split(' ')[0]}`} subtitle={s.tagline} />
      <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
        <div className="relative aspect-[4/5] overflow-hidden bg-ivory-200"><Img src="/placeholders/about.svg" alt={`${s.store_name} jewellery`} sizes="(min-width:768px) 50vw, 100vw" priority /></div>
        <div className="space-y-5 text-[15px] leading-[1.95] text-ink-500">{(s.about_html ?? '').split(/\n{2,}/).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}</div>
      </div>
    </div>
  );
}
