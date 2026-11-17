import { ProviderNotImplemented, type PaymentProvider } from './index';

// Placeholder adapter — implement createSession() and verify() with the Stripe SDK/REST API to go live.
export const stripe: PaymentProvider = {
  id: 'stripe',
  label: 'Stripe',
  async createSession() { throw new ProviderNotImplemented('stripe'); },
  async verify() { throw new ProviderNotImplemented('stripe'); },
};
