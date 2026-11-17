import { Skeleton } from '@/components/ui/Skeleton';

export default function Loading() {
  return <div className="container-x py-20" aria-busy><Skeleton className="mx-auto mb-12 h-10 w-64" /><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[4/5]" />)}</div></div>;
}
