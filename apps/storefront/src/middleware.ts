import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const url = request.nextUrl;
  const host = request.headers.get('host');

  if (!host) return NextResponse.next();

  // localhost:3003 (dev storefront)
  // mytenant.platform.test (prod/test storefront)

  const parts = host.split('.');
  
  // If it's localhost or the main domain without a subdomain
  if (host.includes('localhost') || parts.length < 3) {
    // In dev, we might assume a default tenant if no subdomain is present, 
    // or we can use a cookie/header.
    return NextResponse.next();
  }

  const subdomain = parts[0];

  if (subdomain === 'admin') {
    return NextResponse.next();
  }

  // Handle /admin for Tenant Admin
  if (url.pathname.startsWith('/admin')) {
    // In production, this might rewrite to the admin app
    // For now, we'll just tag it
    const response = NextResponse.next();
    response.headers.set('x-tenant-subdomain', subdomain);
    response.headers.set('x-admin-path', 'true');
    return response;
  }

  const response = NextResponse.next();
  response.headers.set('x-tenant-subdomain', subdomain);
  
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
