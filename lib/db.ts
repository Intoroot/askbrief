import 'server-only'
import { Pool, type QueryResultRow } from 'pg'

// A single pooled connection, reused across hot reloads in development so we don't
// exhaust Postgres connections. In production one pool lives for the process lifetime.
const globalForPool = globalThis as unknown as { __briefkitPool?: Pool }

function makePool() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env.local and set it.')
  }
  return new Pool({ connectionString, max: 10, statement_timeout: 30_000, connectionTimeoutMillis: 5_000 })
}

export const pool: Pool = globalForPool.__briefkitPool ?? makePool()
if (process.env.NODE_ENV !== 'production') globalForPool.__briefkitPool = pool

/** Run a parameterized query and return all rows. */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<T[]> {
  const res = await pool.query<T>(text, params as never[])
  return res.rows
}

/** Run a query and return the first row, or null. */
export async function queryOne<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<T | null> {
  const rows = await query<T>(text, params)
  return rows[0] ?? null
}

/** Run several statements inside one transaction. */
export async function tx<T>(fn: (c: import('pg').PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const out = await fn(client)
    await client.query('COMMIT')
    return out
  } catch (e) {
    await client.query('ROLLBACK')
    throw e
  } finally {
    client.release()
  }
}
