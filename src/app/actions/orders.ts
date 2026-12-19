'use server';
import { revalidatePath } from 'next/cache';
import { emailShell, sendEmail } from '@/lib/email';
import { createClient, getAdminRole } from '@/lib/supabase/server';
import { ORDER_STATUSES, type OrderStatus } from '@/lib/types';
import { formatPrice, ORDER_STATUS_LABEL } from '@/lib/utils';

type CheckoutOrderInput = {
  name: string; phone: string; address_line1: string; address_line2?: string; city: string; state: string; pincode: string;
  coupon_code?: string; payment_method: string; notes?: string; items: { product_id: string; quantity: number }[];
};
type CheckoutField = 'name' | 'phone' | 'line1' | 'city' | 'state' | 'pincode';
const CHECKOUT_ERRORS: Record<CheckoutField, string> = {
  name: 'Enter your full name', phone: 'Enter a valid 10-digit mobile number', line1: 'Enter your address',
  city: 'Enter your city', state: 'Select your state', pincode: 'Enter a valid 6-digit pincode',
};

function checkoutBusinessError(message: string): string | null {
  if (/^Only \d+ left of .+$/.test(message) || /^.+ is no longer available$/.test(message)) return message;
  if (/^(Your cart is empty|Invalid quantity|Online payment is not available yet|Pay on delivery is not available)$/.test(message)) return message;
  if (/^Your account cannot place orders(?:\.|$)/.test(message)) return message;
  if (/^(Coupon|Minimum order value)/i.test(message)) return message;
  return null;
}

/** Customer: validate and create an order through the authenticated database function. */
export async function createCheckoutOrder(input: CheckoutOrderInput): Promise<{ data?: { id: string; payment_method: string }; error?: string; field: CheckoutField | null }> {
  const phone = input.phone.trim().replace(/[\s-]/g, '').replace(/^\+91/, '').replace(/^0/, '');
  const values: Record<CheckoutField, string> = {
    name: input.name.trim(), phone, line1: input.address_line1.trim(), city: input.city.trim(), state: input.state.trim(), pincode: input.pincode.trim(),
  };
  let field: CheckoutField | null = null;
  for (const key of Object.keys(CHECKOUT_ERRORS) as CheckoutField[]) {
    const valid = key === 'phone' ? /^\d{10}$/.test(values.phone)
      : key === 'pincode' ? /^\d{6}$/.test(values.pincode)
        : values[key].length > 0;
    if (!valid) { field = key; break; }
  }
  if (field) {
    console.error('[checkout] validation failed:', field);
    return { error: CHECKOUT_ERRORS[field], field };
  }

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: 'Please log in to place your order.', field: null };
    const payload = {
      ...input, name: values.name, phone: values.phone, address_line1: values.line1, address_line2: input.address_line2?.trim() ?? '',
      city: values.city, state: values.state, pincode: values.pincode, coupon_code: input.coupon_code?.trim() ?? '', notes: input.notes?.trim() ?? '',
    };
    const { data, error } = await supabase.rpc('create_order', { p: payload });
    if (error) {
      const pgError = error as typeof error & { details?: string | null; hint?: string | null };
      console.error('[checkout] create_order failed', {
        code: pgError.code || 'unknown',
        message: pgError.message,
        details: pgError.details ?? null,
        hint: pgError.hint ?? null,
      });
      const detail = pgError.details ?? '';
      const key = detail.match(/(?:^|\s)field:(name|phone|line1|city|state|pincode)/)?.[1] as CheckoutField | undefined;
      if (key) {
        return { error: CHECKOUT_ERRORS[key], field: key };
      }
      return { error: checkoutBusinessError(pgError.message) || `We could not create your order (code ${pgError.code || 'unknown'}). Please try again.`, field: null };
    }
    if (!data || typeof data !== 'object' || !('id' in data)) {
      console.error('[checkout] create_order failed');
      return { error: 'We could not confirm your order was created. Please try again.', field: null };
    }
    return { data: data as { id: string; payment_method: string }, field: null };
  } catch {
    console.error('[checkout] create_order failed');
    return { error: 'We could not create your order. Please try again.', field: null };
  }
}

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
