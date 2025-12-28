import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const hostname = req.headers.get("host") || "";
  
  // Redirect www to non-www (canonical URL: https://rentheavens.com)
  // This is a fallback - Vercel handles this at edge via vercel.json
  if (hostname.startsWith("www.")) {
    const url = req.nextUrl.clone();
    url.host = hostname.replace(/^www\./, "");
    return NextResponse.redirect(url, 301);
  }

  const pathname = req.nextUrl.pathname;
  
  // Only apply auth logic to dashboard and auth pages
  const isDashboardRoute = pathname.startsWith("/dashboard");
  const isAuthPage = pathname.startsWith("/auth/login") || pathname.startsWith("/auth/signup");
  
  if (!isDashboardRoute && !isAuthPage) {
    return NextResponse.next();
  }

  // Accept cookie or Authorization header fallback
  const cookieToken = req.cookies.get("rh_token")?.value;
  const headerAuth = req.headers.get("authorization") || "";
  const bearerToken = headerAuth.startsWith("Bearer ") ? headerAuth.replace(/^Bearer\s+/i, "") : undefined;
  const token = cookieToken || bearerToken;
  
  // If user is on auth page but already logged in, redirect to dashboard
  if (isAuthPage && token) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // If user is trying to access protected routes without token, redirect to login
  if (isDashboardRoute && !token) {
    return NextResponse.redirect(new URL("/auth/login", req.url));
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - Static assets (images, etc.)
     * - API routes (handled separately)
     */
    "/((?!_next/static|_next/image|favicon.ico|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};