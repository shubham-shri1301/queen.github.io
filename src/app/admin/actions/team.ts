'use server';

import { revalidatePath } from 'next/cache';
import type { AdminRole } from '@/lib/types';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminRole, getUser } from '@/lib/supabase/server';

const ROLES: AdminRole[] = ['super_admin', 'admin', 'content_manager', 'order_manager'];
type Result = { ok: true; invited?: boolean } | { ok: false; error: string };

async function requireSuperAdmin() {
  return (await getAdminRole()) === 'super_admin';
}

export async function addTeamMember(rawEmail: string, role: AdminRole): Promise<Result> {
  if (!(await requireSuperAdmin())) return { ok: false, error: 'Only a Super Admin can manage the team.' };
  const email = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Enter a valid email.' };
  if (!ROLES.includes(role)) return { ok: false, error: 'Choose a valid role.' };

  try {
    const admin = createAdminClient();
    let user: { id: string; email?: string; email_confirmed_at?: string | null } | undefined;
    for (let page = 1; page <= 100; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw error;
      user = data.users.find((candidate) => candidate.email?.trim().toLowerCase() === email);
      if (user || data.users.length < 1000) break;
    }

    let invited = false;
    if (!user) {
      const { data, error } = await admin.auth.admin.inviteUserByEmail(email);
      if (error) throw error;
      user = data.user;
      invited = true;
    } else if (!user.email_confirmed_at) {
      // A pending auth account cannot sign in yet. Resend the signup verification email.
      const { error } = await admin.auth.resend({ type: 'signup', email });
      if (error) throw error;
      invited = true;
    }

    const { error } = await admin.from('admin_users').insert({ user_id: user.id, role });
    if (error) {
      if (error.code === '23505') return { ok: false, error: 'This person is already on the team.' };
      throw error;
    }
    revalidatePath('/admin/team');
    return { ok: true, invited };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Could not add team member.' };
  }
}

export async function changeTeamRole(userId: string, role: AdminRole): Promise<Result> {
  if (!(await requireSuperAdmin())) return { ok: false, error: 'Only a Super Admin can manage the team.' };
  if ((await getUser())?.id === userId) return { ok: false, error: 'You cannot change your own role.' };
  if (!ROLES.includes(role)) return { ok: false, error: 'Choose a valid role.' };
  try {
    const admin = createAdminClient();
    const { data: target, error: readError } = await admin.from('admin_users').select('role').eq('user_id', userId).maybeSingle();
    if (readError) throw readError;
    if (!target) return { ok: false, error: 'Team member not found.' };
    if (target.role === 'super_admin' && role !== 'super_admin') {
      const { count, error } = await admin.from('admin_users').select('*', { count: 'exact', head: true }).eq('role', 'super_admin');
      if (error) throw error;
      if ((count ?? 0) <= 1) return { ok: false, error: 'There must be at least one Super Admin.' };
    }
    const { error } = await admin.from('admin_users').update({ role }).eq('user_id', userId);
    if (error) throw error;
    revalidatePath('/admin/team');
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Could not update role.' };
  }
}

export async function removeTeamMember(userId: string): Promise<Result> {
  if (!(await requireSuperAdmin())) return { ok: false, error: 'Only a Super Admin can manage the team.' };
  if ((await getUser())?.id === userId) return { ok: false, error: 'You cannot remove your own access.' };
  try {
    const admin = createAdminClient();
    const { data: target, error: readError } = await admin.from('admin_users').select('role').eq('user_id', userId).maybeSingle();
    if (readError) throw readError;
    if (!target) return { ok: false, error: 'Team member not found.' };
    if (target.role === 'super_admin') {
      const { count, error } = await admin.from('admin_users').select('*', { count: 'exact', head: true }).eq('role', 'super_admin');
      if (error) throw error;
      if ((count ?? 0) <= 1) return { ok: false, error: 'There must be at least one Super Admin.' };
    }
    const { error } = await admin.from('admin_users').delete().eq('user_id', userId);
    if (error) throw error;
    revalidatePath('/admin/team');
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Could not remove team member.' };
  }
}
