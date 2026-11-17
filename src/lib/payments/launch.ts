'use client';
import type { PaymentSession } from './index';

declare global { interface Window { Cashfree?: (o: { mode: string }) => { checkout: (o: { paymentSessionId: string; redirectTarget?: string }) => Promise<unknown> } } }

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`) && window.Cashfree) return resolve();
    const s = document.createElement('script');
    s.src = src; s.async = true; s.onload = () => resolve(); s.onerror = () => reject(new Error('Could not load the payment window. Check your connection and try again.'));
    document.head.appendChild(s);
  });
}

/** Opens the gateway's checkout. Resolves only if the page is not navigating away (i.e. an error). */
export async function launchPayment(session: PaymentSession): Promise<void> {
  if (session.type === 'redirect') { window.location.href = session.url; return; }
  if (session.provider === 'cashfree') {
    await loadScript('https://sdk.cashfree.com/js/v3/cashfree.js');
    if (!window.Cashfree) throw new Error('Payment window unavailable.');
    const cf = window.Cashfree({ mode: String(session.payload.mode) });
    // _self: Cashfree sends the customer back to our order page (return_url) when done.
    await cf.checkout({ paymentSessionId: String(session.payload.paymentSessionId), redirectTarget: '_self' });
    return;
  }
  throw new Error('This payment provider is not supported in the browser yet.');
}
