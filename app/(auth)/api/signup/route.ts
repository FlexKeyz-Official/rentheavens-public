// app/(auth)/api/signup/route.ts
import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import prisma from "@/lib/prisma";
import { signToken, createSerializedAuthCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password required" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "Email already in use" }, { status: 409 });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashed,
      },
      select: {
        id: true,
        email: true,
        createdAt: true,
      },
    });

    const token = signToken({ userId: user.id });
    const cookie = createSerializedAuthCookie(token);

    const res = NextResponse.json({ user });
    res.headers.set("Set-Cookie", cookie);
    return res;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("SIGNUP ERROR", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
