import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';
import { EXERCISES } from './seed/exercises.ts';

// Keep dates as plain strings: converting them to Date would shift them by the server's time zone.
pg.types.setTypeParser(pg.types.builtins.DATE, (v) => v);
pg.types.setTypeParser(pg.types.builtins.TIMESTAMP, (v) => v.replace(' ', 'T'));
pg.types.setTypeParser(pg.types.builtins.INT8, Number);

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
pool.on('error', (err) => console.error('idle database client error', err.message));

export async function query<T extends pg.QueryResultRow>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await pool.query<T>(sql, params)).rows;
}

export async function transaction<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function migrate(): Promise<void> {
  const dir = process.env.MIGRATIONS_DIR ?? new URL('../../db/migrations', import.meta.url).pathname;
  await transaction(async (c) => {
    await c.query('SELECT pg_advisory_xact_lock(727001)');
    await c.query('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY)');
    const done = new Set((await c.query<{ name: string }>('SELECT name FROM schema_migrations')).rows.map((r) => r.name));
    for (const name of (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
      if (done.has(name)) continue;
      await c.query(await readFile(`${dir}/${name}`, 'utf8'));
      await c.query('INSERT INTO schema_migrations VALUES ($1)', [name]);
    }
    for (const [i, e] of EXERCISES.entries()) {
      await c.query(
        `INSERT INTO exercises (id, name, category, subcategory, equipment, animation, unit, cardio_kind, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (id) DO UPDATE SET name=$2, category=$3, subcategory=$4, equipment=$5, animation=$6, unit=$7,
           cardio_kind=$8, sort_order=$9`,
        [e.id, e.name, e.category, e.subcategory, e.equipment, e.animation, e.unit, e.cardioKind, i],
      );
    }
  });
}
