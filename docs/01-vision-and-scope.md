# 1. Vision and scope

> Source: the "1. Visión y alcance" document in the Linear project. If you change it here, update it there too.

## Problem

When many people arrive at the same time for something limited (tickets, appointments, inventory), the backend gets overloaded. The site goes down, payments fail, and the experience is unfair: whoever reloads fastest or uses bots wins.

## Solution

A reusable **virtual waiting room** service. An application creates a room for the flow it wants to protect. Its users join a queue, see their position in real time, and the service admits them at a controlled rate. When admitted, the user gets a **signed token** that the application checks before letting them continue.

The service doesn't know what the application sells. It only manages the queue.

## Use cases

- Ticket sales for concerts or games.
- Booking government appointments.
- Flash sales and product launches.
- School enrollment.

## MVP scope

**Included**

- Express REST API to manage rooms and tickets.
- Rate-based admission strategy (N users per minute).
- Signed JWT admission tokens and a JWKS endpoint to verify them.
- Real-time events over SSE.
- React dashboard showing rooms, the queue and tickets in real time.
- k6 load tests with published results.

**Not included (for now)**

- SDKs for the browser, Node or Django.
- Hosted waiting page with custom branding.
- Webhooks.
- Full multi-tenancy with per-organization API keys.
- Concurrency-based and scheduled admission strategies.

## Success criteria

- One room holds 10,000 users in the queue without degrading the API.
- Each user's position is computed in O(1).
- No user is admitted twice.
- The dashboard reflects queue changes in under 1 second.
- The whole project starts with a single `docker compose up`.

## Portfolio goal

Show, with public code, what is already on the CV: Ports & Adapters architecture, asynchronous processing, real time, observability and measurable results.
