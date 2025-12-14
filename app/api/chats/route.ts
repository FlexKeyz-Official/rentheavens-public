import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const header = req.headers.get("authorization") || "";
    const token = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/, "") : req.cookies.get("rh_token")?.value;
    const payload = token ? verifyToken(token) : null;
    if (!payload) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (payload as any).userId || (payload as any).id;

    const chats = await prisma.chat.findMany({
      where: { OR: [{ landlordId: userId }, { clientId: userId }] },
      orderBy: { updatedAt: "desc" },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
        listing: true,
        landlord: { select: { id: true, email: true } },
        client: { select: { id: true, email: true } },
      },
    });

    // Count unread messages across all chats for this user
    const unreadCount = await prisma.message.count({
      where: {
        chat: {
          OR: [{ landlordId: userId }, { clientId: userId }],
        },
        senderId: { not: userId }, // Messages NOT sent by this user
        read: false,
      },
    });

    return NextResponse.json({ chats, unreadCount });
  } catch (err: any) {
    console.error("GET /api/chats error:", err);
    return NextResponse.json({ error: "Failed to fetch chats" }, { status: 500 });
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
    const listingId = body.listingId as string | undefined;
    if (!listingId) return NextResponse.json({ error: "Missing listingId" }, { status: 400 });

    const unit = await prisma.rentHeavenUnit.findUnique({ where: { id: listingId } });
    if (!unit) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

    const landlordId = unit.userId;
    const clientId = userId;

    if (landlordId === clientId) {
      return NextResponse.json({ error: "Cannot create a chat with yourself" }, { status: 400 });
    }

    // Try to find existing chat
    const existing = await prisma.chat.findFirst({
      where: { listingId, landlordId, clientId },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
    if (existing) {
      return NextResponse.json({ chat: existing });
    }

    const chat = await prisma.chat.create({
      data: { listingId, landlordId, clientId },
      include: { messages: true },
    });

    // Notify landlord about new chat
    await prisma.notification.create({
      data: { userId: landlordId, type: "MESSAGE", message: `New chat started for listing: ${unit.title}` },
    });

    return NextResponse.json({ chat }, { status: 201 });
  } catch (err: any) {
    console.error("POST /api/chats error:", err);
    return NextResponse.json({ error: "Failed to create or retrieve chat" }, { status: 500 });
  }
}
