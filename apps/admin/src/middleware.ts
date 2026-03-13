import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const host = request.headers.get('host');
  if (!host) return NextResponse.next();

  const parts = host.split('.');
  
  if (host.includes('localhost') || parts.length < 3) {
    return NextResponse.next();
  }

  const subdomain = parts[0];

  if (subdomain === 'admin') {
    // Super Admin path
    const response = NextResponse.next();
    response.headers.set('x-is-super-admin', 'true');
    return response;
  }

  // If it's a tenant subdomain accessing the admin app
  const response = NextResponse.next();
  response.headers.set('x-tenant-subdomain', subdomain);
  response.headers.set('x-is-tenant-admin', 'true');
  
  return response;
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
