// Edge middleware (not Next 16 `proxy.ts`): Node-runtime proxy is experimental on OpenNext Cloudflare.
import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { routing } from '@/i18n/routing';

const intl = createMiddleware(routing);

function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/api/admin/');
}

// Fast path only: no session cookie → sign-in page (pages) or 401 (API). The security boundary is
// requireAdmin() (session lookup in D1) in the admin layout, every Server Action and /api/admin handler.
const SESSION_COOKIE = 'nm_admin';

function adminGate(req: NextRequest): NextResponse {
  if (req.cookies.has(SESSION_COOKIE)) {
    const res = NextResponse.next();
    res.headers.set('x-robots-tag', 'noindex, nofollow');
    return res;
  }
  if (req.nextUrl.pathname.startsWith('/api/admin/')) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: { 'cache-control': 'no-store' } });
  }
  const login = new URL('/admin-giris', req.url);
  login.searchParams.set('next', req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(login);
}

export default function middleware(req: NextRequest) {
  return isAdminPath(req.nextUrl.pathname) ? adminGate(req) : intl(req);
}

export const config = {
  // Public pages: skip API, admin, Next internals, and files with an extension. Admin: fast gate above.
  matcher: ['/((?!api|admin|_next|_vercel|media|.*\\..*).*)', '/admin/:path*', '/api/admin/:path*'],
};
