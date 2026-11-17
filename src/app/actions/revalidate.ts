'use server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { CATALOG_TAG } from '@/lib/data';
import { getAdminRole } from '@/lib/supabase/server';

/** Called by the admin dashboard after every save so the storefront reflects changes immediately. */
export async function revalidateStorefront(): Promise<{ ok: boolean }> {
  const role = await getAdminRole();
  if (!role) return { ok: false };
  revalidateTag(CATALOG_TAG);
  revalidatePath('/', 'layout');
  return { ok: true };
}
