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

    // Count pending reservations (status PENDING)
    const pendingReservations = await prisma.reservation.count({
      where: {
        status: "PENDING",
      },
    });

    // Count pending landlord applications (status PENDING)
    const pendingApprovals = await prisma.landlordApplication.count({
      where: {
        status: "PENDING",
      },
    });

    // Count pending withdrawal requests (status PENDING)
    const pendingWithdrawals = await prisma.withdrawalRequest.count({
      where: {
        status: "PENDING",
      },
    });

    // Count unread messages for admin (messages where admin is recipient and not read)
    let unreadMessages = 0;
    try {
      unreadMessages = await prisma.message.count({
        where: {
          recipientId: user.id,
          read: false,
        },
      });
    } catch (e) {
      // Message model may not have read field, fallback to 0
      unreadMessages = 0;
    }

    const total = pendingReservations + pendingApprovals + pendingWithdrawals + unreadMessages;

    return NextResponse.json({
      reservations: pendingReservations,
      approvals: pendingApprovals,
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
