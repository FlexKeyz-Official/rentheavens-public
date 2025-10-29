// app/api/auth/check/route.ts
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("rh_token")?.value;

    if (!token) {
      return NextResponse.json({ isAuthenticated: false });
    }

    const payload = verifyToken(token);
    
    if (!payload) {
      return NextResponse.json({ isAuthenticated: false });
    }

    return NextResponse.json({ 
      isAuthenticated: true,
      userId: (payload as any).userId 
    });
  } catch (error) {
    console.error("Auth check error:", error);
    return NextResponse.json({ isAuthenticated: false });
  }
}