# Velozity Global Solutions — Real-Time Client Project Dashboard

A full-stack web application for a small agency to manage client projects, track task progress, and monitor team activity in real time, with role-based access control and a live WebSocket activity feed.

---

## Quick Start (Docker — Recommended)

**Prerequisites:** Docker Desktop installed and running.

```bash
# 1. Clone the repository
git clone <repo-url>
cd velozity-dashboard

# 2. Start all services (PostgreSQL + Backend + Frontend)
docker-compose up --build

# 3. The database is automatically migrated and seeded on first boot.
#    Open: http://localhost:5173
```

---

## Manual Local Setup

### Prerequisites

- Node.js 20+
- PostgreSQL 15+
- npm 9+

### Backend

```bash
cd backend

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
# Edit .env – set DATABASE_URL, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate deploy

# Seed the database (creates all demo users, projects, tasks, activity logs)
npm run prisma:seed

# Start development server (port 4000)
npm run dev
```

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start Vite dev server (port 5173)
npm run dev
```

### Demo Login Credentials

All accounts share the password: **`password123`**

| Role | Email |
|---|---|
| Admin | `admin@velozity.com` |
| Project Manager (Priya) | `pm1@velozity.com` |
| Project Manager (Marcus) | `pm2@velozity.com` |
| Developer (Ravi) | `dev1@velozity.com` |
| Developer (Aisha) | `dev2@velozity.com` |
| Developer (James) | `dev3@velozity.com` |
| Developer (Sofia) | `dev4@velozity.com` |

---

## Database Schema

### Tables & Relationships

```
users
  ├── refresh_tokens   (1:N) — token rotation for secure logout
  ├── projects         (1:N) — projects created by this user (PM/Admin)
  ├── tasks            (1:N) — tasks assigned to this user (Developer)
  ├── activity_logs    (1:N) — status change audit trail
  ├── notifications    (1:N) — in-app notifications
  └── activity_feed_items (1:N)

clients
  └── projects   (1:N)

projects
  ├── tasks              (1:N, cascade delete)
  └── activity_feed_items (1:N, cascade delete)

tasks
  ├── activity_logs       (1:N, cascade delete)
  ├── notifications       (1:N, set null on delete)
  └── activity_feed_items (1:N, set null on delete)

activity_logs   — immutable audit log of status changes (stored, not derived)
activity_feed_items — denormalized feed rows for fast real-time queries
notifications   — per-user inbox, tracked as read/unread
```

### Indexing Strategy

Every index was chosen to support a specific query pattern rather than added speculatively:

| Table | Column(s) | Reason |
|---|---|---|
| `users` | `email` | Login lookup — every request hashes against this |
| `users` | `role` | Role-based WHERE filters in dashboard queries |
| `refresh_tokens` | `token` | Token validation on every refresh call |
| `refresh_tokens` | `user_id` | Revoke all tokens for a user on logout |
| `projects` | `created_by_id` | PM dashboard lists only their projects |
| `tasks` | `project_id` | Task list per project (most common query) |
| `tasks` | `assigned_to_id` | Developer dashboard and role guard |
| `tasks` | `status` | Filter-by-status query parameter |
| `tasks` | `priority` | Filter-by-priority query parameter |
| `tasks` | `due_date` | Scheduler overdue check; date-range filters |
| `tasks` | `is_overdue` | Scheduler update, admin overdue count |
| `activity_logs` | `task_id` | Per-task activity timeline |
| `activity_logs` | `changed_at` | Ordered display, missed-event since-date query |
| `activity_feed_items` | `project_id` | PM-scoped feed queries |
| `activity_feed_items` | `created_at` | Feed ordering and `since` timestamp lookups |
| `notifications` | `user_id` | Per-user notification inbox |
| `notifications` | `is_read` | Unread count queries |

---

## Architectural Decisions

### WebSocket Library: Socket.io vs Native WebSocket

**Chosen: Socket.io**

Socket.io was selected over native WebSocket for three specific reasons relevant to this feature set:

1. **Rooms** — Socket.io's built-in room concept maps perfectly to project-scoped feeds (`project:{id}`) and per-user notification channels (`user:{id}`). Achieving the same with native WebSocket requires hand-rolling a subscription registry.
2. **Automatic reconnection** — Socket.io handles network interruption and re-connection transparently on the client. On reconnect, we call `fetchMissed()` to pull events from the DB since `lastFetchedAt`, satisfying the "must see last 20 events they missed" requirement without polling.
3. **Auth middleware** — Socket.io supports `io.use()` middleware, which lets us verify JWT access tokens before any socket event is processed — enforcing the same security guarantees as HTTP routes.

The trade-off is a slightly heavier payload (~60 KB client bundle) vs. native WebSocket, which is acceptable for an internal agency tool.

### Background Job Queue: node-cron vs Bull

**Chosen: node-cron**

The overdue task scheduler runs one simple SQL `UPDATE` every minute. Bull would add value for:
- Distributed/multi-instance deployments (it uses Redis for coordination)
- Retry logic with backoff for unreliable jobs
- Job priority queues and concurrency limits

For a single-server internal agency tool, node-cron is sufficient and requires zero additional infrastructure. If this service were to scale horizontally (multiple backend pods), the `updateMany` query is safe to run in parallel on PostgreSQL due to row-level locking, but switching to Bull + Redis would be the recommended migration path.

### Token Storage: Refresh Token in HttpOnly Cookie

The refresh token is stored exclusively in an **HttpOnly, SameSite=Strict** cookie, making it inaccessible to JavaScript. The access token (15-minute TTL) is stored in-memory only (React context), never in `localStorage` or `sessionStorage`. This approach:

- Eliminates XSS-based token theft (HttpOnly)
- Prevents CSRF on the refresh endpoint (SameSite=Strict)
- Enables transparent silent refresh via Axios interceptors without user interaction

On every browser session start, the frontend calls `POST /api/auth/refresh` — if the cookie is valid, a new access token is issued without the user needing to log in again.

Token rotation is implemented: each refresh invalidates the previous token in the DB and issues a new one, preventing refresh token reuse.

### Role Enforcement: API-level, Not Frontend-Only

Every protected endpoint uses two middleware layers:
1. `authenticate` — validates the JWT access token and attaches the decoded payload to `req.user`
2. `requireRole(...roles)` — checks `req.user.role` against an allowlist

Frontend route guards exist only as UX improvements. A Developer cannot reach PM or Admin data even by calling the API directly with a crafted or stolen token, because the role is encoded in the JWT payload which is signed server-side and verified on every request.

Example: `GET /api/tasks` returns only tasks `WHERE assigned_to_id = req.user.sub` for Developers — the query itself is scoped, so no amount of URL manipulation bypasses it.

### ORM: Prisma

Prisma provides type-safe query building, prevents raw SQL scattered across controllers, and auto-generates the DB client from the schema file. All queries go through Prisma's query builder; no raw SQL is mixed into business logic.

---

## Explanation (150–250 words)

**The hardest problem:** Implementing the role-filtered real-time feed that also handles missed events. A naïve approach would broadcast all activity globally and filter on the client, but this leaks data (Developers would receive PM-level events over the wire). The solution was to broadcast to **Socket.io rooms** — one per project (`project:{id}`) and a global `admin` room — and require the server to validate room membership before a socket can join. When a user reconnects, the frontend sends a `since` timestamp to `GET /api/dashboard/activity`, which queries `activity_feed_items` filtered by both timestamp and the user's role scope, fetching exactly the events they missed from the database.

**How I handled the role-filtered feed:** On the server, `emitToProject()` targets only sockets in that project's room. Joining a room requires passing an access check (Admin: unrestricted; PM: only their own projects; Developer: only projects with at least one of their assigned tasks). The `GET /api/dashboard/activity` endpoint applies the same WHERE clause used by the room-access check, ensuring consistency between REST and WebSocket visibility.

**One thing I'd do differently:** I would extract the activity feed query logic into a dedicated `ActivityFeedService` class shared by both the REST route and the Socket.io event emitter, rather than duplicating the role-scoping WHERE clause in the controller and the socket middleware. This would make the access rules a single source of truth and easier to extend.

---

## Known Limitations

- **No production TLS** — the Docker setup uses plain HTTP; a reverse proxy (nginx + Let's Encrypt) would be needed before internet-facing deployment.
- **Socket.io scales to one server** — adding horizontal scaling would require the `socket.io-redis` adapter for cross-instance room broadcasting.
- **No file upload support** — task attachments are out of scope.
- **Refresh token family invalidation** — token reuse detection (invalidating a whole token family on suspected theft) is not implemented; only single-token rotation is done.

---

## API Reference

| Method | Path | Auth | Roles |
|---|---|---|---|
| POST | `/api/auth/login` | No | — |
| POST | `/api/auth/refresh` | Cookie | — |
| POST | `/api/auth/logout` | No | — |
| GET | `/api/auth/me` | Bearer | All |
| GET | `/api/projects` | Bearer | All (scoped) |
| POST | `/api/projects` | Bearer | Admin, PM |
| GET | `/api/projects/:id` | Bearer | All (scoped) |
| PATCH | `/api/projects/:id` | Bearer | Admin, PM |
| DELETE | `/api/projects/:id` | Bearer | Admin, PM |
| POST | `/api/projects/:id/tasks` | Bearer | Admin, PM |
| GET | `/api/tasks` | Bearer | All (scoped) |
| GET | `/api/tasks/:id` | Bearer | All (scoped) |
| PATCH | `/api/tasks/:id` | Bearer | All (scoped) |
| DELETE | `/api/tasks/:id` | Bearer | Admin, PM |
| GET | `/api/tasks/:id/activity` | Bearer | All (scoped) |
| GET | `/api/notifications` | Bearer | All |
| PATCH | `/api/notifications/:id/read` | Bearer | All |
| PATCH | `/api/notifications/read-all` | Bearer | All |
| GET | `/api/dashboard/admin` | Bearer | Admin |
| GET | `/api/dashboard/pm` | Bearer | Admin, PM |
| GET | `/api/dashboard/developer` | Bearer | Admin, Developer |
| GET | `/api/dashboard/activity` | Bearer | All (scoped) |
| GET | `/api/dashboard/clients` | Bearer | Admin, PM |
| GET | `/api/dashboard/users` | Bearer | Admin, PM |

### Task Filters (query parameters — shareable as URLs)

`GET /api/tasks?status=IN_PROGRESS&priority=HIGH&dueDateFrom=2026-03-01&dueDateTo=2026-03-31`

All filter parameters are optional and combinable.

---

## WebSocket Events

### Client → Server

| Event | Payload | Description |
|---|---|---|
| `project:join` | `projectId: string` | Subscribe to a project room |
| `project:leave` | `projectId: string` | Unsubscribe from a project room |

### Server → Client

| Event | Payload | Description |
|---|---|---|
| `task:created` | `Task` | New task added to a project |
| `task:updated` | `Task` | Task updated (status, priority, etc.) |
| `task:deleted` | `{ id: string }` | Task removed |
| `activity:new` | `ActivityFeedItem` | New activity feed entry |
| `notification:new` | `{ notification, unreadCount }` | New in-app notification |
| `notification:count` | `{ unreadCount }` | Updated unread count |

Authentication: pass JWT access token in `socket.handshake.auth.token`.
