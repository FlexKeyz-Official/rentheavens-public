/**
 * Unified Database Layer for Vercel + Neon PostgreSQL
 * 
 * This module provides database access optimized for serverless environments.
 * 
 * IMPORTANT: For new code, always use Prisma (db.prisma or import prisma directly).
 * The legacy `pg` pool is kept only for backward compatibility with existing code.
 * 
 * Usage:
 *   import db from "@/lib/db";
 *   const user = await db.prisma.user.findUnique({ where: { id } });
 * 
 * Or with error handling:
 *   import { withDatabaseErrorHandling } from "@/lib/prisma";
 *   const user = await withDatabaseErrorHandling(
 *     () => prisma.user.findUnique({ where: { id } }),
 *     null
 *   );
 */

import { Pool, PoolConfig } from "pg";
import prisma, { withDatabaseErrorHandling, checkDatabaseHealth } from "./prisma";

/**
 * Legacy pg Pool configuration for Vercel + Neon
 * 
 * Why these settings matter:
 * - max: 1 - Critical for serverless! Each function instance should use minimal connections
 *   to avoid exhausting Neon's connection pool across concurrent function invocations
 * - idleTimeoutMillis: 0 - Don't close idle connections; let Neon's pooler manage this
 * - connectionTimeoutMillis: 10000 - Fail fast on cold starts (Vercel default timeout is 10s)
 * - ssl.rejectUnauthorized: true - Neon uses valid SSL certs; we should verify them
 * 
 * Note: Prefer Prisma over raw pg Pool for better type safety and connection management.
 */
const poolConfig: PoolConfig = {
  connectionString: process.env.DATABASE_URL,
  // Serverless-optimized pool settings
  max: 1, // Single connection per function instance
  idleTimeoutMillis: 0, // Let Neon manage idle connections
  connectionTimeoutMillis: 10000, // 10 second timeout for connection
  // SSL is required for Neon - use proper verification
  ssl: {
    rejectUnauthorized: true, // Verify Neon's SSL certificate (they use valid certs)
  }
};

// Only create pool if DATABASE_URL is set (prevents errors during build)
let pool: Pool | null = null;

/**
 * Get the legacy pg Pool instance (lazy initialization).
 * 
 * Why lazy initialization:
 * - Prevents errors during Next.js build when DATABASE_URL might not be set
 * - Ensures pool is only created when actually needed
 * - Better for serverless cold starts
 */
export function getPool(): Pool {
  if (!pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL environment variable is not set');
    }
    pool = new Pool(poolConfig);
    
    // Handle pool errors gracefully
    pool.on('error', (err) => {
      console.error('Unexpected pg Pool error:', err.message);
      // Don't crash the process - let the next query attempt reconnection
    });
  }
  return pool;
}

/**
 * Execute a query with the legacy pg Pool with error handling.
 * 
 * @example
 * const result = await queryWithPool('SELECT * FROM users WHERE id = $1', [userId]);
 */
export async function queryWithPool<T = unknown>(
  text: string, 
  params?: unknown[]
): Promise<T[]> {
  const client = await getPool().connect();
  try {
    const result = await client.query(text, params);
    return result.rows as T[];
  } catch (error) {
    console.error('pg Pool query error:', error);
    throw error;
  } finally {
    // Always release the client back to the pool
    client.release();
  }
}

// Database abstraction - prefer using prisma directly for new code
const db = {
  // Prisma client for PostgreSQL (recommended)
  prisma,
  
  // Legacy pg pool getter (use sparingly)
  getPool,
  
  // Query helper for legacy code
  queryWithPool,
  
  // Utility functions
  withDatabaseErrorHandling,
  checkDatabaseHealth,
};

export default db;

// Re-export prisma and utilities for convenience
export { prisma, withDatabaseErrorHandling, checkDatabaseHealth };
