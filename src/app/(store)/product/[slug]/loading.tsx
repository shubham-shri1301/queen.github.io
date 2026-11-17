import { Skeleton } from '@/components/ui/Skeleton';

export default function Loading() {
  return (
    <div className="container-x py-10" aria-busy>
      <Skeleton className="mb-6 h-4 w-64" />
      <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <Skeleton className="aspect-[4/5] w-full" />
        <div className="space-y-4"><Skeleton className="h-4 w-24" /><Skeleton className="h-10 w-3/4" /><Skeleton className="h-5 w-40" /><Skeleton className="h-8 w-32" /><Skeleton className="h-28 w-full" /><Skeleton className="h-12 w-full" /></div>
      </div>
    </div>
  );
}
