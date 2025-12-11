import { connectMongo } from "@/lib/mongo";
import Log from "@/models/Log";

export async function POST(req) {
  await connectMongo();

  const body = await req.json();

  await Log.create({
    action: body.action,
    userId: body.userId,
  });

  return Response.json({ success: true });
}
