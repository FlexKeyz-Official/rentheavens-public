/**
 * Database Configuration for Vercel + Neon PostgreSQL
 * 
 * This file contains shared configuration for database connections.
 * The actual Prisma client initialization is in ./prisma.ts
 * 
 * Environment Variables Required:
 * - DATABASE_URL: Neon PostgreSQL connection string
 *   Format: postgresql://user:password@host/database?sslmode=require
 * 
 * For Neon with connection pooling, use the pooled connection string from Neon dashboard.
 */

import { PrismaClient } from "@prisma/client";

/**
 * Build optimized connection URL for Neon + Vercel
 * 
 * These parameters are critical for reliable serverless operation:
 * - pgbouncer=true: Use Neon's connection pooler (required for pooled connections)
 * - connect_timeout=10: Fast fail on connection issues (Vercel has 10s default)
 * - pool_timeout=10: Don't wait too long for pooled connection
 * - sslmode=require: Neon requires SSL encryption
 * - connection_limit=1: Minimize connections per serverless instance
 */
export function buildConnectionUrl(baseUrl: string): string {
  if (!baseUrl) {
    console.warn('DATABASE_URL is not set');
    return '';
  }

  try {
    const url = new URL(baseUrl);
    
    // Add serverless-optimized parameters
    const params: Record<string, string> = {
      pgbouncer: 'true',
      connect_timeout: '10',
      pool_timeout: '10',
      sslmode: 'require',
      connection_limit: '1',
    };

    // Only add if not already present
    for (const [key, value] of Object.entries(params)) {
      if (!url.searchParams.has(key)) {
        url.searchParams.set(key, value);
      }
    }

    return url.toString();
  } catch (error) {
    console.error('Invalid DATABASE_URL format:', error);
    return baseUrl;
  }
}

// Build the connection URL
const DATABASE_URL = process.env.DATABASE_URL || '';
const CONNECTION_URL = buildConnectionUrl(DATABASE_URL);

/**
 * Prisma configuration object
 * 
 * Note: This is provided for reference. The actual Prisma client
 * is initialized in ./prisma.ts with these settings applied.
 */
export const prismaConfig = {
  datasources: {
    db: {
      url: CONNECTION_URL,
    },
  },
  // Minimal logging in production for performance
  log: process.env.NODE_ENV === 'production' 
    ? ['error'] 
    : ['error', 'warn', 'query'],
  errorFormat: 'pretty' as const,
};

/**
 * Recommended DATABASE_URL format for Neon:
 * 
 * For direct connections (not recommended for serverless):
 * postgresql://user:password@ep-xxx.region.aws.neon.tech/dbname?sslmode=require
 * 
 * For pooled connections (recommended for Vercel):
 * postgresql://user:password@ep-xxx-pooler.region.aws.neon.tech/dbname?sslmode=require
 * 
 * The "-pooler" in the hostname indicates you're using Neon's built-in connection pooler.
 */