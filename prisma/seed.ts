import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const adminPass = await bcrypt.hash("admin123", 10);
  const landlordPass = await bcrypt.hash("landlord123", 10);

  await prisma.user.createMany({
    data: [
      { email: "admin@rentheavens.com", password: adminPass, role: "ADMIN" },
      { email: "owner@rentheavens.com", password: landlordPass, role: "LANDLORD" },
      { email: "user@rentheavens.com", password: await bcrypt.hash("user123", 10), role: "USER" },
    ],
    skipDuplicates: true,
  });

  console.log("✅ Seeded users successfully");
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
