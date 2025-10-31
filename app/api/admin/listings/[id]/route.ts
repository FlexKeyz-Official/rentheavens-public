import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

function verifyAdmin(req: NextRequest) {
  const token = req.cookies.get("auth_token")?.value;
  if (!token) throw new Error("Unauthorized");

  const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { role?: string };
  if (decoded.role !== "ADMIN") throw new Error("Forbidden");

  return decoded;
}

// ✅ Approve or update a listing
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    verifyAdmin(req);

    const { id } = await context.params;
    const body = await req.json();
    const { status } = body as { status: "PENDING" | "APPROVED" | "REJECTED" };

    if (!status) {
      return NextResponse.json({ error: "Missing status value" }, { status: 400 });
    }

    // Use an any-typed payload so TypeScript won't complain if the Prisma model
    // doesn't expose a `status` property in the generated types.
    const updateData: any = { status };

    const updated = await prisma.rentHeavenUnit.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(updated);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

// ✅ Delete listing
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    verifyAdmin(req);
    const { id } = await context.params;

    await prisma.rentHeavenUnit.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
