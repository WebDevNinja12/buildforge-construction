import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/administrator') ||
    pathname.startsWith('/dashboard/admin') ||
    pathname === '/login/admin' ||
    pathname === '/auth/admin'
  ) {
    return new NextResponse(null, { status: 404 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/administrator/:path*',
    '/dashboard/admin/:path*',
    '/login/admin',
    '/auth/admin',
  ],
};
