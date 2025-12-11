import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET: Fetch all locations
export async function GET() {
  try {
    const locations = await prisma.location.findMany();
    return NextResponse.json({ locations });
  } catch (err) {
    console.error("Failed to fetch locations:", err);
    return NextResponse.json({ error: "Failed to fetch locations" }, { status: 500 });
  }
}

// POST: Add a new location
export async function POST(req: Request) {
  try {
    const { country, city, town } = await req.json();
    if (!country || !city || !town) {
      return NextResponse.json({ error: "All fields required" }, { status: 400 });
    }
    
    const location = await prisma.location.create({ 
      data: { country, city, town } 
    });
    
    return NextResponse.json({ location });
  } catch (err) {
    console.error("Failed to create location:", err);
    return NextResponse.json({ error: "Failed to create location" }, { status: 500 });
  }
}