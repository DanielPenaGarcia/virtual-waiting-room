# 3. Domain model and API

> Source: the "3. Modelo de dominio y API" document in the Linear project. If you change it here, update it there too.

## Entities

### Room

| Field              | Description                                       |
| ------------------ | ------------------------------------------------- |
| `id`               | Identifier.                                       |
| `name`             | Display name.                                     |
| `status`           | `draft`, `active`, `paused` or `closed`.          |
| `admissionRate`    | Users admitted per minute.                        |
| `tokenTtlSeconds`  | How long an admission token stays valid.          |
| `ticketTtlSeconds` | Time without a heartbeat before a ticket expires. |

**Valid transitions**

```
draft ──► active ◄──► paused
              │          │
              └──► closed ◄┘
```

### Ticket

| Field        | Description                                      |
| ------------ | ------------------------------------------------ |
| `id`         | Identifier.                                      |
| `roomId`     | Room it belongs to.                              |
| `seq`        | Sequence number within the room.                 |
| `status`     | `waiting`, `admitted`, `completed` or `expired`. |
| `joinedAt`   | When it joined the queue.                        |
| `admittedAt` | When it was admitted.                            |
| `lastSeenAt` | Last heartbeat.                                  |

**Position:** `seq - room.admittedUpTo`.

## Endpoints

### Admin (dashboard)

| Method  | Path                    | Description                          |
| ------- | ----------------------- | ------------------------------------ |
| `POST`  | `/v1/rooms`             | Create a room.                       |
| `GET`   | `/v1/rooms`             | List rooms.                          |
| `GET`   | `/v1/rooms/:id`         | Room details and metrics.            |
| `PATCH` | `/v1/rooms/:id`         | Edit configuration.                  |
| `POST`  | `/v1/rooms/:id/open`    | Open the room.                       |
| `POST`  | `/v1/rooms/:id/pause`   | Pause admissions.                    |
| `POST`  | `/v1/rooms/:id/close`   | Close the room.                      |
| `GET`   | `/v1/rooms/:id/tickets` | List tickets, filtered by status.    |
| `GET`   | `/v1/rooms/:id/stream`  | SSE with metrics and ticket changes. |

### Public (users in the queue)

| Method | Path                        | Description                                          |
| ------ | --------------------------- | ---------------------------------------------------- |
| `POST` | `/v1/rooms/:id/join`        | Join the queue. Returns the ticket and its position. |
| `GET`  | `/v1/tickets/:id`           | Ticket status and position.                          |
| `GET`  | `/v1/tickets/:id/stream`    | SSE with the position in real time.                  |
| `POST` | `/v1/tickets/:id/heartbeat` | Keep the ticket alive.                               |
| `POST` | `/v1/tickets/:id/complete`  | The application reports the user is done.            |
| `GET`  | `/.well-known/jwks.json`    | Public keys to verify tokens.                        |

## SSE events

**Room stream:** `room.metrics` (every second), `ticket.joined`, `ticket.admitted`, `ticket.completed`, `ticket.expired`, `room.status_changed`.

**Ticket stream:** `position.updated`, `ticket.admitted` (includes the token), `ticket.expired`.

## Admission token

JWT signed with EdDSA.

```json
{
  "iss": "waiting-room",
  "sub": "<ticketId>",
  "room": "<roomId>",
  "iat": 1765000000,
  "exp": 1765000600,
  "jti": "<unique, single-use id>"
}
```

## Room metrics

- Users in the queue.
- Admissions per minute.
- Estimated wait time: `position / admissionRate`.
- Completed and expired tickets.
