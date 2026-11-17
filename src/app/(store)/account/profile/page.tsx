import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ProfileForm } from '@/components/store/ProfileForm';
import { createClient, getUser } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Profile settings', robots: { index: false } };

export default async function ProfilePage() {
  const user = await getUser();
  if (!user) redirect('/login?next=/account/profile');
  const supabase = await createClient();
  const { data } = await supabase.from('profiles').select('full_name, phone').eq('id', user.id).maybeSingle();
  return <ProfileForm userId={user.id} email={user.email ?? ''} name={data?.full_name ?? ''} phone={data?.phone ?? ''} />;
}
