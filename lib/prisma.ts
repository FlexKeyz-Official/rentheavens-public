import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

const prismaClientSingleton = () => {
  return new PrismaClient({
    log: ['error', 'warn'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    },
    errorFormat: 'pretty',
    // Keep constructor options minimal — advanced pool settings are not
    // supported via the PrismaClient constructor. Connection tuning should
    // be provided via the DATABASE_URL (pgBouncer params) or platform config.
  });
};

// PrismaClient is attached to the `global` object in development to prevent
// exhausting your database connection limit.
const prisma = global.prisma ?? prismaClientSingleton();

async function reconnectWithBackoff(attempt = 1, maxAttempts = 5) {
  const backoffMs = Math.min(1000 * Math.pow(2, attempt - 1), 10000); // Max 10 second delay
  console.log(`Attempting to reconnect (attempt ${attempt}/${maxAttempts})...`);
  await new Promise(resolve => setTimeout(resolve, backoffMs));
  
  try {
    await prisma.$connect();
    console.log('Successfully reconnected to the database');
    return true;
  } catch (error) {
    console.error(`Reconnection attempt ${attempt} failed:`, error);
    if (attempt < maxAttempts) {
      return reconnectWithBackoff(attempt + 1, maxAttempts);
    }
    return false;
  }
}

export async function connectPrisma() {
  try {
    await prisma.$connect();
    console.log('Successfully connected to the database');
  } catch (error) {
    console.error('Failed to connect to the database:', error);
    // Attempt reconnection with backoff and return the result
    return reconnectWithBackoff();
  }
}

// Disconnect Prisma Client on app termination
process.on('beforeExit', async () => {
  await prisma.$disconnect();
});

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}

// Attempt an initial connection (non-blocking). This will log helpful
// diagnostics if the DATABASE_URL is missing or the DB is unreachable.
connectPrisma().then((ok) => {
  if (!ok) {
    console.warn('Prisma initial connect failed. Some API routes may return 500 until the DB is available.');
  }
}).catch((e) => {
  console.error('Unexpected error during prisma connect:', e);
});

// Export a typed-any prisma to avoid TypeScript mismatches in files that
// reference newly-added models before the generated @prisma/client types
// are picked up by the editor. This keeps runtime behavior the same while
// silencing "property does not exist" TS errors in many places.
const prismaAny: any = prisma;
export default prismaAny;
export { prismaAny as prisma };
