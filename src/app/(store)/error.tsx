'use client';
import { ErrorState } from '@/components/ui/States';

export default function StoreError({ reset }: { error: Error; reset: () => void }) {
  return <div className="container-x py-16"><ErrorState title="We couldn’t load this page" text="Something interrupted the connection to our catalogue. Please try again." onRetry={reset} /></div>;
}
