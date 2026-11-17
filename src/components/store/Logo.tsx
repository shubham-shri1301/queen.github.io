import Link from 'next/link';
import { Img } from '@/components/ui/Img';
import { cn } from '@/lib/utils';

/** Wordmark comes from Admin → Store settings → Store name. A trailing "Jewellery/Jewelry/Jewellers" becomes the small gold line. */
export function splitBrand(name: string) {
  const m = name.trim().match(/^(.*?)\s+(jewellery|jewelry|jewellers|jewelers|jewels)$/i);
  return m && m[1] ? { main: m[1], sub: m[2] } : { main: name.trim(), sub: '' };
}

export function Logo({ name, logoUrl, className }: { name: string; logoUrl?: string | null; className?: string }) {
  const { main, sub } = splitBrand(name);
  const long = main.length > 10;
  return (
    <Link href="/" aria-label={`${name} — home`} className={cn('inline-flex items-center gap-2', className)}>
      {logoUrl ? <span className="relative block h-9 w-32"><Img src={logoUrl} alt={name} className="object-contain object-left" sizes="128px" priority /></span> : (
        <span className="flex flex-col items-center leading-none">
          <span className={cn('whitespace-nowrap font-serif font-medium uppercase text-ink', long ? 'text-[20px] tracking-[0.2em] md:text-[24px]' : 'text-[26px] tracking-[0.32em] md:text-[30px]')}>{main}</span>
          {sub && <span className="mt-1 text-[8px] font-medium uppercase tracking-[0.5em] text-gold-600">{sub}</span>}
        </span>
      )}
    </Link>
  );
}
