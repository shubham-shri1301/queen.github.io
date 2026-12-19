// ════════════════════════════════════════════════════════════════════
//  Payment architecture (provider-agnostic)
//
//  Checkout never talks to a gateway directly. It:
//    1. creates the order through the create_order() database function (prices computed server-side)
//    2. if the customer chose online payment, calls startOnlinePayment(orderId) (a server action)
//    3. the action looks up the configured provider in payment_settings and delegates to its adapter
//
//  To add a gateway: implement PaymentProvider in ./<name>.ts, register it below, then
//  choose it in Admin → Payment Settings. Checkout and the order tables need NO changes.
// ════════════════════════════════════════════════════════════════════

export type PaymentOrder = { id: string; order_number: string; total: number; currency: string; siteUrl?: string; customer: { name: string; email: string; phone: string } };

export type PaymentConfig = {
  mode: 'test' | 'live';
  publicKey: string | null;
  secretKey: string | null; // read server-side only (service role); never sent to the browser
  webhookSecret: string | null;
  extra: Record<string, unknown>;
};

export type PaymentSession =
  | { type: 'redirect'; url: string; reference?: string }
  | { type: 'client'; provider: string; payload: Record<string, unknown>; reference?: string };

export interface PaymentProvider {
  id: string;
  label: string;
  /** Create a payment session/intent with the gateway for this order. */
  createSession(order: PaymentOrder, config: PaymentConfig): Promise<PaymentSession>;
  /** Verify a webhook or client callback. Return the order's new payment status. */
  verify(payload: unknown, headers: Record<string, string>, config: PaymentConfig): Promise<{ orderId: string; status: 'paid' | 'failed'; reference?: string }>;
  /** Ask the gateway for the order's real payment status (used on return from checkout and after webhooks). */
  fetchStatus?(orderId: string, config: PaymentConfig): Promise<{ status: 'paid' | 'failed' | 'pending'; amount?: number; reference?: string }>;
}

export class ProviderNotImplemented extends Error {
  constructor(provider: string) {
    super(`The ${provider} adapter is not implemented yet. See src/lib/payments/${provider}.ts and the README ("Adding a payment gateway").`);
  }
}

import { razorpay } from './razorpay';
import { cashfree } from './cashfree';
import { stripe } from './stripe';

export const PROVIDERS: Record<string, PaymentProvider> = { razorpay, cashfree, stripe };

export const PROVIDER_OPTIONS = [
  { id: 'none', label: 'None (pay on delivery only)' },
  { id: 'razorpay', label: 'Razorpay' },
  { id: 'cashfree', label: 'Cashfree' },
  { id: 'stripe', label: 'Stripe' },
  { id: 'other', label: 'Other' },
];

export const getProvider = (id: string): PaymentProvider | null => PROVIDERS[id] ?? null;
