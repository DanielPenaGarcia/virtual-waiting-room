// Shapes from docs/03-domain-model-and-api.md. Behavior arrives with PER-5.
export type TicketStatus = 'waiting' | 'admitted' | 'completed' | 'expired';

export interface Ticket {
  id: string;
  roomId: string;
  /** Sequence number within the room, starting at 1. */
  seq: number;
  status: TicketStatus;
  joinedAt: Date;
  admittedAt: Date | null;
  lastSeenAt: Date;
}
