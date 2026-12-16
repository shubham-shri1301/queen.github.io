'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Img } from '@/components/ui/Img';

type C = { image_url?: string; video_url?: string; heading?: string; subheading?: string; primary_label?: string; primary_href?: string; secondary_label?: string; secondary_href?: string; overlay?: number };

export function Hero({ c }: { c: C }) {
  const media = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const y = Math.min(window.scrollY, 900);
      if (media.current) media.current.style.transform = `translate3d(0,${y * 0.25}px,0) scale(${1 + y * 0.00028})`;
      if (text.current) { text.current.style.transform = `translate3d(0,${y * 0.12}px,0)`; text.current.style.opacity = String(Math.max(0, 1 - y / 650)); }
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    window.addEventListener('scroll', on, { passive: true });
    return () => { window.removeEventListener('scroll', on); if (raf) cancelAnimationFrame(raf); };
  }, []);
  const overlay = (c.overlay ?? 35) / 100;
  return (
    <section aria-label="Featured" className="relative isolate flex min-h-[500px] h-[72svh] max-h-[900px] items-center justify-center overflow-hidden bg-ink text-center md:h-[82svh]">
      <div ref={media} className="absolute inset-0 -z-10 will-change-transform">
        {c.video_url ? (
          <video className="h-full w-full object-cover" src={c.video_url} poster={c.image_url || undefined} autoPlay muted loop playsInline preload="metadata" aria-hidden />
        ) : <Img src={c.image_url} alt="" priority sizes="100vw" quality={85} className="animate-fade-in" />}
      </div>
      <div className="absolute inset-0 -z-10" style={{ background: `linear-gradient(180deg, rgba(28,27,25,${overlay * 0.7}) 0%, rgba(28,27,25,${overlay}) 60%, rgba(28,27,25,${overlay * 1.25}) 100%)` }} />
      <div ref={text} className="container-x max-w-4xl will-change-transform">
        <p className="animate-fade-up text-[11px] uppercase tracking-[0.5em] text-gold-300">Fine jewellery</p>
        <h1 className="mt-5 animate-fade-up font-serif text-[40px] font-medium uppercase leading-[1.08] tracking-[0.1em] text-ivory [animation-delay:120ms] md:text-7xl">{c.heading || 'Every piece tells a story'}</h1>
        {c.subheading && <p className="mx-auto mt-6 max-w-xl animate-fade-up text-[15px] leading-relaxed text-ivory/85 [animation-delay:260ms] md:text-lg">{c.subheading}</p>}
        <div className="mt-9 flex animate-fade-up flex-col items-center justify-center gap-3 [animation-delay:400ms] sm:flex-row">
          {c.primary_label && <Link href={c.primary_href || '/shop'} className="btn-gold w-full sm:w-auto">{c.primary_label}</Link>}
          {c.secondary_label && <Link href={c.secondary_href || '/new-arrivals'} className="btn-light w-full sm:w-auto">{c.secondary_label}</Link>}
        </div>
      </div>
      <div className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 md:block" aria-hidden><span className="block h-12 w-px animate-pulse bg-gradient-to-b from-gold to-transparent" /></div>
    </section>
  );
}
