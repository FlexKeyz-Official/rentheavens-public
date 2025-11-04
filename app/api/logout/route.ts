import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST() {
  try {
    const cookieStore = cookies();
    // Clear the authentication cookie
    (await
          // Clear the authentication cookie
          cookieStore).set("rh_token", "", { path: "/", maxAge: 0 });

    return NextResponse.json({ message: "Logged out successfully" });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Logout failed" }, { status: 500 });
  }
}
