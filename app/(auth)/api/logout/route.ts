// app/(auth)/api/login/route.ts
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

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const token = signToken({ userId: user.id });
    const cookie = createSerializedAuthCookie(token);

    const payloadUser = { id: user.id, email: user.email };

    const res = NextResponse.json({ user: payloadUser });
    res.headers.set("Set-Cookie", cookie);
    return res;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("LOGIN ERROR", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
