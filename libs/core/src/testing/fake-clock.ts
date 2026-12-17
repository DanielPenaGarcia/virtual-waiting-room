import type { Clock } from '../lib/ports/clock.js';

export const DEFAULT_TEST_TIME = new Date('2026-01-01T00:00:00.000Z');

// A Clock that only moves when a test tells it to. Use it instead of sleep().
export class FakeClock implements Clock {
  private current: Date;

  constructor(start: Date = DEFAULT_TEST_TIME) {
    this.current = new Date(start);
  }

  now(): Date {
    return new Date(this.current);
  }

  advanceBy(milliseconds: number): void {
    if (milliseconds < 0) {
      throw new RangeError(
        'FakeClock cannot move backwards; use set() instead',
      );
    }
    this.current = new Date(this.current.getTime() + milliseconds);
  }

  advanceBySeconds(seconds: number): void {
    this.advanceBy(seconds * 1000);
  }

  set(date: Date): void {
    this.current = new Date(date);
  }
}
