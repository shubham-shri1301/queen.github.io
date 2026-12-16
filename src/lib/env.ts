export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
// Supabase's newer publishable key is interchangeable with the legacy anon key
// for public clients. Keep accepting the legacy variable for existing installs.
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  || '';

export type SupabaseConfigStatus = 'ready' | 'missing_url' | 'invalid_url' | 'missing_key' | 'invalid_key';

function validSupabaseUrl(value: string) {
  try {
    const url = new URL(value);
    const local = ['localhost', '127.0.0.1'].includes(url.hostname);
    return (url.protocol === 'https:' || (local && url.protocol === 'http:'))
      && !url.hostname.includes('YOUR-PROJECT');
  } catch { return false; }
}

function validPublicKey(value: string) {
  if (/^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value)) return true;
  return value.startsWith('sb_publishable_') && value.length > 'sb_publishable_'.length + 12;
}

/** Describes local configuration without exposing any credential values. */
export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  if (!SUPABASE_URL) return 'missing_url';
  if (!validSupabaseUrl(SUPABASE_URL)) return 'invalid_url';
  if (!SUPABASE_ANON_KEY) return 'missing_key';
  if (!validPublicKey(SUPABASE_ANON_KEY)) return 'invalid_key';
  return 'ready';
}

export const isSupabaseConfigured = () => getSupabaseConfigStatus() === 'ready';
