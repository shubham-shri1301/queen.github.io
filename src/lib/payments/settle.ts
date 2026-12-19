import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { getProvider, type PaymentConfig } from './index';

export async function loadConfig(): Promise<{ provider: string; enabled: boolean; config: PaymentConfig }> {
  const db = createAdminClient();
  const [{ data: ps }, { data: sec }] = await Promise.all([
    db.from('payment_settings').select('*').eq('id', 1).maybeSingle(),
    db.from('payment_secrets').select('*').eq('id', 1).maybeSingle(),
  ]);
  return {
    provider: ps?.provider ?? 'none', enabled: !!ps?.is_enabled,
    config: { mode: ps?.mode === 'live' ? 'live' : 'test', publicKey: ps?.public_key ?? null, secretKey: sec?.secret_key ?? null, webhookSecret: sec?.webhook_secret ?? null, extra: ps?.extra ?? {} },
  };
}

/** Idempotently reconcile an online order with the gateway. Safe to call from the webhook and the return page. */
export async function settleOrder(orderId: string): Promise<'paid' | 'failed' | 'pending' | 'none'> {
  const db = createAdminClient();
  const { data: o } = await db.from('orders').select('id,user_id,status,total,payment_method,payment_status,payment_provider').eq('id', orderId).maybeSingle();
  if (!o || o.payment_method === 'cod') return 'none';
  if (o.payment_status === 'paid') return 'paid';
  const { provider: pid, config } = await loadConfig();
  const provider = getProvider(o.payment_provider || pid);
  if (!provider?.fetchStatus) return 'none';
  const r = await provider.fetchStatus(orderId, config);
  if (r.status === 'paid') {
    if (r.amount != null && Math.abs(r.amount - Number(o.total)) > 0.01) {
      await db.from('order_events').insert({ order_id: orderId, status: o.status, note: `Payment amount mismatch (gateway ${r.amount}, order ${o.total}) — please review` });
      return 'pending';
    }
    const { data: upd } = await db.from('orders').update({ payment_status: 'paid', payment_reference: r.reference ?? null, ...(o.status === 'pending' ? { status: 'confirmed' } : {}) })
      .eq('id', orderId).neq('payment_status', 'paid').select('id');
    if (upd?.length) {
      await db.from('order_events').insert({ order_id: orderId, status: o.status === 'pending' ? 'confirmed' : o.status, note: `Online payment received${r.reference ? ` (ref ${r.reference})` : ''}` });
      await db.from('cart_items').delete().eq('user_id', o.user_id);
    }
    return 'paid';
  }
  if (r.status === 'failed' && o.payment_status === 'pending') await db.from('orders').update({ payment_status: 'failed' }).eq('id', orderId).eq('payment_status', 'pending');
  return r.status;
}
