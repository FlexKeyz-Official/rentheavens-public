import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import prisma from '@/lib/prisma';

export async function POST() {
  try {
    const cookieStore = cookies();
    const cookieHeader = (await cookieStore).get("rh_token")?.value;

    // Remove session record if present
    try {
      if (cookieHeader && prisma) {
        await (prisma as any).session.deleteMany({ where: { token: cookieHeader } });
      }
    } catch (e) {
      console.warn('Could not delete session record on logout', e);
    }

    // Clear the authentication cookie
    (await cookieStore).set("rh_token", "", { path: "/", maxAge: 0 });

    return NextResponse.json({ message: "Logged out successfully" });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Logout failed" }, { status: 500 });
  }
}
