import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Only block obscure alternate admin URLs.
 * Real admin lives at /admin/* and must NOT 404 — portal SSO and direct admin login depend on it.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow the real admin app and its login
  if (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/api/admin")
  ) {
    return NextResponse.next();
  }

  // Hide legacy / typo admin entry points
  if (
    pathname.startsWith("/administrator") ||
    pathname.startsWith("/dashboard/admin") ||
    pathname === "/login/admin" ||
    pathname === "/auth/admin"
  ) {
    return new NextResponse(null, { status: 404 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/api/admin/:path*",
    "/administrator/:path*",
    "/dashboard/admin/:path*",
    "/login/admin",
    "/auth/admin",
  ],
};
