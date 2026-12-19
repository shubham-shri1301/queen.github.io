'use client';
import { useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { logPaymentLaunchFailure, startOnlinePayment, verifyOnlinePayment } from '@/app/actions/payments';
import { launchPayment } from '@/lib/payments/launch';

/** Shown on the order page for online orders: confirms the real payment status with the gateway and lets the customer retry. */
export function PaymentStatus({ orderId, initial, method }: { orderId: string; initial: string; method: string }) {
  const [status, setStatus] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const online = method !== 'cod';

  useEffect(() => {
    if (!online || initial === 'paid') return;
    let stop = false; let tries = 0;
    const tick = async () => {
      const r = await verifyOnlinePayment(orderId);
      if (stop) return;
      if (r === 'paid' || r === 'failed') { setStatus(r); if (r === 'paid') window.location.reload(); return; }
      if (++tries < 5) setTimeout(tick, 3000);
    };
    tick();
    return () => { stop = true; };
  }, [orderId, initial, online]);

  const pay = async () => {
    setBusy(true); setErr('');
    let r: Awaited<ReturnType<typeof startOnlinePayment>>;
    try { r = await startOnlinePayment(orderId); } catch {
      setBusy(false);
      setErr('Payment could not start. Your order is saved; please try again.');
      return;
    }
    if (!r.ok || !r.session) { setBusy(false); setErr(r.error ?? 'Could not start payment.'); return; }
    try { await launchPayment(r.session); } catch (e) {
      const reason = e instanceof Error ? e.message : 'Unknown error';
      await logPaymentLaunchFailure(orderId, reason.startsWith('Could not load') ? 'sdk-load' : 'checkout', reason);
      setErr(`Payment could not open: ${reason}. Your order is saved; try again from My Orders.`);
    }
    setBusy(false);
  };

  if (!online) return null;
  if (status === 'paid') return <p className="mt-3 text-sm text-success">Payment received. Thank you!</p>;
  return (
    <div className="mt-3 space-y-3">
      <p className="text-sm text-ink-500">{status === 'failed' ? 'Your payment did not go through.' : 'Payment is pending. If you already paid, this updates in a few seconds.'}</p>
      <button type="button" onClick={pay} disabled={busy} className="btn-primary w-full">{busy ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} {status === 'failed' ? 'Try payment again' : 'Pay now'}</button>
      {err && <p className="field-error" role="alert">{err}</p>}
    </div>
  );
}
