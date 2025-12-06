// ✅ app/api/login/route.ts
import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET!;

function signToken(payload: object) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "2h" });
}

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    // Normalize email to lowercase so login is case-insensitive
    const normalizedEmail = String(email || "").toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, email: true, password: true, role: true },
    });

    if (!user)
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid)
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });

    const token = signToken({ id: user.id, role: user.role });

    // ✅ Set the correct cookie name
    const res = NextResponse.json({ success: true, role: user.role, token });
    res.cookies.set({
      name: "rh_token",
      value: token,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 2 * 60 * 60, // 2 hours
    });
    // Create a session record so we can list/revoke sessions
    try {
      await prisma.session.create({
        data: {
          userId: user.id,
          token,
          userAgent: (req.headers?.get && req.headers.get("user-agent")) || null,
          ip: (req.headers?.get && (req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip"))) || null,
        },
      });
    } catch (e) {
      // non-fatal: if sessions table missing, continue
      console.warn("Could not create session record:", e);
    }

    // Return both cookie (httpOnly) and token in response body so clients
    // that cannot rely on cookies (e.g., scripts or client-side Authorization header)
    // can still authenticate subsequent requests.
    return res;
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
