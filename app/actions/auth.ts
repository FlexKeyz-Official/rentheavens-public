"use server";

import bcrypt from "bcrypt";
import prisma from "@/lib/prisma";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
// Define Role enum locally if not exported by @prisma/client
export enum Role {
  USER = "USER",
  ADMIN = "ADMIN",
  LANDLORD = "LANDLORD"
}

const JWT_SECRET = process.env.JWT_SECRET!;

// 🔐 Sign a new JWT
function signToken(payload: object) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "1h" });
}

// 🧠 Login user (Neon → Prisma)
export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, password: true, role: true },
  });

  if (!user) throw new Error("Invalid credentials");

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) throw new Error("Invalid credentials");

  const token = signToken({
    userId: user.id,
    role: user.role,
  });

  // ✅ No await here — cookies() is synchronous
  (await
        // ✅ No await here — cookies() is synchronous
        cookies()).set("auth_token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return { success: true, role: user.role };
}

// 🧩 Register new user in Neon DB
export async function registerUser(
  email: string,
  password: string,
  role: Role = Role.USER // ✅ Strongly typed enum
) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new Error("Email already exists");

  const hashed = await bcrypt.hash(password, 10);

  const newUser = await prisma.user.create({
    data: { email, password: hashed, role }, // ✅ Include role
  });

  const token = signToken({
    userId: newUser.id,
    role: newUser.role,
  });

  (await cookies()).set("auth_token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return { success: true, user: newUser };
}
