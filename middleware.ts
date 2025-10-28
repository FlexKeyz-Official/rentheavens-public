// middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken } from "./lib/auth";

export function middleware(req: NextRequest) {
  const url = req.nextUrl.clone();
  // protect pages under /dashboard
  if (url.pathname.startsWith("/dashboard")) {
    const token = req.cookies.get("rh_token")?.value;
    if (!token) {
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }
    const verified = verifyToken(token);
    if (!verified) {
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next();
}

// specify matcher for middleware in next.config or export config
export const config = {
  matcher: ["/dashboard/:path*"],
};
