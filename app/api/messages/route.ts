import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const chatId = url.searchParams.get("chatId") || undefined;
    if (!chatId) return NextResponse.json({ error: "Missing chatId" }, { status: 400 });

    const messages = await prisma.message.findMany({
      where: { chatId },
      orderBy: { createdAt: "asc" },
      include: { sender: { select: { id: true, email: true } } },
    });

    return NextResponse.json({ messages });
  } catch (err: any) {
    console.error("GET /api/messages error:", err);
    return NextResponse.json({ error: "Failed to fetch messages" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const header = req.headers.get("authorization") || "";
    const token = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/, "") : req.cookies.get("rh_token")?.value;
    const payload = token ? verifyToken(token) : null;
    if (!payload) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (payload as any).userId || (payload as any).id;

    const body = await req.json();
    const chatId = body.chatId as string | undefined;
    const content = (body.content || "").toString().trim();

    if (!chatId || !content) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

    const chat = await prisma.chat.findUnique({ where: { id: chatId } });
    if (!chat) return NextResponse.json({ error: "Chat not found" }, { status: 404 });

    const message = await prisma.message.create({
      data: { chatId, senderId: userId, content },
    });

    // Update chat's updatedAt
    await prisma.chat.update({ where: { id: chatId }, data: { updatedAt: new Date() } });

    // Create notification for recipient
    const recipientId = chat.landlordId === userId ? chat.clientId : chat.landlordId;
    await prisma.notification.create({
      data: { userId: recipientId, type: "MESSAGE", message: content.slice(0, 200) },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (err: any) {
    console.error("POST /api/messages error:", err);
    return NextResponse.json({ error: "Failed to post message" }, { status: 500 });
  }
}
