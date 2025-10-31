"use server";

import bcrypt from "bcrypt";
import prisma from "@/lib/prisma";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";

const JWT_SECRET = process.env.JWT_SECRET!;

function signToken(payload: object) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "1h" });
}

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

  (await cookies()).set({
    name: "auth_token",
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/", // ✅ fixes the red line
  });

  return { success: true, role: user.role };
}

export async function registerUser(
  email: string,
  password: string,
  role: Role = Role.USER
) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new Error("Email already exists");

  const hashed = await bcrypt.hash(password, 10);

  const newUser = await prisma.user.create({
    data: { email, password: hashed, role },
  });

  const token = signToken({
    userId: newUser.id,
    role: newUser.role,
  });

  (await cookies()).set({
    name: "auth_token",
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/", // ✅ fixes the red line
  });

  return { success: true, user: newUser };
}
