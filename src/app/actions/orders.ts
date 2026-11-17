'use server';
import { revalidatePath } from 'next/cache';
import { emailShell, sendEmail } from '@/lib/email';
import { createClient, getAdminRole } from '@/lib/supabase/server';
import { ORDER_STATUSES, type OrderStatus } from '@/lib/types';
import { formatPrice, ORDER_STATUS_LABEL } from '@/lib/utils';

const STATUS_COPY: Record<string, string> = {
  confirmed: 'We have confirmed your order and are getting it ready.',
  packed: 'Your jewellery has been quality-checked and packed in our signature packaging.',
  shipped: 'Your order is on its way to you.',
  delivered: 'Your order has been delivered. We hope you love it!',
  cancelled: 'Your order has been cancelled. If you did not request this, please contact us.',
  refunded: 'Your refund has been initiated and should reach you within 5–7 working days.',
};

/** Admin: change an order's status, log it in the timeline and email the customer (if email is configured). */
export async function updateOrderStatus(input: {
  orderId: string; status: OrderStatus; note?: string; tracking?: string; paymentStatus?: string;
}): Promise<{ ok: boolean; error?: string; emailed?: boolean }> {
  const role = await getAdminRole();
  if (!role || !['super_admin', 'admin', 'order_manager'].includes(role)) return { ok: false, error: 'You do not have permission to update orders.' };
  if (!ORDER_STATUSES.includes(input.status)) return { ok: false, error: 'Invalid status' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const patch: Record<string, unknown> = { status: input.status };
  if (input.tracking !== undefined) patch.tracking_number = input.tracking || null;
  if (input.paymentStatus) patch.payment_status = input.paymentStatus;
  if (input.status === 'refunded') patch.payment_status = 'refunded';
  if (input.status === 'delivered') {
    const { data: o } = await supabase.from('orders').select('payment_method').eq('id', input.orderId).maybeSingle();
    if (o?.payment_method === 'cod') patch.payment_status = 'paid';
  }

  const { data: order, error } = await supabase.from('orders').update(patch).eq('id', input.orderId).select('*').maybeSingle();
  if (error || !order) return { ok: false, error: error?.message ?? 'Order not found' };

  await supabase.from('order_events').insert({ order_id: input.orderId, status: input.status, note: input.note || null, created_by: user?.id ?? null });

  let emailed = false;
  if (STATUS_COPY[input.status]) {
    const { data: s } = await supabase.from('store_settings').select('store_name').eq('id', 1).maybeSingle();
    const store = s?.store_name ?? 'Queen Jewellery';
    emailed = await sendEmail(
      order.email,
      `Order ${order.order_number} — ${ORDER_STATUS_LABEL[input.status]}`,
      emailShell(store, `Order ${ORDER_STATUS_LABEL[input.status]}`,
        `<p>Hi ${order.customer_name},</p><p>${STATUS_COPY[input.status]}</p>
         <p><strong>Order:</strong> ${order.order_number}<br/><strong>Total:</strong> ${formatPrice(order.total)}
         ${order.tracking_number ? `<br/><strong>Tracking:</strong> ${order.tracking_number}` : ''}</p>
         ${input.note ? `<p>${input.note}</p>` : ''}`),
    );
  }
  revalidatePath('/admin/orders');
  return { ok: true, emailed };
}

/** Customer: send the order-confirmation email right after checkout (no-op without RESEND_API_KEY). */
export async function notifyOrderPlaced(orderId: string): Promise<void> {
  const supabase = await createClient();
  const { data } = await supabase.rpc('get_order_public', { p_id: orderId });
  const order = (data as { order?: { email: string; order_number: string; total: number; customer_name: string } } | null)?.order;
  if (!order) return;
  const { data: s } = await supabase.from('store_settings').select('store_name').eq('id', 1).maybeSingle();
  await sendEmail(order.email, `Thank you — order ${order.order_number}`,
    emailShell(s?.store_name ?? 'Queen Jewellery', 'Thank you for your order',
      `<p>Hi ${order.customer_name},</p><p>We have received your order <strong>${order.order_number}</strong> (${formatPrice(order.total)}). We will email you as it moves through packing and shipping.</p>`));
}
