'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useAuth, useUI } from '@/components/providers/StoreProvider';
import { StarPicker, Stars } from '@/components/ui/Stars';
import { createClient } from '@/lib/supabase/client';
import type { Review } from '@/lib/types';
import { errMsg, formatDate } from '@/lib/utils';

export function ProductReviews({ productId, productName, reviews, avg, count }: { productId: string; productName: string; reviews: Review[]; avg: number; count: number }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const ui = useUI();
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (body.trim().length < 10) { setErr('Please write at least a few words (10+ characters).'); return; }
    setBusy(true); setErr('');
    const display = name.trim() || (user.user_metadata?.full_name as string) || user.email?.split('@')[0] || 'Customer';
    const { error } = await createClient().from('reviews').insert({ product_id: productId, user_id: user.id, customer_name: display, rating, body: body.trim(), product_label: productName, status: 'pending', show_on_home: false });
    setBusy(false);
    if (error) { setErr(errMsg(error)); return; }
    setDone(true); setBody(''); ui.toast('Thank you! Your review is awaiting approval.');
  };

  return (
    <section id="reviews" aria-label="Customer reviews" className="scroll-mt-28">
      <div className="grid gap-12 lg:grid-cols-[320px_1fr]">
        <div>
          <h2 className="font-serif text-3xl uppercase tracking-[0.1em] text-ink">Reviews</h2>
          {count > 0 ? <div className="mt-4"><p className="font-serif text-5xl text-ink">{avg.toFixed(1)}</p><Stars value={avg} size={18} count={count} /></div> : <p className="mt-3 text-sm text-ink-500">Be the first to review this piece.</p>}
          <div className="mt-8 border border-gold/30 bg-white p-5">
            <h3 className="text-[12px] font-medium uppercase tracking-[0.18em] text-ink">Write a review</h3>
            {done ? <p className="mt-3 text-sm text-success" role="status">Thank you — your review will appear once approved.</p>
              : !user ? <p className="mt-3 text-sm text-ink-500"><Link href={`/login?next=${encodeURIComponent(pathname + '#reviews')}`} className="underline">Sign in</Link> to share your experience.</p> : (
                <form onSubmit={submit} className="mt-3 space-y-3" noValidate>
                  <StarPicker value={rating} onChange={setRating} />
                  <div><label className="field-label" htmlFor="rv-name">Display name</label><input id="rv-name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ananya R." maxLength={40} /></div>
                  <div><label className="field-label" htmlFor="rv-body">Your review</label><textarea id="rv-body" className="field min-h-[110px]" value={body} onChange={(e) => setBody(e.target.value)} maxLength={800} /></div>
                  {err && <p className="field-error" role="alert">{err}</p>}
                  <button className="btn-primary w-full" disabled={busy}>{busy ? 'Submitting…' : 'Submit review'}</button>
                </form>
              )}
          </div>
        </div>
        <ul className="divide-y divide-gold/20">
          {reviews.map((r) => (
            <li key={r.id} className="py-6 first:pt-0">
              <div className="flex items-center justify-between gap-4"><Stars value={r.rating} size={15} /><time className="text-xs text-ink-400" dateTime={r.created_at}>{formatDate(r.created_at)}</time></div>
              <p className="mt-3 text-[15px] leading-relaxed text-ink">{r.body}</p>
              <p className="mt-3 text-xs uppercase tracking-wider text-ink-400">— {r.customer_name}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
