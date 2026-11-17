import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AddressManager } from '@/components/store/AddressManager';
import { createClient, getUser } from '@/lib/supabase/server';
import type { Address } from '@/lib/types';

export const metadata: Metadata = { title: 'Saved addresses', robots: { index: false } };

export default async function AddressesPage() {
  const user = await getUser();
  if (!user) redirect('/login?next=/account/addresses');
  const supabase = await createClient();
  const { data, error } = await supabase.from('addresses').select('*').eq('user_id', user.id).order('is_default', { ascending: false }).order('created_at');
  if (error) throw new Error(error.message);
  return <AddressManager userId={user.id} initial={(data ?? []) as Address[]} />;
}
