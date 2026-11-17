import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../env';
import type { AdminRole } from '../types';

/** Per-request Supabase client bound to the visitor's cookies (use in server components, route handlers, server actions). */
export async function createClient() {
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          /* called from a Server Component — the middleware refreshes the session instead */
        }
      },
    },
  });
}

export async function getUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
}

/** Returns the signed-in user's admin role or null. Verified by the database (RLS-safe), never trusted from the client. */
export async function getAdminRole(): Promise<AdminRole | null> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data } = await supabase.rpc('admin_role');
  return (data as AdminRole | null) ?? null;
}
