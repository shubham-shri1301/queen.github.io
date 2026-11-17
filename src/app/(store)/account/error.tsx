'use client';
import { ErrorState } from '@/components/ui/States';

export default function AccountError({ reset }: { error: Error; reset: () => void }) {
  return <ErrorState title="Couldn’t load your account" text="Please try again in a moment." onRetry={reset} />;
}
