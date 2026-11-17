import type { Metadata } from 'next';
import { CheckoutView } from '@/components/store/CheckoutView';
import { getSettings } from '@/lib/data';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false, follow: false } };

export default async function CheckoutPage() {
  const s = await getSettings();
  return <CheckoutView shippingFee={Number(s.shipping_fee)} freeAbove={Number(s.free_shipping_above)} />;
}
