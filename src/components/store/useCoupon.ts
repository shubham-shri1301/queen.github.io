'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useCart } from '@/components/providers/StoreProvider';
import { createClient } from '@/lib/supabase/client';
import type { CouponResult } from '@/lib/types';
import { errMsg } from '@/lib/utils';

const KEY = 'queen.coupon';

/** Shared coupon state for the cart drawer and checkout. The discount is only a preview — the server recomputes it in create_order(). */
export function useCoupon() {
  const { lines, ready } = useCart();
  const [code, setCode] = useState<string | null>(null);
  const [discount, setDiscount] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const booted = useRef(false);

  const validate = useCallback(async (c: string, silent = false) => {
    if (!lines.length) return;
    setBusy(true);
    try {
      const { data, error } = await createClient().rpc('validate_coupon', { p_code: c, p_items: lines.map((l) => ({ product_id: l.product_id, quantity: l.quantity })) });
      if (error) throw error;
      const r = data as CouponResult;
      if (r.valid) {
        setCode(r.code ?? c); setDiscount(Number(r.discount ?? 0)); setMessage(silent ? null : r.message);
        try { sessionStorage.setItem(KEY, r.code ?? c); } catch { /* ignore */ }
      } else {
        setCode(null); setDiscount(0); setMessage(r.message);
        try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
      }
    } catch (e) { setMessage(errMsg(e, 'Could not check coupon')); } finally { setBusy(false); }
  }, [lines]);

  // restore + re-validate when the cart changes
  useEffect(() => {
    if (!ready) return;
    let saved: string | null = null;
    try { saved = sessionStorage.getItem(KEY); } catch { /* ignore */ }
    const c = code ?? saved;
    if (!c) { booted.current = true; return; }
    if (!lines.length) { setDiscount(0); return; }
    const t = setTimeout(() => validate(c, true), booted.current ? 350 : 0);
    booted.current = true;
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, lines]);

  const apply = (c: string) => { if (c.trim()) validate(c.trim()); };
  const remove = () => { setCode(null); setDiscount(0); setMessage(null); try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } };
  return { code, discount, message, busy, apply, remove };
}

export const shippingFor = (subtotalAfterDiscount: number, fee: number, freeAbove: number) =>
  subtotalAfterDiscount <= 0 ? 0 : freeAbove > 0 && subtotalAfterDiscount >= freeAbove ? 0 : fee;
