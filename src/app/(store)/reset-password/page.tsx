import type { Metadata } from 'next';
import { ResetForm } from '@/components/store/AuthForms';

export const metadata: Metadata = { title: 'Set new password', robots: { index: false } };

export default function Page() {
  return <ResetForm />;
}
