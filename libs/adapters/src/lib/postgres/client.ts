import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.js';

export type Database = ReturnType<typeof createDatabase>['db'];

// Called from an app's composition root (main.ts).
// The caller owns the connection pool and must call close() on shutdown.
export function createDatabase(connectionString: string) {
  const pool = new Pool({ connectionString });
  // An idle client can lose its connection (database restart, network blip).
  // Without a listener, pg re-throws the error and the process exits. The pool
  // drops the broken client and opens a new one on the next query.
  pool.on('error', (error) => {
    console.error(`PostgreSQL pool error: ${error.message}`);
  });
  const db = drizzle({ client: pool, schema, casing: 'snake_case' });

  return {
    db,
    async ping(): Promise<boolean> {
      try {
        await db.execute(sql`select 1`);
        return true;
      } catch {
        return false;
      }
    },
    close: () => pool.end(),
  };
}
