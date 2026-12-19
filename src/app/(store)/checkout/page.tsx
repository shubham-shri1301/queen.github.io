import type { Metadata } from 'next';
import { CheckoutView } from '@/components/store/CheckoutView';
import { getSettings } from '@/lib/data';
import { getUser } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false, follow: false } };

export default async function CheckoutPage() {
  const user = await getUser();
  if (!user) redirect('/register?next=%2Fcheckout');
  const s = await getSettings();
  return <CheckoutView shippingFee={Number(s.shipping_fee)} freeAbove={Number(s.free_shipping_above)} />;
}
