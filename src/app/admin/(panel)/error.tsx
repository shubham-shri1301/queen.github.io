'use client';
import { AdminError } from '@/components/admin/ui';

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return <AdminError message={error.message} onRetry={reset} />;
}
