import { ProductGridSkeleton, Skeleton } from '@/components/ui/Skeleton';

export default function Loading() {
  return (
    <div aria-busy>
      <div className="border-b border-gold/25 bg-ivory-100 py-14"><Skeleton className="mx-auto h-10 w-72" /></div>
      <div className="container-x py-10"><div className="lg:grid lg:grid-cols-[250px_1fr] lg:gap-12"><div className="hidden space-y-4 lg:block">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div><ProductGridSkeleton count={12} /></div></div>
    </div>
  );
}
