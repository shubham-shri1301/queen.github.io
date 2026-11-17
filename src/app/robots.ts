import type { MetadataRoute } from 'next';
import { absUrl } from '@/lib/utils';

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/account', '/checkout', '/api', '/order-confirmation'] }], sitemap: absUrl('/sitemap.xml'), host: absUrl('/') };
}
