'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { errMsg } from '@/lib/utils';
import { revalidateStorefront } from '@/app/actions/revalidate';

/** Load data with loading / error / reload. `fn` is re-run when `deps` change. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const run = useCallback(async () => {
    setLoading(true); setError(null);
    try { setData(await fnRef.current()); } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { run(); }, deps);
  return { data, setData, loading, error, reload: run };
}

/** Tell the storefront to refresh its cache. Never throws. */
export async function publishChanges() { try { await revalidateStorefront(); } catch { /* non-fatal */ } }

export const throwIf = (error: { message: string } | null) => { if (error) throw new Error(error.message); };
