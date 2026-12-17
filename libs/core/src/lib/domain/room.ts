// Shapes from docs/03-domain-model-and-api.md. Behavior (state transitions,
// validation) arrives with PER-5.
export type RoomStatus = 'draft' | 'active' | 'paused' | 'closed';

export interface Room {
  id: string;
  name: string;
  status: RoomStatus;
  /** Users admitted per minute. */
  admissionRate: number;
  tokenTtlSeconds: number;
  ticketTtlSeconds: number;
  /** Highest `seq` admitted so far. A ticket's position is `seq - admittedUpTo`. */
  admittedUpTo: number;
}
