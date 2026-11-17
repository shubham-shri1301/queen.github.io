import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getSettings } from '@/lib/data';
import type { StoreSettings } from '@/lib/types';

const POLICIES: Record<string, { title: string; key: keyof StoreSettings }> = {
  'return-policy': { title: 'Return policy', key: 'return_policy' },
  'privacy-policy': { title: 'Privacy policy', key: 'privacy_policy' },
  terms: { title: 'Terms & conditions', key: 'terms' },
  delivery: { title: 'Delivery information', key: 'delivery_info' },
};

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = POLICIES[(await params).slug];
  return p ? { title: p.title, alternates: { canonical: `/policies/${(await params).slug}` } } : { title: 'Not found' };
}

export default async function PolicyPage({ params }: P) {
  const p = POLICIES[(await params).slug];
  if (!p) notFound();
  const s = await getSettings();
  const text = (s[p.key] as string | null) || 'This policy will be published soon.';
  return (
    <div className="container-x max-w-3xl py-14 md:py-20">
      <SectionHeading title={p.title} />
      <article className="space-y-5 text-[15px] leading-[1.9] text-ink-700">{text.split(/\n{2,}/).map((t, i) => <p key={i} className="whitespace-pre-line">{t}</p>)}</article>
    </div>
  );
}
