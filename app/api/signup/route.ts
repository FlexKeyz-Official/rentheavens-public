import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET!;

function signToken(payload: object) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "1h" });
}

export async function POST(req: Request) {
  try {
    const { email, password, fullName, phone, referralCode } = await req.json();

    if (!fullName || !email || !password || !phone) {
      return NextResponse.json(
        { error: "Full name, phone, email and password required" },
        { status: 400 }
      );
    }

    // Split full name into firstName and lastName (first token before first space -> firstName,
    // remainder after the first space -> lastName). If no space, lastName will be null.
    const rawName = String(fullName).trim();
    const [firstNameToken, ...rest] = rawName.split(/\s+/);
    const firstName = firstNameToken || null;
    const lastName = rest.length ? rest.join(" ") : null;

    const normalizedEmail = email.toLowerCase();

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail }
    });

    if (existing) {
      return NextResponse.json(
        { error: "Email already exists" },
        { status: 409 }
      );
    }

    // Check if there's a valid referral code
    let referredById: string | null = null;
    if (referralCode) {
      const referrer = await prisma.user.findUnique({
        where: { referralCode: referralCode.toUpperCase() }
      });
      if (referrer && referrer.isAmbassador) {
        referredById = referrer.id;
      }
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        firstName,
        lastName,
        phone,
        email: normalizedEmail,
        password: hashed,
        ...(referredById ? { referredById } : {})
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
      },
    });

    const token = signToken({ id: user.id, role: user.role });

    const res = NextResponse.json({ success: true, user, token });

    res.cookies.set({
      name: "rh_token",
      value: token,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60,
    });

    return res;
  } catch (err) {
    console.error("🚨 SIGNUP API ERROR:", err);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
