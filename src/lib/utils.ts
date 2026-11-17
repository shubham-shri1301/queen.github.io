import clsx, { type ClassValue } from 'clsx';
import type { Product, ProductCardData, ProductMedia } from './types';

export const cn = (...v: ClassValue[]) => clsx(v);

export const FALLBACK_IMG = '/placeholders/fallback.svg';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const formatPrice = (n: number | string | null | undefined) => inr.format(Number(n ?? 0));

export const formatDate = (d: string | Date | null | undefined, withTime = false) => {
  if (!d) return '—';
  const date = typeof d === 'string' ? new Date(d) : d;
  return date.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
};

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
export const absUrl = (path: string) => (path.startsWith('http') ? path : `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`);

export const sortedMedia = (m?: ProductMedia[]) => [...(m ?? [])].sort((a, b) => a.sort_order - b.sort_order);

export function toCard(p: Product): ProductCardData {
  const images = sortedMedia(p.product_media).filter((m) => m.media_type === 'image');
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    sku: p.sku,
    price: Number(p.price),
    original_price: p.original_price == null ? null : Number(p.original_price),
    discount_percent: p.discount_percent,
    stock: p.stock,
    rating_avg: Number(p.rating_avg),
    rating_count: p.rating_count,
    is_new_arrival: p.is_new_arrival,
    is_bestseller: p.is_bestseller,
    image: images[0]?.url ?? FALLBACK_IMG,
    image2: images[1]?.url ?? null,
    category: p.categories?.name ?? null,
    description: p.description,
    material: p.material,
    colour: p.colour,
    size: p.size,
    weight: p.weight,
  };
}

export const isVideoUrl = (u: string) => /\.(mp4|webm|mov)(\?|$)/i.test(u);

export const debounce = <A extends unknown[]>(fn: (...a: A) => void, ms: number) => {
  let t: ReturnType<typeof setTimeout>;
  return (...a: A) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
};

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

export const validators = {
  email: (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
  phone: (v: string) => /^(\+91[\s-]?)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, '').replace(/^\+91/, '+91')),
  pincode: (v: string) => /^[1-9]\d{5}$/.test(v.trim()),
};

export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: 'Pending', confirmed: 'Confirmed', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled', refunded: 'Refunded',
};

/** Friendly message from an unknown thrown value (Supabase errors are plain objects). */
export const errMsg = (e: unknown, fallback = 'Something went wrong. Please try again.') => {
  if (!e) return fallback;
  if (typeof e === 'string') return e;
  if (typeof e === 'object' && 'message' in e && typeof (e as { message: unknown }).message === 'string') return (e as { message: string }).message;
  return fallback;
};
