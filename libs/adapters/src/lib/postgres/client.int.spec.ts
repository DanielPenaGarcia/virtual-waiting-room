import { sql } from 'drizzle-orm';
import { afterAll, describe, expect, inject, it, vi } from 'vitest';
import { createDatabase } from './client.js';
import { runMigrations } from './migrate.js';
import { rooms } from './schema.js';
import type {} from '../../testing/provided-context.js';

describe('createDatabase (PostgreSQL)', () => {
  const database = createDatabase(inject('databaseUrl'));

  afterAll(() => database.close());

  it('answers ping when the database is reachable', async () => {
    await expect(database.ping()).resolves.toBe(true);
  });

  it('runs queries against the migrated schema', async () => {
    const [room] = await database.db
      .insert(rooms)
      .values({
        name: 'Concert',
        admissionRate: 100,
        tokenTtlSeconds: 600,
        ticketTtlSeconds: 60,
      })
      .returning();

    expect(room).toMatchObject({
      name: 'Concert',
      status: 'draft',
      admissionRate: 100,
    });
  });

  it('enforces a positive admission rate', async () => {
    const insert = database.db.insert(rooms).values({
      name: 'Broken',
      admissionRate: 0,
      tokenTtlSeconds: 600,
      ticketTtlSeconds: 60,
    });

    await expect(insert).rejects.toThrow();
  });

  it('reports ping as false when the database is unreachable', async () => {
    const unreachable = createDatabase(
      'postgres://nobody:secret@127.0.0.1:1/none',
    );

    await expect(unreachable.ping()).resolves.toBe(false);
    await unreachable.close();
  });

  it('applies migrations idempotently', async () => {
    await expect(runMigrations(database.db)).resolves.toBeUndefined();
  });

  // Regression test (PER-3): when PostgreSQL dropped an idle connection, pg emitted an
  // unhandled 'error' event and the API process exited.
  it('survives PostgreSQL killing an idle connection', async () => {
    const errorLog = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const victim = createDatabase(inject('databaseUrl'));
    const result = await victim.db.execute<{ pid: number }>(
      sql`select pg_backend_pid() as pid`,
    );
    const pid = result.rows[0]?.pid;

    await database.db.execute(sql`select pg_terminate_backend(${pid})`);
    await vi.waitFor(() =>
      expect(errorLog).toHaveBeenCalledWith(
        expect.stringMatching(/^PostgreSQL pool error: /),
      ),
    );

    await expect(victim.ping()).resolves.toBe(true);
    await victim.close();
  });
});
