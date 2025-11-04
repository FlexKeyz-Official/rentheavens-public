import { NextResponse, type NextRequest } from "next/server";

// Development-only debug route to help inspect whether requests carry the
// httpOnly `rh_token` cookie or an Authorization header. Disabled in
// production to avoid exposing sensitive request details.
export async function GET(req: NextRequest) {
  try {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Debug route disabled in production" }, { status: 403 });
    }

    const cookiePresent = !!req.cookies.get("rh_token")?.value;
    const authHeader = req.headers.get("authorization") || null;
    const headerPresent = !!authHeader;

    return NextResponse.json({
      cookiePresent,
      headerPresent,
      // Minimal header info (avoid echoing token values). Useful to see
      // origin/host when debugging cross-site cookie issues.
      host: req.headers.get("host") || null,
      origin: req.headers.get("origin") || null,
      referer: req.headers.get("referer") || null,
    });
  } catch (err) {
    console.error("DEBUG ROUTE ERROR:", err);
    return NextResponse.json({ error: "Debug failed" }, { status: 500 });
  }
}
