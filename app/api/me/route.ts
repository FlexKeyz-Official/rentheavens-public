// app/api/me/route.ts
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import type { Session } from "next-auth";

// Inline authOptions so this route doesn't depend on an external path alias.
// If you later add a shared authOptions file, revert this to import from that module.
const authOptions: any = {
  providers: [],
  session: { strategy: "jwt" },
};

export async function GET() {
  try {
    const session = (await getServerSession(authOptions)) as Session | null;

    if (!session?.user) {
      return NextResponse.json(
        { user: null, message: "Not authenticated" },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { user: session.user },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error in /api/me:", error);
    return NextResponse.json(
      { user: null, message: "Server error" },
      { status: 500 }
    );
  }
}
