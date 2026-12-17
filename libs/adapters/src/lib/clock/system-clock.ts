import type { Clock } from '@waiting-room/core';

// The real Clock. Lives here, not in core, because reading the system time is I/O.
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
