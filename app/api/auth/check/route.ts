import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";

const JWT_SECRET = process.env.JWT_SECRET!;

export async function GET() {
  try {
  // Support Authorization header fallback
  const headerStore = await headers();
  const headerAuth = headerStore.get("authorization") || "";
  const bearerToken = headerAuth.startsWith("Bearer ") ? headerAuth.replace(/^Bearer\s+/i, "") : undefined;

  const cookieStore = await cookies();
  const cookieToken = cookieStore.get("rh_token")?.value;

  const token = bearerToken || cookieToken;
  if (!token) return NextResponse.json({ authenticated: false });

  const decoded = jwt.verify(token, JWT_SECRET) as { id: string; role: Role };
    return NextResponse.json({ 
      authenticated: true,
      role: decoded.role 
    });
  } catch {
    return NextResponse.json({ 
      authenticated: false,
      role: null
    });
  }
}
