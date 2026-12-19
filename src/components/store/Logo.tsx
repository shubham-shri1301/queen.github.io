import Link from 'next/link';
import { cn } from '@/lib/utils';

/** Wordmark comes from Admin → Store settings → Store name. A trailing "Jewellery/Jewelry/Jewellers" becomes the small gold line. */
export function splitBrand(name: string) {
  const m = name.trim().match(/^(.*?)\s+(jewellery|jewelry|jewellers|jewelers|jewels)$/i);
  return m && m[1] ? { main: m[1], sub: m[2] } : { main: name.trim(), sub: '' };
}

export function Logo({ name, className }: { name: string; className?: string }) {
  const brand = splitBrand(name);
  return (
    <Link href="/" aria-label={`${name} — home`} className={cn('inline-flex flex-col items-center justify-center leading-none', className)}>
      <span className="font-serif text-[26px] font-semibold uppercase tracking-[0.12em] text-ink sm:text-[30px] lg:text-[34px]">{brand.main}</span>
      <span className="mt-0.5 translate-x-[0.225em] text-[9px] uppercase tracking-[0.45em] text-gold-700 sm:text-[10px] lg:text-[11px]">{brand.sub || 'Jewellery'}</span>
    </Link>
  );
}
