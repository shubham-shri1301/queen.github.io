'use client';
import { Instagram, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Img } from '@/components/ui/Img';

const CLOSE_KEY = 'queen_popup_closed_at';
const FALLBACK_KEY = 'queen_popup_closed_at_fallback';
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
const OFFER_COPY = process.env.NEXT_PUBLIC_PROMO_OFFER || 'Explore the collection and find a piece made for your moments.';

export function PromoPopup({ logoUrl }: { logoUrl?: string | null }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const forceShow = new URLSearchParams(window.location.search).get('popup') === '1';
    let dismissed = false;
    try {
      const closedAt = Number(localStorage.getItem(CLOSE_KEY));
      dismissed = Number.isFinite(closedAt) && closedAt > 0 && Date.now() - closedAt < SEVEN_DAYS;
    } catch {
      try { dismissed = sessionStorage.getItem(FALLBACK_KEY) === '1'; } catch { dismissed = memoryDismissed; }
    }
    if (forceShow || !dismissed) {
      const timer = window.setTimeout(() => setOpen(true), 1500);
      return () => window.clearTimeout(timer);
    }
  }, []);
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);
  const close = () => {
    const now = String(Date.now());
    try { localStorage.setItem(CLOSE_KEY, now); }
    catch { try { sessionStorage.setItem(FALLBACK_KEY, '1'); } catch { memoryDismissed = true; } }
    setOpen(false);
  };
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-ink/65 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="welcome-title" className="relative grid max-h-[calc(100dvh-2rem)] w-full max-w-3xl grid-cols-1 overflow-y-auto border border-gold/50 bg-[#211629] text-ivory shadow-lift md:grid-cols-2">
        <button type="button" onClick={close} aria-label="Close promotion" className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center border border-gold/40 bg-ink/60 text-ivory transition hover:bg-gold hover:text-ink"><X size={19} /></button>
        <div className="relative h-[180px] shrink-0 md:h-auto md:min-h-[430px]">
          <Img src="/placeholders/hero.svg" alt="Queen Jewellery collection" sizes="(min-width:768px) 384px, 100vw" className="object-cover opacity-75" />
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

let memoryDismissed = false;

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
