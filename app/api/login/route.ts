// app/api/login/route.ts
import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import prisma from "@/lib/prisma";
import { signToken, createSerializedAuthCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password required" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const token = signToken({ userId: user.id });
    const cookie = createSerializedAuthCookie(token);

    const res = NextResponse.json({ success: true });
    res.headers.set("Set-Cookie", cookie); // ✅ cookie applied here
    return res;

  } catch (err) {
    console.error("LOGIN ERROR", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
