import { PrismaClient } from "@prisma/client";

// Add pgBouncer support and connection timeouts
const DATABASE_URL = process.env.DATABASE_URL || '';
const CONNECTION_URL = `${DATABASE_URL}${DATABASE_URL.includes('?') ? '&' : '?'}pgbouncer=true&connect_timeout=15&pool_timeout=15`;

export const prismaConfig = {
  datasources: {
    db: {
      url: CONNECTION_URL,
    },
  },
  log: ['error', 'warn', 'query'],
  errorFormat: 'pretty' as const,
};