'use server';
import { type PaymentSession, getProvider } from '@/lib/payments';
import { loadConfig, settleOrder } from '@/lib/payments/settle';
import { hasServiceRole } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { headers } from 'next/headers';

async function checkoutSiteUrl() {
  const h = await headers();
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
  let configuredHost = '';
  try { configuredHost = configured ? new URL(configured).hostname : ''; } catch { /* Ignore an invalid configured origin and use the request host. */ }
  const requestHost = (h.get('x-forwarded-host') || h.get('host') || '').split(',')[0].trim();
  const requestProtocol = (h.get('x-forwarded-proto') || (requestHost.includes('localhost') ? 'http' : 'https')).split(',')[0].trim();
  const isPreviewHost = (host: string) => host.endsWith('.vercel.app') && host !== 'queen-jewellery.vercel.app';
  const configuredIsLocalInProduction = process.env.NODE_ENV === 'production' && ['localhost', '127.0.0.1'].includes(configuredHost);
  if (configured && configuredHost && !configuredIsLocalInProduction && !isPreviewHost(configuredHost)) return configured;
  if (requestHost && !isPreviewHost(requestHost)) return `${requestProtocol}://${requestHost}`;
  return 'https://queen-jewellery.vercel.app';
}

/** Starts (or retries) an online payment for an already-created order using whichever provider the admin configured. */
export async function startOnlinePayment(orderId: string): Promise<{ ok: boolean; session?: PaymentSession; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in to place your order.' };
  if (!hasServiceRole()) return { ok: false, error: 'Online payment is not fully set up yet (server key missing). Please choose Pay on delivery or contact us.' };
  const { data } = await supabase.rpc('get_order_public', { p_id: orderId });
  const o = (data as { order?: { id: string; user_id: string; order_number: string; total: number; customer_name: string; email: string; phone: string; payment_method: string; payment_status: string } } | null)?.order;
  if (!o) return { ok: false, error: 'Order not found' };
  if (o.user_id !== user.id) return { ok: false, error: 'Order not found' };
  if (o.payment_method === 'cod') return { ok: false, error: 'This order is pay-on-delivery.' };
  if (o.payment_status === 'paid') return { ok: false, error: 'This order is already paid.' };
  try {
    const { provider: pid, enabled, config } = await loadConfig();
    const provider = getProvider(pid);
    if (!enabled || !provider) return { ok: false, error: 'Online payment is not available right now.' };
    const session = await provider.createSession(
      { id: o.id, order_number: o.order_number, total: Number(o.total), currency: 'INR', siteUrl: await checkoutSiteUrl(), customer: { name: o.customer_name, email: o.email, phone: o.phone } }, config);
    return { ok: true, session };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Could not start payment' };
  }
}

/** Called by the confirmation page after the customer returns from the gateway: asks the gateway for the real status. */
export async function verifyOnlinePayment(orderId: string): Promise<'paid' | 'failed' | 'pending' | 'none'> {
  if (!hasServiceRole() || !/^[0-9a-f-]{36}$/i.test(orderId)) return 'none';
  try { return await settleOrder(orderId); } catch { return 'pending'; }
}
