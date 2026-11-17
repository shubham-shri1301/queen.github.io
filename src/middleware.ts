import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';
import { updateSession } from '@/lib/supabase/middleware';

// Only /account/* and /admin/* need a session check. Public storefront pages stay cacheable.
export async function middleware(request: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.next();
  const { response, user } = await updateSession(request);
  const path = request.nextUrl.pathname;

  if (!user) {
    if (path.startsWith('/admin') && path !== '/admin/login') {
      const url = request.nextUrl.clone();
      url.pathname = '/admin/login';
      url.search = '';
      return NextResponse.redirect(url);
    }
    if (path.startsWith('/account')) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.search = `?next=${encodeURIComponent(path)}`;
      return NextResponse.redirect(url);
    }
  }
  // The admin *role* is checked server-side in the admin layout (and again by RLS on every query).
  response.headers.set('X-Robots-Tag', path.startsWith('/admin') || path.startsWith('/account') ? 'noindex, nofollow' : 'all');
  return response;
}

export const config = { matcher: ['/account/:path*', '/admin/:path*'] };
