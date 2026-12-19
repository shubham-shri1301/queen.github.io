import { createHmac, timingSafeEqual } from 'node:crypto';
import { type PaymentConfig, type PaymentProvider, type PaymentOrder } from './index';

// Cashfree Payment Gateway, API version 2023-08-01
// Docs: https://www.cashfree.com/docs/api-reference/payments/previous/v2023-08-01/orders/create
//   test mode → https://sandbox.cashfree.com/pg   live mode → https://api.cashfree.com/pg
// "Public key" in Admin → Payments = Cashfree App ID (x-client-id); "Secret key" = Cashfree Secret Key (x-client-secret).
const API_VERSION = '2023-08-01';
const base = (mode: string) => {
  const expectedHost = mode === 'live' ? 'api.cashfree.com' : 'sandbox.cashfree.com';
  const configuredBase = process.env.CASHFREE_API_BASE;
  if (configuredBase) {
    let configuredHost = '';
    try { configuredHost = new URL(configuredBase).hostname; } catch { throw new Error('Cashfree API base URL is invalid.'); }
    if (configuredHost !== expectedHost) throw new Error(`Cashfree environment mismatch: ${mode} mode requires ${expectedHost}.`);
    return configuredBase.replace(/\/$/, '');
  }
  return mode === 'live' ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg';
};

export class CashfreeApiError extends Error {
  constructor(readonly code: string | null, message: string) {
    super(message);
    this.name = 'CashfreeApiError';
  }
}

function headers(c: PaymentConfig) {
  if (!c.publicKey || !c.secretKey) throw new Error('Online payment is not configured. Add the Cashfree App ID and Secret Key in Admin → Payment settings.');
  return { 'x-client-id': c.publicKey, 'x-client-secret': c.secretKey, 'x-api-version': API_VERSION, 'Content-Type': 'application/json' };
}

type CfOrder = { order_id: string; order_status: string; order_amount: number; payment_session_id?: string };

async function cf<T>(c: PaymentConfig, path: string, init?: RequestInit): Promise<{ status: number; body: T & { message?: string; code?: string } }> {
  const res = await fetch(`${base(c.mode)}${path}`, { ...init, headers: { ...headers(c), ...(init?.headers ?? {}) }, cache: 'no-store' });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

export const cashfree: PaymentProvider = {
  id: 'cashfree',
  label: 'Cashfree',

  async createSession(order: PaymentOrder, c) {
    const siteUrl = (order.siteUrl || process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
    const digits = order.customer.phone.replace(/\D/g, '').slice(-10);
    const meta: Record<string, string> = {};
    if (siteUrl) meta.return_url = `${siteUrl}/order-confirmation/${order.id}`;
    if (siteUrl.startsWith('https://')) meta.notify_url = `${siteUrl}/api/payments/webhook/cashfree`; // Cashfree requires HTTPS
    const r = await cf<CfOrder>(c, '/orders', {
      method: 'POST',
      body: JSON.stringify({
        order_id: order.id, // our order UUID: 36 chars, letters/digits/hyphen – valid for Cashfree
        order_amount: Number(order.total.toFixed(2)),
        order_currency: order.currency || 'INR',
        customer_details: { customer_id: order.id.replace(/-/g, ''), customer_name: order.customer.name, customer_email: order.customer.email, customer_phone: digits },
        order_meta: meta,
        order_note: `Order ${order.order_number}`,
      }),
    });
    let sessionId = r.body.payment_session_id;
    if (r.status === 409 || (r.status === 400 && /already exists|duplicate/i.test(r.body.message ?? ''))) {
      // Retrying payment for the same order: fetch the existing Cashfree order and reuse its session.
      const ex = await cf<CfOrder>(c, `/orders/${order.id}`);
      if (ex.status >= 400) throw new CashfreeApiError(ex.body.code ?? null, ex.body.message || `HTTP ${ex.status}`);
      if (ex.body.order_status === 'PAID') throw new Error('This order is already paid.');
      sessionId = ex.body.payment_session_id;
    } else if (r.status >= 400) {
      throw new CashfreeApiError(r.body.code ?? null, r.body.message || `HTTP ${r.status}`);
    }
    if (!sessionId) throw new CashfreeApiError(r.body.code ?? null, r.body.message || 'Cashfree did not return a payment session.');
    return { type: 'client', provider: 'cashfree', payload: { paymentSessionId: sessionId, mode: c.mode === 'live' ? 'production' : 'sandbox' }, reference: order.id };
  },

  /** Authoritative status straight from Cashfree (never trust the browser or the webhook body alone). */
  async fetchStatus(orderId, c) {
    const r = await cf<CfOrder>(c, `/orders/${orderId}`);
    if (r.status >= 400) throw new Error(`Cashfree: ${r.body.message || `HTTP ${r.status}`}`);
    const st = r.body.order_status;
    let reference: string | undefined;
    if (st === 'PAID') {
      const p = await cf<{ cf_payment_id?: number | string; payment_status?: string }[]>(c, `/orders/${orderId}/payments`);
      const ok = Array.isArray(p.body) ? p.body.find((x) => x.payment_status === 'SUCCESS') : undefined;
      reference = ok?.cf_payment_id != null ? String(ok.cf_payment_id) : undefined;
    }
    return { status: st === 'PAID' ? 'paid' : st === 'EXPIRED' || st === 'TERMINATED' ? 'failed' : 'pending', amount: Number(r.body.order_amount), reference };
  },

  /** Webhook: payload = RAW request body string. signature = base64(HMAC-SHA256(timestamp + rawBody, secretKey)). */
  async verify(payload, h, c) {
    const raw = String(payload);
    const ts = h['x-webhook-timestamp'], sig = h['x-webhook-signature'];
    if (!c.secretKey || !ts || !sig) throw new Error('Missing signature');
    const ok = [`${ts}${raw}`, `${ts}.${raw}`].some((s) => {
      const exp = Buffer.from(createHmac('sha256', c.secretKey!).update(s).digest('base64'));
      const got = Buffer.from(sig);
      return exp.length === got.length && timingSafeEqual(exp, got);
    });
    if (!ok) throw new Error('Invalid signature');
    const ev = JSON.parse(raw) as { type?: string; data?: { order?: { order_id?: string }; payment?: { payment_status?: string; cf_payment_id?: number | string } } };
    const orderId = ev.data?.order?.order_id;
    if (!orderId) throw new Error('No order in webhook');
    const s = ev.data?.payment?.payment_status;
    return { orderId, status: ev.type === 'PAYMENT_SUCCESS_WEBHOOK' || s === 'SUCCESS' ? 'paid' : 'failed', reference: ev.data?.payment?.cf_payment_id != null ? String(ev.data.payment.cf_payment_id) : undefined };
  },
};
