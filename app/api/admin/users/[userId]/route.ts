import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/auth-server";

// GET - Fetch single user details
export async function GET(req: Request, { params }: { params: Promise<{ userId: string }> }) {
  try {
    const currentUser = await getCurrentUserFromCookie();
    if (!currentUser || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { userId } = await params;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        userLocation: true,
        isAmbassador: true,
        ambassadorSince: true,
        referralCode: true,
        _count: {
          select: {
            units: true,
            reservations: true,
            favorites: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user });
  } catch (err) {
    console.error("❌ GET /api/admin/users/[userId] error:", err);
    return NextResponse.json({ error: "Failed to fetch user" }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ userId: string }> }) {
  try {
    const { userId } = await params;
    const { role } = await req.json();

    if (!["USER", "LANDLORD", "ADMIN"].includes(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { role },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("❌ PATCH /api/admin/users/[userId] error:", err);
    return NextResponse.json({ error: "Failed to update role" }, { status: 500 });
  }
}

// DELETE - Remove a user
export async function DELETE(req: Request, { params }: { params: Promise<{ userId: string }> }) {
  try {
    const currentUser = await getCurrentUserFromCookie();
    if (!currentUser || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { userId } = await params;

    // Prevent self-deletion
    if (userId === currentUser.id) {
      return NextResponse.json({ error: "Cannot delete your own account" }, { status: 400 });
    }

    // Delete user (cascade will handle related records based on schema)
    await prisma.user.delete({
      where: { id: userId },
    });

    return NextResponse.json({ success: true, message: "User deleted successfully" });
  } catch (err) {
    console.error("❌ DELETE /api/admin/users/[userId] error:", err);
    return NextResponse.json({ error: "Failed to delete user" }, { status: 500 });
  }
}
