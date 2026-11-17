'use client';
import { ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import type { AdminRole } from '@/lib/types';
import { useAdminRole } from './AdminShell';

export function RoleGuard({ allow, children }: { allow: AdminRole[]; children: ReactNode }) {
  const role = useAdminRole();
  if (!allow.includes(role)) {
    return (
      <div className="a-card mx-auto mt-10 flex max-w-md flex-col items-center gap-2 px-6 py-12 text-center">
        <ShieldAlert className="text-danger" size={28} />
        <p className="font-serif text-xl">No access</p>
        <p className="text-sm text-ink-500">Your role doesn’t include this section. Ask a Super Admin if you need it.</p>
      </div>
    );
  }
  return <>{children}</>;
}

export const CONTENT: AdminRole[] = ['super_admin', 'admin', 'content_manager'];
export const ORDERS: AdminRole[] = ['super_admin', 'admin', 'order_manager'];
export const ADMINS: AdminRole[] = ['super_admin', 'admin'];
export const SUPER: AdminRole[] = ['super_admin'];
