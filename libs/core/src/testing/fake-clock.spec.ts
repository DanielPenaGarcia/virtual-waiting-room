import { describe, expect, it } from 'vitest';
import { DEFAULT_TEST_TIME, FakeClock } from './fake-clock.js';

describe('FakeClock', () => {
  it('starts at the default test time', () => {
    const clock = new FakeClock();

    expect(clock.now()).toEqual(DEFAULT_TEST_TIME);
  });

  it('starts at the given time', () => {
    const start = new Date('2030-05-01T10:00:00.000Z');

    const clock = new FakeClock(start);

    expect(clock.now()).toEqual(start);
  });

  it('stays still until advanced', () => {
    const clock = new FakeClock();
    const first = clock.now();

    const second = clock.now();

    expect(second).toEqual(first);
  });

  it('advances by milliseconds and seconds', () => {
    const clock = new FakeClock();

    clock.advanceBy(500);
    clock.advanceBySeconds(2);

    expect(clock.now().getTime() - DEFAULT_TEST_TIME.getTime()).toBe(2500);
  });

  it('refuses to move backwards', () => {
    const clock = new FakeClock();

    expect(() => clock.advanceBy(-1)).toThrow(RangeError);
  });

  it('jumps to a given time with set()', () => {
    const clock = new FakeClock();
    const target = new Date('2027-01-01T00:00:00.000Z');

    clock.set(target);

    expect(clock.now()).toEqual(target);
  });

  it('returns copies, so callers cannot change its time', () => {
    const clock = new FakeClock();

    clock.now().setFullYear(1999);

    expect(clock.now()).toEqual(DEFAULT_TEST_TIME);
  });
});
