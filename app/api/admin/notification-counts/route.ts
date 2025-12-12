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

    const total = pendingReservations + pendingApprovals + pendingWithdrawals;

    return NextResponse.json({
      reservations: pendingReservations,
      approvals: pendingApprovals,
      withdrawals: pendingWithdrawals,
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
