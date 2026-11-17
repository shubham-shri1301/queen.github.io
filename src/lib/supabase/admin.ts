import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL } from '../env';

/**
 * Service-role client. SERVER ONLY (webhooks, payment verification, reading payment secrets).
 * It bypasses Row Level Security, so never import it from a client component and never expose the key.
 */
export function hasServiceRole() {
  return (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').length > 20;
}
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set. Add it in your hosting environment variables (server only) to enable online payments.');
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (i, n) => fetch(i, { ...n, cache: 'no-store' }) } });
}
