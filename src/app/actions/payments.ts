'use server';
import { type PaymentSession, getProvider } from '@/lib/payments';
import { loadConfig, settleOrder } from '@/lib/payments/settle';
import { hasServiceRole } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { headers } from 'next/headers';
import type { User } from '@supabase/supabase-js';
import { CashfreeApiError } from '@/lib/payments/cashfree';

async function checkoutSiteUrl() {
  const h = await headers();
  if (process.env.NODE_ENV === 'production') return 'https://queen-jewellery.vercel.app';
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
  let configuredHost = '';
  try { configuredHost = configured ? new URL(configured).hostname : ''; } catch { /* Ignore an invalid configured origin and use the request host. */ }
  const requestHost = (h.get('x-forwarded-host') || h.get('host') || '').split(',')[0].trim();
  const requestProtocol = (h.get('x-forwarded-proto') || (requestHost.includes('localhost') ? 'http' : 'https')).split(',')[0].trim();
  const isPreviewHost = (host: string) => host.endsWith('.vercel.app') && host !== 'queen-jewellery.vercel.app';
  if (configured && configuredHost && !isPreviewHost(configuredHost)) return configured;
  if (requestHost && !isPreviewHost(requestHost)) return `${requestProtocol}://${requestHost}`;
  console.error('[checkout] redirect target unavailable; using canonical site origin');
  return 'https://queen-jewellery.vercel.app';
}

/** Starts (or retries) an online payment for an already-created order using whichever provider the admin configured. */
export async function startOnlinePayment(orderId: string): Promise<{ ok: boolean; session?: PaymentSession; error?: string }> {
  let supabase: Awaited<ReturnType<typeof createClient>>;
  let user: User | null;
  try {
    supabase = await createClient();
    const auth = await supabase.auth.getUser();
    user = auth.data.user;
  } catch {
    console.error('[checkout] payment authorization failed');
    return { ok: false, error: 'We could not verify your sign-in. Please refresh and try again.' };
  }
  if (!user) { console.error('[checkout] payment authorization failed'); return { ok: false, error: 'Please log in to place your order.' }; }
  if (!hasServiceRole()) { console.error('[checkout] cashfree session failed: payment service unavailable'); return { ok: false, error: 'Online payment is not fully set up yet. Please choose Pay on delivery or contact us.' }; }
  const { data, error: orderLookupError } = await supabase.rpc('get_order_public', { p_id: orderId });
  if (orderLookupError) { console.error('[checkout] payment order lookup failed'); return { ok: false, error: 'We could not load your order for payment. Please try again.' }; }
  const o = (data as { order?: { id: string; user_id: string; order_number: string; total: number; customer_name: string; email: string; phone: string; payment_method: string; payment_status: string } } | null)?.order;
  if (!o) { console.error('[checkout] payment order lookup failed'); return { ok: false, error: 'We could not load your order for payment. Please try again.' }; }
  if (o.user_id !== user.id) { console.error('[checkout] payment order authorization failed'); return { ok: false, error: 'Order not found' }; }
  if (o.payment_method === 'cod') { console.error('[checkout] payment session requested for pay-on-delivery order'); return { ok: false, error: 'This order is pay-on-delivery.' }; }
  if (o.payment_status === 'paid') { console.error('[checkout] payment session requested for an already-paid order'); return { ok: false, error: 'This order is already paid.' }; }
  let providerId = '';
  try {
    const { provider: pid, enabled, config } = await loadConfig();
    providerId = pid;
    const provider = getProvider(pid);
    if (!enabled || !provider) { console.error('[checkout] cashfree session failed: provider unavailable'); return { ok: false, error: 'Online payment is not available right now.' }; }
    const siteUrl = await checkoutSiteUrl();
    const target = new URL(`/order-confirmation/${o.id}`, siteUrl);
    if (target.pathname !== `/order-confirmation/${o.id}`) {
      console.error('[checkout] redirect target invalid');
      return { ok: false, error: 'The payment return address is unavailable. Please try again later.' };
    }
    const session = await provider.createSession(
      { id: o.id, order_number: o.order_number, total: Number(o.total), currency: 'INR', siteUrl, customer: { name: o.customer_name, email: o.email, phone: o.phone } }, config);
    if (pid === 'cashfree' && (session.type !== 'client' || session.provider !== 'cashfree' || !session.payload.paymentSessionId)) {
      console.error('[checkout] cashfree session failed: missing payment session');
      return { ok: false, error: 'Cashfree did not return a payment session. Your order was created; please try again.' };
    }
    return { ok: true, session };
  } catch (e) {
    if (e instanceof CashfreeApiError) {
      const safeMessage = e.message.replace(/\b[A-Za-z0-9_-]{32,}\b/g, '[redacted]').slice(0, 300);
      const safeCode = e.code?.replace(/\b[A-Za-z0-9_-]{32,}\b/g, '[redacted]').slice(0, 80) ?? null;
      console.error('[checkout] cashfree create-order failed', { code: safeCode, message: safeMessage });
      return { ok: false, error: `Payment could not start: ${safeMessage}${safeCode ? ` (code: ${safeCode})` : ''}. Your order is saved, you can pay again from My Orders.` };
    }
    const message = e instanceof Error ? e.message.replace(/\b[A-Za-z0-9_-]{32,}\b/g, '[redacted]').slice(0, 300) : 'Unknown error';
    console.error(providerId === 'cashfree' ? '[checkout] cashfree session failed' : '[checkout] payment session failed', { message });
    return { ok: false, error: `Payment could not start: ${message}. Your order is saved, you can pay again from My Orders.` };
  }
}

/** Records a client-side Cashfree launch failure without accepting or logging gateway credentials. */
export async function logPaymentLaunchFailure(orderId: string, step: 'sdk-load' | 'checkout', reason?: string): Promise<void> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.rpc('get_order_public', { p_id: orderId });
    const order = (data as { order?: { user_id: string } } | null)?.order;
    if (order?.user_id === user.id) {
      const safeReason = reason?.replace(/\b[A-Za-z0-9_-]{32,}\b/g, '[redacted]').replace(/[\r\n]/g, ' ').slice(0, 300);
      console.error('[checkout] cashfree checkout launch failed', { step, reason: safeReason || 'Unknown error' });
    }
  } catch {
    console.error('[checkout] cashfree checkout launch failure could not be recorded');
  }
}

/** Called by the confirmation page after the customer returns from the gateway: asks the gateway for the real status. */
export async function verifyOnlinePayment(orderId: string): Promise<'paid' | 'failed' | 'pending' | 'none'> {
  if (!hasServiceRole() || !/^[0-9a-f-]{36}$/i.test(orderId)) return 'none';
  try { return await settleOrder(orderId); } catch { return 'pending'; }
}
