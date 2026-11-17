import { CardsSkeleton, TableSkeleton } from '@/components/admin/ui';

export default function Loading() {
  return <div className="space-y-4"><div className="skeleton h-9 w-56 rounded" /><CardsSkeleton /><TableSkeleton /></div>;
}
