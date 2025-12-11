/**
 * Unified Database Layer
 * 
 * This module provides access to PostgreSQL via Prisma.
 * 
 * Usage:
 *   import db from "@/lib/db";
 *   const user = await db.prisma.user.findUnique({ where: { id } });
 */

import { Pool } from "pg";
import prisma from "./prisma";

// Legacy pg Pool (keep for backward compatibility if needed)
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

// Database abstraction
const db = {
  // Prisma client for PostgreSQL
  prisma,
  
  // Legacy pg pool
  pool,
};

export default db;

// Re-export prisma for convenience
export { prisma };
