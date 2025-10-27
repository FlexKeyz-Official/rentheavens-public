import { pool } from "@/lib/db";

export async function GET() {
  try {
    const { rows } = await pool.query("SELECT * FROM listings LIMIT 10");
    return Response.json(rows);
  } catch (error) {
    console.error("Database error:", error);
    return Response.json({ message: "Something went wrong" }, { status: 500 });
  }
}
