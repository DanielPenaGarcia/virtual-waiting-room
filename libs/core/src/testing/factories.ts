import type { Room } from '../lib/domain/room.js';
import type { Ticket } from '../lib/domain/ticket.js';
import { DEFAULT_TEST_TIME } from './fake-clock.js';

// Test data builders: valid defaults, override only what the test is about.
//   makeRoom({ status: 'paused' })
//   makeTicket({ roomId: room.id, seq: 3 })
// Ids are sequential (room-1, room-2, ...) so failures are easy to read.
// Call resetFactories() in beforeEach when a test depends on exact ids.

let roomCounter = 0;
let ticketCounter = 0;

export function resetFactories(): void {
  roomCounter = 0;
  ticketCounter = 0;
}

export function makeRoom(overrides: Partial<Room> = {}): Room {
  roomCounter += 1;
  return {
    id: `room-${roomCounter}`,
    name: `Test room ${roomCounter}`,
    status: 'active',
    admissionRate: 60,
    tokenTtlSeconds: 600,
    ticketTtlSeconds: 60,
    admittedUpTo: 0,
    ...overrides,
  };
}

export function makeTicket(overrides: Partial<Ticket> = {}): Ticket {
  ticketCounter += 1;
  const joinedAt = overrides.joinedAt ?? DEFAULT_TEST_TIME;
  return {
    id: `ticket-${ticketCounter}`,
    roomId: 'room-1',
    seq: ticketCounter,
    status: 'waiting',
    joinedAt,
    admittedAt: null,
    lastSeenAt: joinedAt,
    ...overrides,
  };
}
