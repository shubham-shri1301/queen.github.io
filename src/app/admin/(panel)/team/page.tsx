'use client';
import { Info, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { AdminRole } from '@/lib/types';
import { errMsg, formatDate } from '@/lib/utils';
import { AdminEmpty, AdminError, Badge, ConfirmDialog, Field, PageHeader, Spinner, TableSkeleton } from '@/components/admin/ui';
import { RoleGuard, SUPER } from '@/components/admin/RoleGuard';
import { useLoad } from '@/components/admin/hooks';
import { useToast } from '@/components/admin/AdminToast';

type Member = { user_id: string; role: AdminRole; created_at: string; email: string | null; full_name: string | null };
const ROLES: { id: AdminRole; label: string; hint: string }[] = [
  { id: 'super_admin', label: 'Super Admin', hint: 'Everything, including payments & team' },
  { id: 'admin', label: 'Admin', hint: 'Catalogue, orders, coupons, settings' },
  { id: 'content_manager', label: 'Content Manager', hint: 'Products, homepage, media, reviews' },
  { id: 'order_manager', label: 'Order Manager', hint: 'Orders and customers' },
];

export default function TeamPage() { return <RoleGuard allow={SUPER}><Inner /></RoleGuard>; }

function Inner() {
  const sb = createClient();
  const toast = useToast();
  const { data, loading, error, reload } = useLoad(async () => {
    const { data: { user } } = await sb.auth.getUser();
    const { data: rows, error } = await sb.from('admin_users').select('*').order('created_at');
    if (error) throw new Error(error.message);
    const ids = (rows ?? []).map((r) => r.user_id);
    const { data: profs } = ids.length ? await sb.from('profiles').select('id,email,full_name').in('id', ids) : { data: [] };
    const pm = new Map((profs ?? []).map((p: { id: string; email: string | null; full_name: string | null }) => [p.id, p]));
    return { me: user?.id ?? '', members: (rows ?? []).map((r) => ({ ...r, email: pm.get(r.user_id)?.email ?? null, full_name: pm.get(r.user_id)?.full_name ?? null })) as Member[] };
  });
  const [email, setEmail] = useState(''); const [role, setRole] = useState<AdminRole>('content_manager');
  const [adding, setAdding] = useState(false); const [del, setDel] = useState<Member | null>(null);
  const members = data?.members ?? [];
  const supers = members.filter((m) => m.role === 'super_admin').length;

  async function add() {
    const em = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return toast('Enter a valid email', 'error');
    setAdding(true);
    try {
      const { data: prof, error } = await sb.from('profiles').select('id').ilike('email', em).maybeSingle();
      if (error) throw error;
      if (!prof) throw new Error('No customer account with that email. Ask them to register on the store first.');
      if (members.some((m) => m.user_id === prof.id)) throw new Error('This person is already on the team.');
      const { error: e2 } = await sb.from('admin_users').insert({ user_id: prof.id, role });
      if (e2) throw e2;
      toast('Team member added'); setEmail(''); reload();
    } catch (e) { toast(errMsg(e), 'error'); } finally { setAdding(false); }
  }
  async function change(m: Member, r: AdminRole) {
    if (m.role === 'super_admin' && r !== 'super_admin' && supers <= 1) return toast('There must be at least one Super Admin', 'error');
    const { error } = await sb.from('admin_users').update({ role: r }).eq('user_id', m.user_id);
    if (error) return toast(error.message, 'error'); toast('Role updated'); reload();
  }
  async function remove() {
    if (!del) return;
    const { error } = await sb.from('admin_users').delete().eq('user_id', del.user_id);
    if (error) return toast(error.message, 'error'); toast('Access removed'); setDel(null); reload();
  }
  const blocked = (m: Member) => m.user_id === data?.me || (m.role === 'super_admin' && supers <= 1);

  return (
    <>
      <PageHeader title="Team & roles" subtitle="Control who can sign in to this dashboard and what they can do." />
      <section className="a-card mb-5 p-5">
        <h2 className="mb-1 font-serif text-xl">Add a team member</h2>
        <p className="mb-4 flex gap-2 text-sm text-ink-500"><Info size={16} className="mt-0.5 shrink-0 text-gold-700" />The person must first create a normal customer account on the store with their email. Then add them here.</p>
        <form className="grid gap-3 sm:grid-cols-[1fr_220px_auto]" noValidate onSubmit={(e) => { e.preventDefault(); add(); }}>
          <Field label="Email"><input className="a-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" /></Field>
          <Field label="Role"><select className="a-input" value={role} onChange={(e) => setRole(e.target.value as AdminRole)}>{ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select></Field>
          <button className="a-btn-primary self-end" disabled={adding}>{adding ? <Spinner /> : <UserPlus size={15} />}Add</button>
        </form>
        <p className="mt-2 text-xs text-ink-400">{ROLES.find((r) => r.id === role)?.hint}</p>
      </section>
      {loading && !data ? <TableSkeleton rows={3} cols={4} /> : error ? <AdminError message={error} onRetry={reload} /> : members.length === 0 ? <AdminEmpty title="No team members" /> : (
        <div className="a-card overflow-x-auto">
          <table className="w-full min-w-[620px]">
            <thead><tr className="border-b border-ink/10 bg-ivory-100/60"><th className="a-th">Member</th><th className="a-th">Role</th><th className="a-th">Added</th><th className="a-th" /></tr></thead>
            <tbody className="divide-y divide-ink/5">
              {members.map((m) => (
                <tr key={m.user_id}>
                  <td className="a-td"><p className="font-medium">{m.full_name || m.email || m.user_id.slice(0, 8)}{m.user_id === data?.me && <Badge tone="gold">You</Badge>}</p><p className="text-xs text-ink-400">{m.email}</p></td>
                  <td className="a-td"><select className="a-input !w-auto" value={m.role} onChange={(e) => change(m, e.target.value as AdminRole)} disabled={m.user_id === data?.me} aria-label={`Role for ${m.email}`}>{ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select></td>
                  <td className="a-td text-ink-500">{formatDate(m.created_at)}</td>
                  <td className="a-td text-right"><button className="a-btn-danger !px-2" disabled={blocked(m)} title={blocked(m) ? 'You can’t remove yourself or the last Super Admin' : 'Remove access'} onClick={() => setDel(m)} aria-label={`Remove ${m.email}`}><Trash2 size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmDialog open={!!del} title="Remove access?" text={<>{del?.email} will no longer be able to open the admin dashboard.</>} confirmLabel="Remove" onConfirm={remove} onClose={() => setDel(null)} />
    </>
  );
}
