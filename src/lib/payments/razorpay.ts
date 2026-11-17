import { ProviderNotImplemented, type PaymentProvider } from './index';

// Placeholder adapter — implement createSession() and verify() with the Razorpay SDK/REST API to go live.
export const razorpay: PaymentProvider = {
  id: 'razorpay',
  label: 'Razorpay',
  async createSession() { throw new ProviderNotImplemented('razorpay'); },
  async verify() { throw new ProviderNotImplemented('razorpay'); },
};
