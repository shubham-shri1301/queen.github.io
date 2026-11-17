import { SetupNeeded } from '@/components/ui/SetupNeeded';
import { StoreProvider } from '@/components/providers/StoreProvider';
import { StoreChrome } from '@/components/store/StoreChrome';
import { getCategories, getSettings } from '@/lib/data';
import { isSupabaseConfigured } from '@/lib/env';

// Rendered per request; the heavy lifting is cached by tag in lib/data.ts, so admin changes appear instantly and builds never need the database.
export const dynamic = 'force-dynamic';

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) return <SetupNeeded />;
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);
  return (
    <StoreProvider>
      <StoreChrome settings={settings} categories={categories}>{children}</StoreChrome>
    </StoreProvider>
  );
}
