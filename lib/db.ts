import { Pool } from "pg";

const connectionString =
  process.env.DATABASE_URL ?? "postgres://ubuntu:ubuntu@localhost:5432/sehatsaathi";

const globalForPg = globalThis as unknown as { sehatsaathiPool?: Pool };

export const pool =
  globalForPg.sehatsaathiPool ??
  new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPg.sehatsaathiPool = pool;
}

export async function query<T extends Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const result = await pool.query<T>(text, params);
  return result.rows;
}
