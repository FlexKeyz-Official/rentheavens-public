import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { sendMail } from "@/lib/mail";

const JWT_SECRET = process.env.JWT_SECRET || "please-set-a-secret";
const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    if (!email) return NextResponse.json({ error: "Email required" }, { status: 400 });

    const normalizedEmail = String(email).toLowerCase();

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail }, select: { id: true, email: true } });

    // Always return success to avoid revealing which emails exist.
    if (!user) {
      return NextResponse.json({ message: "If an account exists, a reset link was sent." });
    }

    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: "1h" });
    const resetUrl = `${BASE_URL}/auth/reset?token=${encodeURIComponent(token)}`;

    // Attempt to send email via central helper. If it fails, log for development.
    try {
      await sendMail({
        to: user.email,
        subject: "Reset your RentHeavens password",
        text: `You requested a password reset. Click the link to reset your password: ${resetUrl}`,
        html: `<p>You requested a password reset. Click the link below to reset your password. This link expires in one hour.</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
      });
    } catch (e) {
      console.warn("Failed to send reset email, printing reset URL for development:", resetUrl, e);
    }

    return NextResponse.json({ message: "If an account exists, a reset link was sent." });
  } catch (err) {
    console.error("FORGOT ERROR:", err);
    return NextResponse.json({ error: "Failed to send reset" }, { status: 500 });
  }
}
