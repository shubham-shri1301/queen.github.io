import { Skeleton, ProductGridSkeleton } from '@/components/ui/Skeleton';

export default function Loading() {
  return (
    <div aria-busy>
      <Skeleton className="h-[60vh] w-full md:h-[78vh]" />
      <div className="container-x py-16"><Skeleton className="mx-auto mb-10 h-8 w-64" /><ProductGridSkeleton count={8} /></div>
    </div>
  );
}
