# Multi-Store Order Management System

A full-stack multi-store order management system built with Node.js, Express, TypeScript, MongoDB, Socket.IO, Next.js, and TanStack React Query.

> **Current status:** REST APIs, Socket.IO room events, archive endpoint (transactional), analytics endpoints, React Query frontend integration, and backend API tests are implemented.

## Business rules

- **Duplicate item handling:** An order must contain at most one line item for each `item_id`. If the same product is selected multiple times, quantities must be merged before order creation. The frontend merges immediately in the create-order form. The backend also normalizes duplicate item IDs so requests that bypass the UI cannot persist split lines (e.g. Classic Burger × 1 and Classic Burger × 3 become Classic Burger × 4).
- **Pricing:** The client may send `total_amount` as a display hint, but the backend **never trusts it**. Totals are always `unit_price × qty` from the catalog at create time. Each line stores a **price snapshot** (`name`, `unit_price`, `line_total`) so later catalog changes do not rewrite history.

---

## Prerequisites

- Node.js 20+
- npm 10+
- Docker and Docker Compose (for MongoDB)

---

## Project Structure

```
TMBills/
├── backend/          # Express + TypeScript API server
├── frontend/         # Next.js App Router frontend
├── docker-compose.yml
└── README.md
```

---

## Environment Variables

### Backend (`backend/.env`)

Copy from `backend/.env.example`:

```env
NODE_ENV=development
PORT=4000
MONGODB_URI=mongodb://localhost:27018/tmbills?replicaSet=rs0&directConnection=true
FRONTEND_URL=http://localhost:3000
```

### Frontend (`frontend/.env.local`)

Copy from `frontend/.env.example`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
```

---

## Getting Started

### 1. Start MongoDB (with replica set for transaction support)

```bash
docker compose up -d mongo
```

MongoDB starts as a single-node replica set (`rs0`). The replica set is required for MongoDB multi-document transactions used in the data archival feature (Phase 4).

The container listens on **27017 inside Docker** and is published to the host as **`localhost:27018`**. That avoids the Windows MongoDB service which already occupies `127.0.0.1:27017`. Compass and the backend must both use port **27018**.

Inside the replica set, the member host stays `localhost:27017` (the port MongoDB uses in the container). Host clients add `directConnection=true` so the driver does not rediscover `localhost:27017` and accidentally hit Windows MongoDB.

**MongoDB Compass URI (same data as the UI):**

```
mongodb://localhost:27018/tmbills?directConnection=true
```

### 2. Start Backend

```bash
cd backend
cp .env.example .env      # then edit if needed
npm install
npm run dev
```

### Seed demo data (recommended for UI/analytics)

```bash
cd backend
npm run seed
```

Creates ~22 orders across `store1`, `store2`, and `store3` using catalog products (`P001`–`P008`) with mixed statuses and recent dates for analytics charts.

### 3. Start Frontend

```bash
cd frontend
cp .env.example .env.local   # then edit if needed
npm install
npm run dev
```

---

## Health Check

```
GET http://localhost:4000/health
```

Response:

```json
{
  "success": true,
  "message": "Server is healthy",
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

---

## API Surface

### REST

| Method | Endpoint |
|--------|----------|
| `POST` | `/orders` |
| `GET` | `/orders?store_id=&page=&limit=` |
| `PATCH` | `/orders/:id/status` |
| `POST` | `/archive-old-orders` |
| `GET` | `/analytics/orders-per-day` |
| `GET` | `/analytics/revenue-per-store` |
| `GET` | `/analytics/top-items` |

### Socket.IO

Client events:

- `store:join` with `{ storeId }`
- `store:leave` with `{ storeId }`

Server events:

- `order:created`
- `order:status_updated`

---

## Orders API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/orders` | Create order (status always starts as `PLACED`) |
| `GET` | `/orders?store_id=&page=&limit=` | Paginated orders for a store |
| `PATCH` | `/orders/:id/status` | Update status (`PLACED → PREPARING → COMPLETED`) |

### POST `/orders`

`total_amount` is optional and **ignored for persistence**. The server snapshots catalog prices and stores the computed total.

Request body:

```json
{
  "store_id": "store1",
  "items": [{ "item_id": "P001", "qty": 2 }]
}
```

Success response:

```json
{
  "success": true,
  "data": {
    "id": "order_id",
    "store_id": "store1",
    "items": [
      {
        "item_id": "P001",
        "name": "Classic Burger",
        "unit_price": 249,
        "qty": 2,
        "line_total": 498
      }
    ],
    "total_amount": 498,
    "status": "PLACED",
    "created_at": "2026-08-18T00:00:00.000Z",
    "updated_at": "2026-08-18T00:00:00.000Z"
  }
}
```

Side effects:

- Persists order in MongoDB `orders` collection
- Emits `order:created` to room `store:<store_id>` after successful DB write

### GET `/orders?store_id=&page=&limit=`

Success response:

```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}
```

### PATCH `/orders/:id/status`

Request body:

```json
{
  "status": "PREPARING"
}
```

Success response:

```json
{
  "success": true,
  "data": {
    "id": "order_id",
    "store_id": "store1",
    "status": "PREPARING"
  }
}
```

Error response (invalid transition):

```json
{
  "success": false,
  "message": "Invalid order status transition",
  "errorCode": "INVALID_STATUS_TRANSITION"
}
```

Side effects:

- Updates order status in MongoDB (atomic transition check)
- Emits `order:status_updated` to room `store:<store_id>` after successful DB update

### Idempotency (`POST /orders`)

Send an optional `Idempotency-Key` header:

- Same key + same body → returns existing order (`200`)
- Same key + different body → `409` (`IDEMPOTENCY_KEY_CONFLICT`)
- Uses a sparse unique MongoDB index on `idempotency_key`

### Concurrency (PATCH /orders/:id/status)

Status updates use an atomic `findOneAndUpdate` filtered by the **expected current status**, so only one concurrent request can win a valid transition (e.g. two `PLACED → PREPARING` requests: one succeeds, one gets `INVALID_STATUS_TRANSITION`).

Example create:

```bash
curl -X POST http://localhost:4000/orders \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: my-key-123" \
  -d '{"store_id":"store1","items":[{"item_id":"itemA","qty":2}],"total_amount":50}'
```

---

## Socket.IO behavior

Connection model:

- Client connects to server
- Client emits `store:join` with the selected store ID
- Server joins client to room `store:<storeId>`
- Order events are emitted to the room only (no cross-store broadcast)

REST + Socket ordering:

1. REST request hits controller/service
2. MongoDB write succeeds
3. Socket event emitted
4. Frontend React Query cache invalidates/updates

This keeps REST as source of truth and avoids emitting events for failed writes.

---

## Archive endpoint

### POST `/archive-old-orders`

Moves orders older than 30 days from `orders` to `orders_archive`.

You can still call this manually any time. The backend also runs the **same job automatically every day at 09:00 Asia/Kolkata** via `node-cron` (`backend/src/jobs/archive.job.ts`) when the server is running.

Success response:

```json
{
  "success": true,
  "data": {
    "archivedCount": 100,
    "deletedCount": 100
  }
}
```

Transaction semantics:

- Reads a batch of old orders
- Upserts archive records keyed by `original_order_id` (prevents duplicates)
- Deletes originals only inside the same transaction
- If transaction fails, neither archive insert nor source delete is committed

Implementation note:

- Uses MongoDB session transactions, so `replicaSet=rs0` is required locally.

---

## Analytics endpoints

### GET `/analytics/orders-per-day`

Returns order counts grouped by day (`created_at`).

### GET `/analytics/revenue-per-store`

**Definition:** realized revenue = sum of `total_amount` for orders with status **`COMPLETED` only**. PLACED and PREPARING are excluded.

### GET `/analytics/top-items`

**Definition:** top 5 items by quantity sold across **all live (non-archived) orders**, all statuses.

- Unwind `items`
- Group by `item_id`
- Sum `qty`
- Sort descending
- Limit 5

Business-definition note:

- Current model stores `total_amount` at order level and item quantity (`qty`) per item.
- `top-items` currently ranks by total quantity sold, not item-level revenue.
- If item-level revenue is required, each item needs a price field (for `qty * price`).

---

## Manual verification commands

## Postman Checklist (copy/paste)

Use a Postman environment variable:

- `baseUrl = http://localhost:4000`

### A) Orders flow

1. **Create order**
   - `POST {{baseUrl}}/orders`
   - Headers:
     - `Content-Type: application/json`
     - `Idempotency-Key: demo-key-1` (optional)
   - Body:

```json
{
  "store_id": "store123",
  "items": [
    { "item_id": "itemA", "qty": 2 },
    { "item_id": "itemB", "qty": 1 }
  ],
  "total_amount": 120
}
```

2. **List orders (paginated)**
   - `GET {{baseUrl}}/orders?store_id=store123&page=1&limit=20`

3. **Update status: PLACED -> PREPARING**
   - `PATCH {{baseUrl}}/orders/{{orderId}}/status`
   - Body:

```json
{ "status": "PREPARING" }
```

4. **Update status: PREPARING -> COMPLETED**
   - `PATCH {{baseUrl}}/orders/{{orderId}}/status`
   - Body:

```json
{ "status": "COMPLETED" }
```

5. **Invalid transition check**
   - `PATCH {{baseUrl}}/orders/{{orderId}}/status`
   - Body:

```json
{ "status": "PREPARING" }
```

Expected: `400` + `INVALID_STATUS_TRANSITION`.

### B) Idempotency checks

1. Send create request with key `demo-key-2`.
2. Send the exact same request with same key.
   - Expected: second response returns same order (replay).
3. Send same key with modified body.
   - Expected: `409` + `IDEMPOTENCY_KEY_CONFLICT`.

### C) Archive checks

1. Insert old order (via Mongo shell, see section below).
2. `POST {{baseUrl}}/archive-old-orders`
3. Verify:
   - removed from `orders`
   - inserted/upserted in `orders_archive`
4. Run archive endpoint again.
   - Expected: no duplicate archive record for same `original_order_id`.

### D) Analytics checks

1. `GET {{baseUrl}}/analytics/orders-per-day`
2. `GET {{baseUrl}}/analytics/revenue-per-store`
3. `GET {{baseUrl}}/analytics/top-items`

Validate responses against a small known dataset.

### E) Error-path quick checks

1. **Invalid ObjectId**
   - `PATCH {{baseUrl}}/orders/not-an-objectid/status`
   - Body:

```json
{ "status": "PREPARING" }
```

Expected: `400` + `INVALID_OBJECT_ID`.

2. **Validation error**
   - `POST {{baseUrl}}/orders`
   - Body:

```json
{
  "store_id": "store123",
  "items": [],
  "total_amount": -5
}
```

Expected: `400` + `VALIDATION_ERROR`.

---

### 1) Socket.IO room tests

Use browser console or a small script in two clients.

Client A:

```js
const s = io("http://localhost:4000");
s.emit("store:join", { storeId: "123" });
s.on("order:created", console.log);
s.on("order:status_updated", console.log);
```

Client B:

```js
const s = io("http://localhost:4000");
s.emit("store:join", { storeId: "123" });
s.on("order:created", console.log);
s.on("order:status_updated", console.log);
```

Then:

1. Client A creates order for `store_id=123` → Client B receives `order:created`
2. Client A updates status → Client B receives `order:status_updated`
3. Client B emits `store:leave` for `123`
4. Client A creates/updates again → Client B receives nothing

### 2) Archive tests

Create an old order directly in MongoDB (for manual test):

```javascript
db.orders.insertOne({
  store_id: "store-archive",
  items: [{ item_id: "old-item", qty: 1 }],
  total_amount: 10,
  status: "COMPLETED",
  created_at: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000),
  updated_at: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000)
});
```

Run archive:

```bash
curl -X POST http://localhost:4000/archive-old-orders
```

Verify:

- Old record removed from `orders`
- Corresponding record exists in `orders_archive`

Run archive endpoint again:

- Ensure no duplicate archive record (`original_order_id` unique)

Transaction failure check (recommended):

- Temporarily force an error inside archive transaction (e.g., throw before delete)
- Verify no partial commit occurs (source order still exists if archive write not committed)

### 3) Analytics tests

Seed small known dataset and validate:

- `/analytics/orders-per-day` equals manual day counts
- `/analytics/revenue-per-store` equals manual sum of `total_amount` per store
- `/analytics/top-items` equals manual sum of `qty` per `item_id` and top 5 ordering

---

## 5-Minute Interview Demo Script

Use this flow to show backend correctness, product UX, and real-time behavior in one sitting.

### Before you start (2 minutes setup)

```powershell
docker compose up -d mongo
cd backend
npm run seed
npm run dev
```

```powershell
cd frontend
npm run dev
```

Open two browser windows side by side:

- Window A: `http://localhost:3000/orders` (filter: **Downtown Store** / `store1`)
- Window B: same URL and same store filter

Point out architecture briefly:

> REST is the source of truth. Socket.IO is for notifications only. Events are emitted after MongoDB writes succeed.

---

### Minute 1 — Orders dashboard

In Window A on `/orders`:

1. Show summary cards (Total / PLACED / PREPARING / COMPLETED).
2. Show seeded table data with store names, amounts (₹), and status badges.
3. Use filters:
   - Status = `PLACED`
   - Search by partial order ID
4. Click an order row → open `/orders/[id]`.

Say:

> Pagination, filtering, and indexes support store-scoped queries at scale (`store_id + created_at` compound index).

---

### Minute 2 — Order details + state machine

On `/orders/[id]`:

1. Show status timeline (`PLACED → PREPARING → COMPLETED`).
2. Show item breakdown with unit price × quantity.
3. Click **Update Status** (only valid next step is shown).

Say:

> Status transitions are enforced in the backend with atomic updates, so concurrent PATCH requests cannot corrupt state.

---

### Minute 3 — Create order UX + backend validation

Go to `/create-order`:

1. Select **Downtown Store**.
2. Add items from product dropdown (e.g. Classic Burger + French Fries). Selecting Classic Burger again merges quantity into the same row instead of adding a second line.
3. Adjust quantities with `+ / −`.
4. Show total auto-calculated (no manual total input).
5. Submit **Create Order**.

Say:

> Frontend shows a catalog total for UX. Backend **ignores** client `total_amount`, snapshots unit prices, and persists `Σ (unit_price × qty)`.

---

### Minute 4 — Real-time Socket.IO (highlight feature)

Watch Window B while creating/updating in Window A:

1. Window B should show toast:
   - `🔔 New order received`
   - `PLACED → PREPARING` (after status update)
2. Orders table in Window B updates without manual refresh.
3. In Window B, switch store filter to **Airport Store** (`store2`).
4. Create/update in Window A (`store1`) again.
5. Window B should **not** receive events (room isolation).

Say:

> Clients join `store:<storeId>` rooms. Events are store-scoped, not global broadcasts.

---

### Minute 5 — Analytics + optional API depth

Open `/analytics`:

1. Orders Today, Revenue, Top Item cards.
2. Orders-per-day bars (seeded across recent days).
3. Revenue by store + top items list.

Optional quick API mentions (if interviewer asks):

- `POST /archive-old-orders` — transactional move to `orders_archive` (no duplicates).
- Idempotency header on `POST /orders`.
- `GET /orders/stats`, `GET /catalog/products`.

Close with:

> The same request path is used everywhere: Route → Controller → Service → MongoDB → (on success) Socket emit → React Query cache update.

---

### If something fails during demo

| Issue | Quick fix |
|-------|-----------|
| Mongo connection error / `ReplicaSetNoPrimary` | `docker compose up -d mongo` then re-init member host: `docker exec tmbills-mongo mongosh --eval "const c=rs.conf(); c.members[0].host='localhost:27017'; rs.reconfig(c,{force:true})"` |
| Compass shows old/other orders, not UI data | You are on Windows MongoDB at `127.0.0.1:27017`. Disconnect, then New Connection: `mongodb://localhost:27018/tmbills?directConnection=true` |
| `ERR_CONNECTION_REFUSED` in browser | Backend is not running — start `npm run dev` in `backend` after Mongo is healthy |
| Port 4000 in use | Stop old Node process or change `PORT` in `backend/.env` |
| Empty orders/analytics | Run `npm run seed` in `backend` |
| No socket toast | Ensure both windows use the **same store** filter |

---

## Production thinking (Level 3)

Implemented in this assignment (Level 2):

- Backend-owned totals and **price snapshots**
- Central **status state machine** (`PLACED → PREPARING → COMPLETED`)
- Atomic `findOneAndUpdate` status changes (concurrent updates: one 200, one `INVALID_STATUS_TRANSITION`)
- Idempotency via unique sparse `idempotency_key` + duplicate-key replay (concurrent same key → one order)
- Zod at the HTTP boundary; catalog/store/status rules in the service
- Domain errors only (`errorCode`); Mongo duplicate keys are not leaked
- Structured JSON logs + `X-Request-ID`
- `/health/live` vs `/health/ready` (Mongo `readyState`)
- Graceful shutdown: HTTP → Socket.IO → Mongo
- Archive deletes only if `updated_at` still matches (skip concurrently mutated orders)
- Frontend: disable submit while pending **and** send `Idempotency-Key`

Documented, not fully built (interview talking points):

| Topic | Position |
|-------|----------|
| Offset pagination `skip()` | Fine for this dataset. At ~10M orders, prefer **cursor/keyset** on `(created_at, _id)`. |
| Indexes | `{ store_id, created_at: -1 }` matches list-by-store. Sparse unique `idempotency_key` for optional keys. |
| Socket.IO scale-out | One process is enough here. Multiple nodes need a **Redis adapter** (or other pub/sub) or room broadcasts stay local to one instance. |
| `store:join` auth | **Out of scope.** There is no JWT / store membership. Anyone can join any `store:<id>` room. |
| Socket duplicates | REST/DB is source of truth. Toasts are notifications; React Query may also refetch. Events are idempotent in the UI by order `id`. |
| Mongo down / up | Process stays up (`disconnected` log). `/health/ready` returns 503 until reconnect. |

---

## Automated Testing

```bash
cd backend
npm test
```

---

## Next planned improvements

- Expand API test coverage for archive + analytics + socket flows
- Add frontend integration tests
- Add production deployment docs and scalability notes
