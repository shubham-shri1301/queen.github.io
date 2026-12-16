import Link from 'next/link';
import { Img } from '@/components/ui/Img';
import { cn } from '@/lib/utils';

/** Wordmark comes from Admin → Store settings → Store name. A trailing "Jewellery/Jewelry/Jewellers" becomes the small gold line. */
export function splitBrand(name: string) {
  const m = name.trim().match(/^(.*?)\s+(jewellery|jewelry|jewellers|jewelers|jewels)$/i);
  return m && m[1] ? { main: m[1], sub: m[2] } : { main: name.trim(), sub: '' };
}

export function Logo({ name, logoUrl, className }: { name: string; logoUrl?: string | null; className?: string }) {
  return (
    <Link href="/" aria-label={`${name} — home`} className={cn('inline-flex items-center gap-2', className)}>
      <span className="relative block h-10 w-[150px] sm:h-12 sm:w-[180px] lg:h-[54px] lg:w-[220px]"><Img src={logoUrl || '/queen-jewellery-logo.svg'} alt={name} className="object-contain object-left" sizes="220px" priority /></span>
    </Link>
  );
}
