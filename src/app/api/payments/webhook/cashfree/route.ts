import { NextResponse } from 'next/server';
import { cashfree } from '@/lib/payments/cashfree';
import { loadConfig, settleOrder } from '@/lib/payments/settle';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  const raw = await req.text(); // signature is over the RAW body
  const h: Record<string, string> = {};
  req.headers.forEach((v, k) => { h[k.toLowerCase()] = v; });
  try {
    const { config } = await loadConfig();
    const ev = await cashfree.verify(raw, h, config);
    // Don't trust the body: re-check the real status with Cashfree, then update idempotently.
    await settleOrder(ev.orderId);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'error';
    const bad = /signature|Missing|No order/i.test(msg);
    return NextResponse.json({ ok: false, error: bad ? msg : 'server error' }, { status: bad ? 401 : 500 });
  }
}
// Cashfree sends a test ping when you save the URL in its dashboard.
export async function GET() { return NextResponse.json({ ok: true }); }
