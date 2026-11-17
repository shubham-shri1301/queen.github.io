import { Skeleton } from '@/components/ui/Skeleton';

export default function Loading() {
  return <div className="container-x max-w-4xl py-20" aria-busy><Skeleton className="mx-auto h-12 w-80" /><div className="mt-12 grid gap-8 md:grid-cols-[1.4fr_1fr]"><Skeleton className="h-72" /><Skeleton className="h-72" /></div></div>;
}
