# Encore: Event Ticket Booking System

A full-stack event discovery and ticket-booking app built for the Incubyte TDD Kata.
Visitors browse and search events, signed-in users book and cancel tickets, and admins manage events and seats.

- **Backend:** FastAPI + SQLAlchemy 2, JWT auth, SQLite for local development or PostgreSQL.
- **Frontend:** React + TypeScript + Vite + Tailwind CSS, fully responsive from 320px.
- **Status:** see [Test results](#test-results). Nothing in this README is claimed as passing until you have run it and pasted the output there.

---

## Features

**Visitors:** landing page with featured, trending and upcoming events; explore page with backend search (name, venue, category, date range, price range), sorting and pagination; event details page.

**Users:** register and log in (JWT); book 1 or more tickets with live validation and total price; *My Bookings* with Upcoming / Past / Cancelled tabs; cancel before the event starts (with a confirmation dialog); profile page.

**Admins:** dashboard (total events, confirmed bookings, tickets sold, available seats, revenue); events table (cards on mobile) with add, edit, delete and *add seats*.

### Business rules and where they are enforced

| Rule | Enforced in |
|---|---|
| Unique event code (case-insensitive) | `EventService` check + DB unique index; duplicate returns `409` |
| Tickets are a whole number ≥ 1 | Request schema (`StrictInt`, so `1.5`, `"2"`, `true` are rejected with `422`) |
| Tickets cannot exceed seats available; invalid bookings change nothing | One atomic conditional `UPDATE` in `BookingService.book` + DB `CHECK` constraints |
| Past / started events cannot be booked | Same `UPDATE` (`event_date > now`) |
| Booking stores user, event, tickets, **price at booking time**, total, timestamp, status | `Booking` model; `BookingService.book` |
| Only the owner cancels (`403` otherwise) | `BookingService.cancel` |
| Cancel only before the event starts (`400`) | `BookingService.cancel` |
| No double cancellation (`409`) | Pre-check plus an atomic `UPDATE ... WHERE status='confirmed'` |
| Cancellation restores seats | Same transaction as the status change |
| No overbooking under concurrency | Atomic conditional `UPDATE` (row lock held until commit on PostgreSQL); tested with threads |
| Admin-only event management and add-seats | `require_admin` dependency on the backend; the UI only mirrors it |

---

## Architecture

```
React SPA ──HTTP/JSON (JWT bearer)──▶ FastAPI routers ──▶ services ──▶ repositories ──▶ SQLAlchemy ──▶ SQLite / PostgreSQL
```

Backend layers: **routes** (HTTP only) → **services** (all business rules) → **repositories** (queries) → **models**. Domain errors (`AppError` subclasses) are raised by services and converted to HTTP responses in one place (`main.py`).

Frontend layers: **pages** → **components** (design system in `components/ui`) → **services** (typed Axios API layer) with **context** for auth and toasts and **schemas** (Zod) for validation.

### Folder structure

```
event-ticket-booking/
├── backend/
│   ├── app/
│   │   ├── api/            deps.py (auth guards), router.py, routes/{auth,events,bookings,admin}.py
│   │   ├── core/           config, security (bcrypt + JWT), exceptions, time helpers
│   │   ├── db/             base, session, UTCDateTime type
│   │   ├── models/         user.py, event.py, booking.py
│   │   ├── repositories/   user, event (search), booking
│   │   ├── schemas/        Pydantic request/response models
│   │   ├── services/       auth_service, event_service, booking_service
│   │   ├── tests/          pytest suite
│   │   ├── main.py         app factory
│   │   └── seed.py         admin + sample events
│   ├── alembic/            migrations (0001_initial_schema)
│   ├── requirements.txt  pytest.ini  .env.example
├── frontend/
│   ├── src/                components/{ui,layout,events,bookings,admin,common}, pages, services, context, hooks, schemas, types, utils
│   ├── tests/              Vitest + Testing Library
│   └── package.json  vite.config.ts  tailwind.config.js  .env.example
├── prompts/                your AI chat exports (see "My AI Usage")
├── screenshots/
└── README.md
```

### Database schema

**users**: `id` PK, `full_name`, `email` (unique), `hashed_password` (bcrypt), `role` (`user` | `admin`), `created_at`

**events**: `id` PK, `event_code` (unique), `name`, `description`, `venue`, `category`, `event_date` (UTC), `ticket_price` NUMERIC(10,2), `total_seats`, `available_seats`, `image_url`, `created_at`.
`CHECK`: price ≥ 0, `0 ≤ available_seats ≤ total_seats`. Indexed: code, name, venue, category, date.

**bookings**: `id` PK, `booking_reference` (unique, e.g. `BK-1A2B3C4D5E`), `user_id` FK, `event_id` FK (both `ON DELETE RESTRICT`), `tickets` (`CHECK` ≥ 1), `ticket_price_at_booking`, `total_price`, `booking_status` (`confirmed` | `cancelled`), `booked_at`, `cancelled_at`.

---

## API

Interactive docs (Swagger UI): `http://localhost:8000/docs`. Base path `/api`. Authenticated routes need `Authorization: Bearer <token>`.

| Method & path | Auth | Body / query | Success | Errors |
|---|---|---|---|---|
| `POST /api/auth/register` | none | `{full_name, email, password}` | `201` `{access_token, token_type, user}` | `409` email taken, `422` |
| `POST /api/auth/login` | none | `{email, password}` | `200` same shape | `401` bad credentials |
| `GET /api/auth/me` | user | | `200` user | `401` |
| `GET /api/events` | public | filters below | `200` page of events (upcoming only by default) | `422` |
| `GET /api/events/search` | public | `q, venue, category, date_from, date_to, min_price, max_price, sort(upcoming\|price_asc\|price_desc), include_past, page, page_size` | `200` `{items,total,page,page_size,total_pages}` | `422` |
| `GET /api/events/{id}` | public | | `200` event | `404` |
| `POST /api/events` | admin | event fields | `201` event | `401`, `403`, `409` duplicate code, `422` |
| `PUT /api/events/{id}` | admin | partial event fields | `200` event | `401`, `403`, `404`, `409`, `422` |
| `DELETE /api/events/{id}` | admin | | `204` | `401`, `403`, `404`, `409` has bookings |
| `POST /api/events/{id}/add-seats` | admin | `{seats}` | `200` event | `401`, `403`, `404`, `422` |
| `POST /api/events/{id}/book` | user | `{tickets}` | `201` booking | `400` event started, `401`, `404`, `409` sold out / not enough seats, `422` |
| `GET /api/bookings/me` | user | | `200` list of bookings (newest first) | `401` |
| `POST /api/bookings/{id}/cancel` | user (owner) | | `200` booking | `400` event started, `401`, `403` not yours, `404`, `409` already cancelled |
| `GET /api/admin/stats` | admin | | `200` `{total_events, upcoming_events, total_bookings, tickets_sold, available_seats, revenue}` | `401`, `403` |

### Assumptions (where the assessment is silent)

- Event listing, search and detail are **public** so the landing page works logged-out; everything that changes data is protected.
- Registration returns a token so the user is signed in immediately. Public registration **never** creates an admin; admins come from the seed script.
- An event that has **any** bookings cannot be deleted (`409`). Cancel or keep it instead.
- Editing an event cannot change `total_seats`; use *add seats*, which is an atomic increment.
- Money is stored as `Decimal` (never float); the UI shows INR.
- Admins can create events in the past (useful for testing); they never appear in the public upcoming list.

---

## Setup

Prerequisites: **Python 3.11+**, **Node.js 20+**. PostgreSQL is optional.

### Backend

```bash
cd backend
python -m venv .venv
# macOS / Linux:  source .venv/bin/activate
# Windows:        .venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env        # Windows: copy .env.example .env
# edit .env: set SECRET_KEY and ADMIN_PASSWORD
```

**Database: pick ONE approach**

1. *Quickest (SQLite):* leave `AUTO_CREATE_TABLES=true`. Tables are created at startup.
2. *Migrations (recommended for PostgreSQL):* set `AUTO_CREATE_TABLES=false`, set `DATABASE_URL`, then `alembic upgrade head`.

Seed an admin account and 12 sample events (safe to re-run), then start the API:

```bash
python -m app.seed
uvicorn app.main:app --reload          # http://localhost:8000  (docs at /docs)
```

PostgreSQL example: `DATABASE_URL=postgresql+psycopg2://postgres:password@localhost:5432/event_booking` (create the database first).

### Frontend

```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:8000
npm run dev                 # http://localhost:5173
```

Log in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` from your backend `.env` to reach the admin area (`/admin`). Register a normal account to test booking.

Sample events have no photos. They show a built-in typographic cover; add an **Image URL** in the admin edit form to show a photo.

### Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `DATABASE_URL` | backend | SQLite (`sqlite:///./event_booking.db`) or PostgreSQL URL |
| `SECRET_KEY` | backend | JWT signing key. Generate with `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | backend | Token lifetime (default 60) |
| `CORS_ORIGINS` | backend | Comma-separated allowed frontend origins |
| `AUTO_CREATE_TABLES` | backend | `true` creates tables on startup; `false` when using Alembic |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | backend | Used only by `python -m app.seed` |
| `VITE_API_URL` | frontend | Backend base URL |

Real `.env` files are git-ignored. Never commit them.

---

## Testing

```bash
# Backend (from backend/, virtualenv active)
pytest -v
pytest --cov=app --cov-report=term-missing      # with coverage

# Frontend (from frontend/)
npm test
npm run build                                    # also type-checks
```

Backend tests use a temporary SQLite **file** database (not in-memory) so the concurrency tests can open real parallel connections. Coverage: registration and login, invalid credentials, JWT (expired, forged, deleted-user), admin authorization on every admin endpoint, event CRUD, duplicate codes, search/filter/sort/pagination, booking validation (`0`, `-3`, `1.5`, `"2"`, `true`, `null`), insufficient seats, sold out, past events, price snapshot, cancellation, other-user and admin cancellation attempts, double cancellation, seat restoration, simultaneous bookings and simultaneous cancellations (threads), admin stats, and database constraints.

Frontend tests (Vitest + Testing Library) cover form validation schemas, the login flow (including server errors), the booking panel (quantity validation, totals, sold-out/started states, success and failure), My Bookings (tabs, confirm-then-cancel, error and empty states), route guards, and modal behaviour.

### Test results

> **Not yet recorded.** Run the commands above and paste the real output here before submitting.

```
Backend:  (paste `pytest -v` summary here)
Coverage: (paste coverage summary here)
Frontend: (paste `npm test` summary here)
Build:    (paste `npm run build` result here)
```

---

## Screenshots

Take these from the running app and save them in `screenshots/`, then link them here:

1. Landing page (desktop and 375px mobile) 2. Explore with filters 3. Event details with booking panel 4. My Bookings with cancel dialog 5. Admin dashboard 6. Manage events (table and mobile cards) 7. Mobile navigation drawer

```
![Landing](screenshots/landing.png)
```

---

## My AI Usage

> The assessment requires this section in your own words and it must be accurate. The facts below are what happened; edit the reflection to reflect your real experience.

**Tools used:** Claude (Anthropic), via the claude.ai chat interface. *Add any other tool you actually used (Copilot, ChatGPT, etc.), or delete this line.*

**How it was used:**
- Claude generated the architecture plan, the FastAPI backend (models, schemas, repositories, services, routes), the Pytest suite, the Alembic migration, the seed script, the React/TypeScript frontend (design system, pages, API layer), the Vitest suite and this README.
- It worked in stages inside a sandbox that had **no network access**, so none of the generated code or tests had been executed by the AI when it was handed over; only syntax compilation and an import/export consistency check were run.
- **The backend implementation was written before its tests**, so the tests in this project were not written test-first by the AI. Any Red-Green-Refactor history in the git log comes from how *you* commit; do not present it as something it is not.

**Your reflection (replace with your own):**
- What did you review, change or fix yourself after generation?
- Which bugs or failures did you hit when you first ran the tests, and how were they resolved?
- What would you do differently?

**Chat history:** export your real AI conversation(s) and place them, unedited, in `prompts/` (see the assessment's rules). Do not summarise or edit them. Redacting credentials and personal data is allowed.

### Commit convention

For every commit where AI helped, add the co-author trailer after two blank lines, exactly as the assessment specifies, using the actual tool identity. For example:

```
feat: add booking cancellation with seat restoration

Used Claude to draft the service and tests; I reviewed and adjusted the validation.


Co-authored-by: Claude <noreply@anthropic.com>
```

Suggested history for a clear Red-Green-Refactor narrative: commit the failing tests (`test: ...`), then the implementation that makes them pass (`feat: ...`), then cleanups (`refactor: ...`).

---

## Known limitations

- The JWT is stored in `localStorage` (simple; an httpOnly cookie is more robust against XSS but needs backend changes).
- No payment processing, email confirmation, password reset or profile editing.
- "Trending" ranks events by the share of seats already booked (there is no view/popularity tracking).
- Concurrency safety is tested on SQLite (writers serialise). On PostgreSQL the same atomic `UPDATE` takes a row lock held until commit; run the concurrency tests against PostgreSQL before relying on that in production.
