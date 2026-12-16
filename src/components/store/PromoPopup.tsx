'use client';
import Link from 'next/link';
import { Instagram, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Img } from '@/components/ui/Img';

const SESSION_KEY = 'queen-welcome-promo-seen';
const OFFER_COPY = process.env.NEXT_PUBLIC_PROMO_OFFER || 'Explore the collection and find a piece made for your moments.';

export function PromoPopup({ logoUrl }: { logoUrl?: string | null }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem(SESSION_KEY)) return;
    const timer = window.setTimeout(() => setOpen(true), 1800);
    return () => window.clearTimeout(timer);
  }, []);
  const close = () => {
    sessionStorage.setItem(SESSION_KEY, '1');
    setOpen(false);
  };
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/65 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="welcome-title" className="relative grid w-full max-w-3xl overflow-hidden border border-gold/50 bg-[#211629] text-ivory shadow-lift md:grid-cols-2">
        <button type="button" onClick={close} aria-label="Close promotion" className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center border border-gold/40 bg-ink/60 text-ivory transition hover:bg-gold hover:text-ink"><X size={19} /></button>
        <div className="relative min-h-[220px] md:min-h-[430px]">
          <Img src="/placeholders/hero.svg" alt="Queen Jewellery collection" sizes="(min-width:768px) 384px, 100vw" className="object-cover opacity-75" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#211629]/80 via-transparent to-[#211629]/10" />
          <div className="absolute bottom-5 left-5 right-5 font-serif text-2xl uppercase tracking-[0.12em] text-gold-200">Made to be treasured</div>
        </div>
        <div className="flex flex-col items-center justify-center px-7 py-9 text-center sm:px-10 md:py-14">
          {logoUrl && <span className="relative mb-4 block h-16 w-20"><Img src={logoUrl} alt="Queen Jewellery" sizes="80px" className="object-contain" /></span>}
          <p className="text-[10px] uppercase tracking-[0.35em] text-gold-300">A little welcome</p>
          <h2 id="welcome-title" className="mt-3 font-serif text-3xl uppercase tracking-[0.08em] text-ivory">Welcome to Queen</h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-ivory/75">{OFFER_COPY}</p>
          <Link href="/shop" onClick={close} className="btn-gold mt-7">Shop now</Link>
          <a href="https://www.instagram.com/QueenJewellery.in/" target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 text-xs tracking-wide text-gold-200 transition hover:text-white"><Instagram size={15} /> Follow @QueenJewellery.in</a>
        </div>
      </section>
    </div>
  );
}
