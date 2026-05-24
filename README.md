# Allo Inventory � Take-Home Exercise

Live URL: (https://allo-inventory-ten.vercel.app/)

## Local Setup

### Prerequisites
- Node.js 18+
- A hosted Postgres instance (Neon or Supabase)
- An Upstash Redis instance

### Steps

```bash
git clone <repo>
cd allo-inventory
npm install

# Copy env and fill in values
cp .env.example .env

# Run DB migrations
npx prisma migrate dev

# Seed the database
npx prisma db seed

# Start dev server
npm run dev
```

### Environment variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | Neon/Supabase PostgreSQL connection string |
| `REDIS_URL` | Upstash Redis REST URL |
| `REDIS_TOKEN` | Upstash Redis REST token |
| `RESERVATION_TTL_MINUTES` | How long a reservation lasts (default: 10) |
| `CRON_SECRET` | Bearer token to secure the expiry cron endpoint |

## How Concurrency Safety Works

The reservation endpoint (`POST /api/reservations`) uses a **distributed Redis lock** on the `stock:{productId}:{warehouseId}` key:

1. Before checking or modifying stock, the server acquires a lock using Redis `SET NX PX` (atomic).
2. Only one process can hold the lock at a time � any other request gets a 429 and should retry.
3. Once the lock is held, available stock is checked and the reservation + stock update are executed in a single **Prisma `$transaction`**, so they either both succeed or both fail.
4. The lock is always released in a `finally` block.

This means even if two requests arrive simultaneously for the last unit, only one will pass through the lock window, see stock available, and succeed. The other will either wait and then see zero stock, or be told to retry.

## Reservation Expiry

Expired reservations are cleaned up two ways:

**1. Vercel Cron (production):** `vercel.json` schedules `GET /api/cron/expire-reservations` every minute. It queries for all `PENDING` reservations where `expiresAt < now`, releases them, and decrements `reserved` in the same transaction.

**2. Lazy cleanup on read (defense in depth):** The `confirm` endpoint checks `expiresAt` and auto-releases the reservation before returning a 410 if it's expired. This means even if the cron misfires, no user can confirm an expired reservation.

## Idempotency (Bonus)

The `POST /api/reservations` and `POST /api/reservations/:id/confirm` endpoints accept an `Idempotency-Key` header. The first response for a given key is stored in Redis with a 24-hour TTL. Subsequent requests with the same key return the cached response without repeating the side effect.

## Trade-offs & What I'd Do Differently

- **Locking granularity:** The lock is per product+warehouse. This is correct but could be a bottleneck for very high-traffic SKUs. Postgres `SELECT FOR UPDATE SKIP LOCKED` would be an alternative that removes the Redis dependency for this.
- **No authentication:** Users and sessions are not modelled. In production, reservations would be tied to a user session/account.
- **Quantity fixed at 1:** The UI only reserves 1 unit at a time; the API supports more.
- **Cron precision:** Vercel Cron runs at most once per minute, so a reservation could live up to 59 seconds past its `expiresAt`. Acceptable for this use case.
- **No optimistic UI updates:** The product list polls every 15 seconds rather than using WebSockets/SSE. For a production app, real-time updates via Supabase Realtime or Pusher would be better.
