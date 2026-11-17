// Types mirroring supabase/schema.sql

export type AdminRole = 'super_admin' | 'admin' | 'content_manager' | 'order_manager';

export const ORDER_STATUSES = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  seo_title: string | null;
  seo_description: string | null;
  seo_keywords: string | null;
};

export type Collection = Category & { cta_label: string; show_in_styles: boolean };

export type ProductMedia = {
  id: string;
  product_id: string;
  url: string;
  media_type: 'image' | 'video';
  sort_order: number;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  category_id: string | null;
  subcategory: string | null;
  collection_id: string | null;
  gender: 'women' | 'men' | 'unisex';
  description: string | null;
  price: number;
  original_price: number | null;
  discount_percent: number;
  stock: number;
  low_stock_threshold: number;
  material: string | null;
  weight: string | null;
  size: string | null;
  colour: string | null;
  finish: string | null;
  care: string | null;
  tags: string[];
  is_featured: boolean;
  is_bestseller: boolean;
  is_new_arrival: boolean;
  is_active: boolean;
  sold_count: number;
  rating_avg: number;
  rating_count: number;
  seo_title: string | null;
  seo_description: string | null;
  seo_keywords: string | null;
  og_image: string | null;
  created_at: string;
  updated_at: string;
  product_media?: ProductMedia[];
  categories?: { name: string; slug: string } | null;
  collections?: { name: string; slug: string } | null;
};

/** Light-weight product shape passed to client components (cards, cart, wishlist). */
export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  sku: string;
  price: number;
  original_price: number | null;
  discount_percent: number;
  stock: number;
  rating_avg: number;
  rating_count: number;
  is_new_arrival: boolean;
  is_bestseller: boolean;
  image: string;
  image2: string | null;
  category: string | null;
  description: string | null;
  material: string | null;
  colour: string | null;
  size: string | null;
  weight: string | null;
};

export type Review = {
  id: string;
  product_id: string | null;
  user_id: string | null;
  customer_name: string;
  avatar_url: string | null;
  rating: number;
  body: string;
  product_label: string | null;
  status: 'pending' | 'approved' | 'rejected';
  show_on_home: boolean;
  created_at: string;
};

export type Address = {
  id: string;
  user_id: string;
  label: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
};

export type Coupon = {
  id: string;
  code: string;
  description: string | null;
  discount_type: 'percent' | 'flat';
  discount_value: number;
  max_discount: number | null;
  min_order_value: number;
  starts_at: string | null;
  ends_at: string | null;
  usage_limit: number | null;
  used_count: number;
  category_ids: string[];
  product_ids: string[];
  is_active: boolean;
  created_at: string;
};

export type Order = {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_name: string;
  email: string;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  pincode: string;
  subtotal: number;
  discount: number;
  shipping_fee: number;
  total: number;
  coupon_code: string | null;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: string;
  payment_provider: string | null;
  payment_reference: string | null;
  tracking_number: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  order_events?: OrderEvent[];
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  name: string;
  sku: string | null;
  image_url: string | null;
  price: number;
  quantity: number;
};

export type OrderEvent = {
  id?: string;
  order_id?: string;
  status: string;
  note: string | null;
  created_at: string;
};

export type HomepageSection = {
  id: string;
  key: string;
  label: string;
  title: string | null;
  subtitle: string | null;
  is_enabled: boolean;
  sort_order: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  content: Record<string, any>;
};

export type MediaItem = {
  id: string;
  url: string;
  path: string;
  name: string;
  alt: string | null;
  folder: string;
  media_type: 'image' | 'video';
  size_bytes: number | null;
  width: number | null;
  height: number | null;
  created_at: string;
};

export type StoreSettings = {
  id: number;
  store_name: string;
  tagline: string | null;
  logo_url: string | null;
  favicon_url: string | null;
  phone: string | null;
  email: string | null;
  whatsapp: string | null;
  instagram: string | null;
  address: string | null;
  gst_number: string | null;
  currency: string;
  shipping_fee: number;
  free_shipping_above: number;
  announcement: string | null;
  about_html: string | null;
  return_policy: string | null;
  privacy_policy: string | null;
  terms: string | null;
  delivery_info: string | null;
};

export type PaymentSettings = {
  id: number;
  provider: string;
  public_key: string | null;
  mode: 'test' | 'live';
  webhook_url: string | null;
  is_enabled: boolean;
  cod_enabled: boolean;
  extra: Record<string, unknown>;
};

export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  status: 'active' | 'blocked';
  created_at: string;
};

export type SearchResults = {
  products: { id: string; name: string; slug: string; sku: string; price: number; original_price: number | null; discount_percent: number; image: string | null; category: string | null }[];
  categories: { id: string; name: string; slug: string; image_url: string | null }[];
  collections: { id: string; name: string; slug: string; image_url: string | null }[];
};

export type CartLine = {
  product_id: string;
  quantity: number;
  // snapshot for fast rendering; prices are always re-validated on the server at checkout
  slug: string;
  name: string;
  price: number;
  original_price: number | null;
  image: string;
  stock: number;
};

export type CouponResult = { valid: boolean; code?: string; discount?: number; description?: string | null; message: string };
