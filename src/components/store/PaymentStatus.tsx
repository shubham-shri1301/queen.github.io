'use client';
import { useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { logPaymentLaunchFailure, startOnlinePayment, verifyOnlinePayment } from '@/app/actions/payments';
import { launchPayment } from '@/lib/payments/launch';
import { useCart } from '@/components/providers/StoreProvider';

/** Shown on the order page for online orders: confirms the real payment status with the gateway and lets the customer retry. */
export function PaymentStatus({ orderId, initial, method, allowPay = true }: { orderId: string; initial: string; method: string; allowPay?: boolean }) {
  const [status, setStatus] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const cart = useCart();
  const cartCleared = useRef(false);
  const online = method !== 'cod';

  useEffect(() => {
    if (online && initial === 'paid' && !cartCleared.current) {
      cartCleared.current = true;
      cart.clear();
    }
  }, [initial, online, cart.clear]);

  useEffect(() => {
    if (!online || initial === 'paid') return;
    let stop = false; let tries = 0;
    const tick = async () => {
      const r = await verifyOnlinePayment(orderId);
      if (stop) return;
      if (r === 'paid' || r === 'failed') {
        setStatus(r);
        if (r === 'paid') {
          if (!cartCleared.current) { cartCleared.current = true; cart.clear(); }
          window.location.reload();
        }
        return;
      }
      if (++tries < 5) setTimeout(tick, 3000);
    };
    tick();
    return () => { stop = true; };
  }, [orderId, initial, online, cart.clear]);

  const pay = async () => {
    setBusy(true); setErr('');
    let r: Awaited<ReturnType<typeof startOnlinePayment>>;
    try { r = await startOnlinePayment(orderId); } catch {
      setBusy(false);
      setErr('Payment could not start. Your order is saved; please try again.');
      return;
    }
    if (!r.ok || !r.session) { setBusy(false); setErr(`${r.error ?? 'Payment could not start.'} Payment did not complete. Your cart is saved, please try again.`); return; }
    try { await launchPayment(r.session); } catch (e) {
      const reason = e instanceof Error ? e.message : 'Unknown error';
      await logPaymentLaunchFailure(orderId, reason.startsWith('Could not load') ? 'sdk-load' : 'checkout', reason);
      setErr(`Payment could not open: ${reason}. Payment did not complete. Your cart is saved, please try again.`);
    }
    setBusy(false);
  };

  if (!online) return null;
  if (status === 'paid') return <p className="mt-3 text-sm text-success">Payment received. Thank you!</p>;
  return (
    <div className="mt-3 space-y-3">
      <p className={status === 'failed' ? 'text-sm text-danger' : 'text-sm text-ink-500'}>{status === 'failed' ? 'Payment did not complete. Your cart is saved, please try again.' : 'Payment is pending. If you already paid, this updates in a few seconds.'}</p>
      {allowPay && status === 'pending' && <button type="button" onClick={pay} disabled={busy} className="btn-primary w-full">{busy ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} Pay now</button>}
      {err && <p className="field-error" role="alert">{err}</p>}
    </div>
  );
}
