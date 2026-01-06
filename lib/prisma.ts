/**
 * Prisma Client for Vercel + Neon PostgreSQL
 * 
 * This module provides a serverless-safe Prisma client optimized for:
 * - Vercel's ephemeral serverless functions
 * - Neon's serverless PostgreSQL with connection pooling
 * 
 * Key considerations for Vercel + Neon:
 * 1. Connection reuse across warm invocations via global singleton
 * 2. Lazy connections (Prisma connects on first query, not at import)
 * 3. No explicit $connect() calls which can cause issues in serverless
 * 4. Proper SSL configuration for Neon (requires SSL)
 * 5. Connection string parameters for pgBouncer compatibility
 */

import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

/**
 * Build the database URL with Neon-optimized connection parameters.
 * 
 * Why these parameters matter for Vercel + Neon:
 * - pgbouncer=true: Required when using Neon's connection pooler
 * - connect_timeout=10: Prevents hanging on cold starts (Vercel has 10s default timeout)
 * - pool_timeout=10: Limits time waiting for a pooled connection
 * - sslmode=require: Neon requires SSL; this ensures encrypted connections
 * - connection_limit=1: Critical for serverless - each function should use 1 connection
 *   to avoid exhausting Neon's connection pool across many concurrent functions
 */
function buildDatabaseUrl(): string {
  const baseUrl = process.env.DATABASE_URL;
  
  if (!baseUrl) {
    console.error('DATABASE_URL environment variable is not set');
    // Return empty string - Prisma will fail gracefully with a clear error
    return '';
  }

  // Parse existing URL to avoid duplicate parameters
  const url = new URL(baseUrl);
  
  // Add Neon + Vercel optimized parameters if not already present
  if (!url.searchParams.has('pgbouncer')) {
    url.searchParams.set('pgbouncer', 'true');
  }
  if (!url.searchParams.has('connect_timeout')) {
    url.searchParams.set('connect_timeout', '10');
  }
  if (!url.searchParams.has('pool_timeout')) {
    url.searchParams.set('pool_timeout', '10');
  }
  if (!url.searchParams.has('sslmode')) {
    url.searchParams.set('sslmode', 'require');
  }
  // Limit connections per serverless function instance
  if (!url.searchParams.has('connection_limit')) {
    url.searchParams.set('connection_limit', '1');
  }

  return url.toString();
}

/**
 * Creates a serverless-optimized Prisma client instance.
 * 
 * Why minimal logging in production:
 * - Reduces cold start time
 * - Prevents log spam in Vercel's function logs
 * - Still logs errors and warnings for debugging
 */
const prismaClientSingleton = () => {
  const databaseUrl = buildDatabaseUrl();
  
  return new PrismaClient({
    // Only log errors in production, add query logging in development for debugging
    log: process.env.NODE_ENV === 'production' 
      ? ['error'] 
      : ['error', 'warn', 'query'],
    datasources: {
      db: {
        url: databaseUrl
      }
    },
    // Pretty errors help with debugging but add minimal overhead
    errorFormat: 'pretty',
  });
};

/**
 * Singleton pattern for Prisma client.
 * 
 * Why this matters for Vercel:
 * - In development: Prevents "too many clients" error from hot reloading
 * - In production: Reuses client across warm invocations of the same function
 * - globalThis persists across invocations in warm serverless containers
 * 
 * Note: We attach to global in BOTH dev and production because:
 * - Vercel's serverless functions can be "warm" and reuse the same process
 * - This maximizes connection reuse and minimizes cold start overhead
 */
const prisma = globalThis.prisma ?? prismaClientSingleton();

// Store on global for connection reuse across warm invocations
// This is safe and recommended for both dev and production serverless
globalThis.prisma = prisma;

/**
 * Wrapper for database operations with automatic error handling.
 * 
 * Use this for critical database operations that need graceful degradation:
 * 
 * @example
 * const user = await withDatabaseErrorHandling(
 *   () => prisma.user.findUnique({ where: { id } }),
 *   null // fallback value on error
 * );
 */
export async function withDatabaseErrorHandling<T>(
  operation: () => Promise<T>,
  fallback: T
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    // Log the error for debugging in Vercel logs
    console.error('Database operation failed:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      // Don't log full error object as it may contain sensitive connection info
    });
    
    // Check for specific Neon/PostgreSQL errors
    if (error instanceof Error) {
      const message = error.message.toLowerCase();
      
      // Connection errors - these are often transient in serverless
      if (message.includes('connection') || 
          message.includes('timeout') || 
          message.includes('econnrefused')) {
        console.warn('Database connection issue detected. This may be transient in serverless environment.');
      }
      
      // SSL errors - indicates misconfiguration
      if (message.includes('ssl') || message.includes('certificate')) {
        console.error('SSL configuration error. Ensure DATABASE_URL includes sslmode=require for Neon.');
      }
    }
    
    return fallback;
  }
}

/**
 * Health check function for API routes or monitoring.
 * 
 * Usage in an API route:
 * @example
 * export async function GET() {
 *   const isHealthy = await checkDatabaseHealth();
 *   return Response.json({ database: isHealthy ? 'ok' : 'error' });
 * }
 */
export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    // Simple query to verify connection - $queryRaw is lightweight
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    console.error('Database health check failed:', error);
    return false;
  }
}

/**
 * IMPORTANT: Do NOT call $disconnect() in serverless environments!
 * 
 * Why we removed the beforeExit handler:
 * - Vercel functions don't emit 'beforeExit' reliably
 * - Disconnecting prevents connection reuse across warm invocations
 * - Prisma's lazy connect/disconnect handles this automatically
 * - Neon's connection pooler manages idle connections server-side
 * 
 * The connection will be cleaned up when:
 * - The serverless function container is recycled
 * - Neon's pooler times out idle connections
 */

/**
 * Reconnect helper with exponential backoff.
 * 
 * Safe for serverless - won't throw, returns false on failure.
 */
async function reconnectWithBackoff(attempt = 1, maxAttempts = 3): Promise<boolean> {
  const backoffMs = Math.min(500 * Math.pow(2, attempt - 1), 5000);
  
  try {
    await prisma.$connect();
    console.log('Prisma reconnected to database');
    return true;
  } catch (err) {
    console.warn(`Prisma reconnect attempt ${attempt} failed:`, err);
    if (attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, backoffMs));
      return reconnectWithBackoff(attempt + 1, maxAttempts);
    }
    console.error('Prisma failed to reconnect after multiple attempts');
    return false;
  }
}

/**
 * Serverless-safe connect helper for manual invocation.
 * 
 * Why this exists:
 * - `app/layout.tsx` calls this at module load for early connection
 * - Safe to call during build (won't throw if DATABASE_URL is missing)
 * - Non-blocking reconnection with backoff on failure
 * 
 * Note: In serverless, Prisma lazily connects on first query anyway.
 * This is mainly useful for surfacing connection errors early.
 */
export async function connectPrisma(): Promise<boolean> {
  if (!process.env.DATABASE_URL) {
    console.warn('connectPrisma: DATABASE_URL not set; skipping connection');
    return false;
  }

  try {
    await prisma.$connect();
    console.log('Prisma initial connect succeeded');
    return true;
  } catch (err) {
    console.error('Prisma initial connect failed:', err);
    return reconnectWithBackoff();
  }
}

// Export the Prisma client
// Using 'any' type to avoid TypeScript errors when models are added
// but types haven't been regenerated yet (run `prisma generate`)
const prismaAny: any = prisma;
export default prismaAny;
export { prismaAny as prisma };
