import { beforeEach, describe, expect, it } from 'vitest';
import { makeRoom, makeTicket, resetFactories } from './factories.js';
import { DEFAULT_TEST_TIME } from './fake-clock.js';

describe('makeRoom', () => {
  beforeEach(() => resetFactories());

  it('builds an active room with sequential ids', () => {
    const first = makeRoom();
    const second = makeRoom();

    expect(first).toMatchObject({
      id: 'room-1',
      status: 'active',
      admittedUpTo: 0,
    });
    expect(second.id).toBe('room-2');
  });

  it('applies overrides', () => {
    const room = makeRoom({ status: 'paused', admissionRate: 5 });

    expect(room).toMatchObject({ status: 'paused', admissionRate: 5 });
  });
});

describe('makeTicket', () => {
  beforeEach(() => resetFactories());

  it('builds a waiting ticket whose seq follows creation order', () => {
    const first = makeTicket();
    const second = makeTicket();

    expect(first).toMatchObject({
      id: 'ticket-1',
      seq: 1,
      status: 'waiting',
      admittedAt: null,
    });
    expect(second.seq).toBe(2);
  });

  it('uses the default test time for joinedAt and lastSeenAt', () => {
    const ticket = makeTicket();

    expect(ticket.joinedAt).toEqual(DEFAULT_TEST_TIME);
    expect(ticket.lastSeenAt).toEqual(DEFAULT_TEST_TIME);
  });

  it('defaults lastSeenAt to an overridden joinedAt', () => {
    const joinedAt = new Date('2026-06-01T12:00:00.000Z');

    const ticket = makeTicket({ joinedAt });

    expect(ticket.lastSeenAt).toEqual(joinedAt);
  });

  it('applies overrides', () => {
    const ticket = makeTicket({ roomId: 'room-9', status: 'expired' });

    expect(ticket).toMatchObject({ roomId: 'room-9', status: 'expired' });
  });
});
