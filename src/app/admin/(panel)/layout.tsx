import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { SetupNeeded } from '@/components/ui/SetupNeeded';
import { isSupabaseConfigured } from '@/lib/env';
import { createClient, getAdminRole } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin', robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) return <SetupNeeded />;
  const role = await getAdminRole();
  if (!role) redirect('/admin/login');
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: s } = await supabase.from('store_settings').select('store_name').eq('id', 1).maybeSingle();
  return <AdminShell role={role} email={user?.email ?? ''} storeName={s?.store_name ?? 'Queen'}>{children}</AdminShell>;
}
