import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  // Accept cookie or Authorization header fallback
  const cookieToken = req.cookies.get("rh_token")?.value;
  const headerAuth = req.headers.get("authorization") || "";
  const bearerToken = headerAuth.startsWith("Bearer ") ? headerAuth.replace(/^Bearer\s+/i, "") : undefined;
  const token = cookieToken || bearerToken;
  const isAuthPage = req.nextUrl.pathname.startsWith("/auth/login") || 
                    req.nextUrl.pathname.startsWith("/auth/signup");
  
  // If user is on auth page but already logged in, redirect to dashboard
  if (isAuthPage && token) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // If user is trying to access protected routes without token, redirect to login
  if (!isAuthPage && !token) {
    return NextResponse.redirect(new URL("/auth/login", req.url));
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/auth/login",
    "/auth/signup"
  ],
};