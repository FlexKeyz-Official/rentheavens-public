import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/auth-server";

export async function GET() {
  try {
    const user = await getCurrentUserFromCookie();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Count pending reservations (unpaid / awaiting action)
    let pendingReservations = 0;
    try {
      pendingReservations = await prisma.reservation.count({
        where: {
          paid: false,
        },
      });
    } catch (e) {
      // ignore if table doesn't exist
    }

    // Count pending landlord applications (status PENDING)
    let pendingApprovals = 0;
    try {
      pendingApprovals = await prisma.landlordApplication.count({
        where: {
          status: "PENDING",
        },
      });
    } catch (e) {
      // ignore if table doesn't exist
    }

    // Count pending listings waiting for admin approval
    let pendingListings = 0;
    try {
      pendingListings = await prisma.rentHeavenUnit.count({
        where: {
          status: "PENDING",
        },
      });
    } catch (e) {
      // ignore if table doesn't exist
    }

    // Count pending withdrawal requests (status PENDING)
    let pendingWithdrawals = 0;
    try {
      pendingWithdrawals = await prisma.withdrawalRequest.count({
        where: {
          status: "PENDING",
        },
      });
    } catch (e) {
      // ignore if table doesn't exist
    }

    // Count unread messages for admin (messages where admin is recipient and not read)
    let unreadMessages = 0;
    try {
      unreadMessages = await prisma.message.count({
        where: {
          chat: {
            OR: [{ landlordId: user.id }, { clientId: user.id }],
          },
          senderId: { not: user.id },
          read: false,
        },
      });
    } catch (e) {
      // Message model may not have read field or chat relation, fallback to 0
      unreadMessages = 0;
    }

    const total = pendingReservations + pendingApprovals + pendingListings + pendingWithdrawals + unreadMessages;

    return NextResponse.json({
      reservations: pendingReservations,
      approvals: pendingApprovals,
      listings: pendingListings,
      withdrawals: pendingWithdrawals,
      messages: unreadMessages,
      total,
    });
  } catch (error) {
    console.error("Error fetching admin notification counts:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
