// The domain never calls Date.now() or new Date(): it asks a Clock.
// Production uses SystemClock (libs/adapters); tests use FakeClock (@waiting-room/core/testing).
export interface Clock {
  now(): Date;
}
