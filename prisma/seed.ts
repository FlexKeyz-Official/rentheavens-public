import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import crypto from "crypto";

const prisma = new PrismaClient();

async function main() {
  // Use provided environment variables for seed passwords, otherwise generate random placeholders.
  const adminPlain = process.env.SEED_ADMIN_PASS || crypto.randomBytes(12).toString("hex");
  const landlordPlain = process.env.SEED_LANDLORD_PASS || crypto.randomBytes(12).toString("hex");
  const userPlain = process.env.SEED_USER_PASS || crypto.randomBytes(12).toString("hex");

  const adminPass = await bcrypt.hash(adminPlain, 10);
  const landlordPass = await bcrypt.hash(landlordPlain, 10);
  const userPass = await bcrypt.hash(userPlain, 10);

  await prisma.user.createMany({
    data: [
      { email: "admin@rentheavens.com", password: adminPass, role: "ADMIN" },
      { email: "owner@rentheavens.com", password: landlordPass, role: "LANDLORD" },
      { email: "user@rentheavens.com", password: userPass, role: "USER" },
    ],
    skipDuplicates: true,
  });

  console.log("✅ Seeded users successfully (passwords must be set via env vars for predictable values)");
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
