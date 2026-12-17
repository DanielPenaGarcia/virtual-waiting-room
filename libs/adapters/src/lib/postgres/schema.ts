// PostgreSQL schema: room configuration and event history.
// Queue state (tickets, seq, admittedUpTo) lives in Redis, not here.
// See docs/02-architecture.md and docs/03-domain-model-and-api.md.
import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const roomStatus = pgEnum('room_status', [
  'draft',
  'active',
  'paused',
  'closed',
]);

export const rooms = pgTable(
  'rooms',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    status: roomStatus().notNull().default('draft'),
    admissionRate: integer().notNull(),
    tokenTtlSeconds: integer().notNull(),
    ticketTtlSeconds: integer().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('rooms_admission_rate_positive', sql`${table.admissionRate} > 0`),
    check('rooms_token_ttl_positive', sql`${table.tokenTtlSeconds} > 0`),
    check('rooms_ticket_ttl_positive', sql`${table.ticketTtlSeconds} > 0`),
  ],
);

// Append-only history written by the BullMQ `audit` queue.
export const roomEvents = pgTable(
  'room_events',
  {
    id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    roomId: uuid()
      .notNull()
      .references(() => rooms.id, { onDelete: 'cascade' }),
    ticketId: text(),
    type: text().notNull(),
    payload: jsonb().notNull().default({}),
    occurredAt: timestamp({ withTimezone: true }).notNull(),
  },
  (table) => [
    index('room_events_room_id_occurred_at_idx').on(
      table.roomId,
      table.occurredAt,
    ),
  ],
);
