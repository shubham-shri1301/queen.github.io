'use client';
import { Instagram, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Img } from '@/components/ui/Img';

const STORAGE_KEY = 'queen-welcome-promo-seen';
const OFFER_COPY = process.env.NEXT_PUBLIC_PROMO_OFFER || 'Explore the collection and find a piece made for your moments.';

export function PromoPopup({ logoUrl }: { logoUrl?: string | null }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try { if (localStorage.getItem(STORAGE_KEY)) return; } catch { /* continue when storage is unavailable */ }
    const timer = window.setTimeout(() => setOpen(true), 1800);
    return () => window.clearTimeout(timer);
  }, []);
  const close = () => {
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch { /* storage may be unavailable */ }
    setOpen(false);
  };
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/65 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="welcome-title" className="relative grid w-full max-w-3xl overflow-hidden border border-gold/50 bg-[#211629] text-ivory shadow-lift md:grid-cols-2">
        <button type="button" onClick={close} aria-label="Close promotion" className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center border border-gold/40 bg-ink/60 text-ivory transition hover:bg-gold hover:text-ink"><X size={19} /></button>
        <div className="relative min-h-[220px] md:min-h-[430px]">
          <img src="/images/welcome-jewellery.svg" alt="Queen Jewellery collection" className="absolute inset-0 h-full w-full object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#211629]/80 via-transparent to-[#211629]/10" />
          <div className="absolute bottom-5 left-5 right-5 font-serif text-2xl uppercase tracking-[0.12em] text-gold-200">Made to be treasured</div>
        </div>
        <div className="flex flex-col items-center justify-center px-7 py-9 text-center sm:px-10 md:py-14">
          {logoUrl && <span className="relative mb-4 block h-16 w-20"><Img src={logoUrl} alt="Queen Jewellery" sizes="80px" className="object-contain" /></span>}
          <p className="text-[10px] uppercase tracking-[0.35em] text-gold-300">A little welcome</p>
          <h2 id="welcome-title" className="mt-3 font-serif text-3xl uppercase tracking-[0.08em] text-ivory">Welcome to Queen</h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-ivory/75">{OFFER_COPY}</p>
          <InstallAppButton onInstalled={close} />
          <a href="https://www.instagram.com/queen_jewellery.in" target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 text-xs tracking-wide text-gold-200 transition hover:text-white"><Instagram size={15} /> Follow @queen_jewellery.in</a>
        </div>
      </section>
    </div>
  );
}

function InstallAppButton({ onInstalled }: { onInstalled: () => void }) {
  const [promptEvent, setPromptEvent] = useState<(Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }) | null>(null);
  const [iosHelp, setIosHelp] = useState(false);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    const capture = (event: Event) => { event.preventDefault(); setPromptEvent(event as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }); };
    const done = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', capture);
    window.addEventListener('appinstalled', done);
    return () => { window.removeEventListener('beforeinstallprompt', capture); window.removeEventListener('appinstalled', done); };
  }, []);
  if (installed) return null;
  const install = async () => {
    if (promptEvent) {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      setPromptEvent(null);
      if (choice.outcome === 'accepted') { setInstalled(true); onInstalled(); }
    } else setIosHelp(true);
  };
  return <>
    <button type="button" onClick={install} className="btn-gold mt-7">Install app</button>
    {iosHelp && <div className="fixed inset-0 z-[110] flex items-center justify-center bg-ink/70 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) setIosHelp(false); }}>
      <div role="dialog" aria-modal="true" className="w-full max-w-sm border border-gold/50 bg-[#211629] p-7 text-center text-ivory shadow-lift"><button type="button" onClick={() => setIosHelp(false)} aria-label="Close install instructions" className="float-right text-ivory"><X size={18} /></button><p className="clear-both pt-4 font-serif text-xl">Tap Share, then Add to Home Screen</p><button type="button" className="btn-gold mt-6" onClick={() => setIosHelp(false)}>Got it</button></div>
    </div>}
  </>;
}
