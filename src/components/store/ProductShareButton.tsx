'use client';

import { Share2 } from 'lucide-react';
import { useState } from 'react';

export function ProductShareButton({ name, price, image, className = '' }: { name: string; price: number; image?: string | null; className?: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const field = document.createElement('textarea');
      field.value = url; field.style.position = 'fixed'; field.style.opacity = '0';
      document.body.appendChild(field); field.select(); document.execCommand('copy'); field.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }

  async function share() {
    const title = name;
    const text = `${name} — ₹${price.toLocaleString('en-IN')}`;
    const url = window.location.href;
    if (typeof navigator.share === 'function') {
      try {
        let files: File[] | undefined;
        if (image && typeof navigator.canShare === 'function') {
          try {
            const response = await fetch(image);
            if (response.ok) {
              const blob = await response.blob();
              const filename = decodeURIComponent(new URL(image, url).pathname.split('/').pop() || 'product-image');
              const file = new File([blob], filename, { type: blob.type || 'image/jpeg' });
              if (navigator.canShare({ files: [file] })) files = [file];
            }
          } catch { /* Share the product link when the image cannot be attached. */ }
        }
        await navigator.share({ title, text, url, ...(files ? { files } : {}) });
        setOpen(false);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    setOpen((value) => !value);
  }

  const link = typeof window === 'undefined' ? '' : window.location.href;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${name} — ₹${price.toLocaleString('en-IN')}\n${link}`)}`;

  return (
    <div className="relative">
      <button type="button" onClick={share} aria-label={`Share ${name}`} aria-expanded={open} className={className || 'flex h-[46px] w-[46px] items-center justify-center border border-gold/50 bg-white transition hover:border-gold-600'}>
        <Share2 size={19} strokeWidth={1.5} />
      </button>
      {open && <div className="absolute right-0 top-full z-20 mt-2 w-48 border border-gold/30 bg-ivory-50 p-2 shadow-lift">
        <a href={whatsapp} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} className="block px-3 py-2 text-sm text-ink hover:bg-ivory-100">Share on WhatsApp</a>
        <button type="button" onClick={copyLink} className="block w-full px-3 py-2 text-left text-sm text-ink hover:bg-ivory-100">{copied ? 'Link copied' : 'Copy link'}</button>
        <p className="sr-only" aria-live="polite">{copied ? 'Link copied' : ''}</p>
      </div>}
    </div>
  );
}
