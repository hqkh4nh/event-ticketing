<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="app/assets/images/eticket-logo-dark-bg.svg">
  <img src="app/assets/images/eticket-logo-light-bg.svg" alt="eTicket" width="320">
</picture>

<p align="center">
  <strong>An event ticketing platform for organizers, attendees and gate staff.</strong>
  <br />
  Publish an event, sell tickets by bank transfer, and scan a signed QR at the door.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white" alt="NestJS 11">
  <img src="https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white" alt="Prisma 7">
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL 16">
  <img src="https://img.shields.io/badge/Expo-54-000020?logo=expo&logoColor=white" alt="Expo 54">
  <img src="https://img.shields.io/badge/React_Native-0.81-61DAFB?logo=react&logoColor=black" alt="React Native 0.81">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
</p>

</div>

## About

eTicket is a full-stack ticketing system built around one loop: an organizer
publishes an event, an attendee pays for a ticket with a Vietnamese bank transfer,
and a gate device scans the resulting QR code to let them in.

The repo holds two deployable pieces:

- **`backend/`** — a NestJS REST API backed by PostgreSQL through Prisma.
- **`app/`** — an Expo app that ships to iOS, Android and the web from one codebase.

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Demo data](#demo-data)
- [Scripts](#scripts)
- [AI assistant](#ai-assistant)
- [Testing](#testing)
- [Project structure](#project-structure)

## Features

The system has four roles: `ATTENDEE`, `ORGANIZER`, `SCANNER` and `ADMIN`.

**Attendee**

- Browse and search published events, filtered by city and category.
- Book free tickets instantly, or paid tickets through a 15-minute held order.
- Pay by bank transfer: the app renders a VietQR code and polls until the transfer
  is confirmed.
- Keep tickets in the app, save a QR to the photo library, and get a notification
  when a ticket is issued.

**Organizer**

- Create events with ticket types, submit them for review, and track approval.
- Follow revenue, orders and check-in numbers on a dashboard, and export a revenue
  report.
- Issue connect codes so gate devices can pair as scanners for a single event.
- Request payouts once the balance clears the minimum withdrawal amount.

**Scanner**

- Pair to an event with a one-time connect code, then scan tickets with the camera.
- Every scan returns `VALID`, `ALREADY_USED`, `INVALID` or `WRONG_EVENT`. The ticket
  state changes atomically, so the same ticket can never be used twice.
- Results stream to the organizer dashboard over Socket.IO as they happen.

**Admin**

- Approve or reject submitted events, and hide a live event with a reason its
  organizer can see.
- Resolve unmatched or suspicious bank transfers from a payment review queue.
- Approve, reject and settle organizer withdrawal requests.
- Watch platform-wide statistics.

## Tech stack

### Backend

| Area | Choice |
| --- | --- |
| Framework | NestJS 11, TypeScript |
| Database | PostgreSQL 16, Prisma 7 with `@prisma/adapter-pg` |
| API docs | `@nestjs/swagger` (Swagger UI + OpenAPI JSON) |
| Auth | Passport JWT, `@nestjs/jwt`, bcryptjs |
| Validation | `class-validator`, `class-transformer`, Joi for env |
| Realtime | Socket.IO via `@nestjs/websockets` |
| Scheduling | `@nestjs/schedule` for order expiry |
| Payments | SePay webhook + VietQR |
| Media | Cloudinary |
| Mail | Nodemailer over SMTP |
| Logging | `nestjs-pino` + Pino |
| Tests | Jest (unit + e2e) |

### App

| Area | Choice |
| --- | --- |
| Framework | Expo 54, React Native 0.81, React 19 (iOS, Android, web) |
| Routing | Expo Router 6 (file-based) |
| Styling | NativeWind + Tailwind CSS, custom design tokens |
| Server state | TanStack Query |
| Local state | Zustand |
| Storage | Expo Secure Store (tokens), Async Storage (preferences) |
| i18n | `i18next`, `react-i18next`, `expo-localization` (vi/en) |
| Realtime | `socket.io-client` |
| Scanning | `expo-camera` |
| Tickets | `react-native-qrcode-svg`, `react-native-view-shot`, `expo-media-library` |
| Reports | `expo-file-system`, `expo-sharing` |
| Motion | Reanimated, Gesture Handler |
| Types | `openapi-typescript`, generated from the backend OpenAPI schema |

## Architecture

```text
Expo app ──REST /api──────────────► NestJS ──Prisma──► PostgreSQL
   │                                   │
   │◄─Socket.IO /realtime──────────────┤   check-in results pushed to
   │                                   │   room `event:<eventId>`
   │                                   │
   └─ VietQR shown to the buyer        └─◄── SePay webhook confirms the transfer
```

Three details worth knowing before reading the code:

- **Held orders.** A paid order starts as `PENDING` and holds its seats for
  `ORDER_HOLD_MINUTES` (15 by default). A cron job expires stale orders and releases
  the seats.
- **Idempotent webhook.** SePay retries a notification it could not deliver. The
  handler keys on `sepayTxnId`, so a replay never issues a second ticket. Transfers
  that match no order go to the admin review queue instead of failing silently.
- **Signed QR.** A ticket payload is `<ticketCode>.<HMAC-SHA256>` signed with
  `TICKET_HMAC_SECRET`, so a forged code fails verification before any database read.

## Getting started

### Prerequisites

- Node.js 24 (see `.nvmrc`) and npm
- PostgreSQL 16 — your own instance, or the one in `docker-compose.yml`

### 1. Start the database

```bash
docker compose up -d postgres
```

Or point `DATABASE_URL` at any Postgres instance you already have.

### 2. Run the backend

```bash
cd backend
npm install
cp .env.example .env          # then fill in the secrets
npm run prisma:generate
npm run prisma:push           # this project uses db push, not migrations
npm run prisma:seed           # optional demo data
npm run start:dev
```

| Endpoint | URL |
| --- | --- |
| REST API | `http://localhost:3000/api` |
| Swagger UI | `http://localhost:3000/docs` |
| OpenAPI JSON | `http://localhost:3000/docs-json` |

### 3. Run the app

```bash
cd app
npm install
npx expo start                # or: npm run web / npm run android / npm run ios
```

Set `EXPO_PUBLIC_API_URL` if the backend is not on `http://localhost:3000`. A
physical device needs the LAN address of your machine, not `localhost`.

After changing backend DTOs, run `npm run gen:api` while the backend is running to
regenerate the API types.

### Running everything in Docker

```bash
docker compose up --build
```

Postgres and the backend start together, and the backend syncs the schema with
`prisma db push` before booting. Secrets still come from `backend/.env`.

## Environment variables

`backend/.env` is validated by Joi at boot, so a missing or malformed value fails
fast instead of surfacing later. `backend/.env.example` carries the full list with
comments.

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | yes | — | Postgres connection string |
| `JWT_SECRET` | yes | — | Access token signing key, min 16 chars |
| `TICKET_HMAC_SECRET` | yes | — | Ticket QR signing key, min 16 chars |
| `PORT` | no | `3000` | HTTP port |
| `FRONTEND_URL` | no | `*` | CORS origin |
| `JWT_EXPIRES_IN` | no | `1d` | Access token lifetime |
| `SCANNER_JWT_EXPIRES_IN` | no | `30d` | Scanner device token lifetime |
| `ORDER_HOLD_MINUTES` | no | `15` | How long a pending order holds its seats |
| `WITHDRAWAL_MIN_AMOUNT_VND` | no | `100000` | Smallest payout an organizer may request |
| `SEPAY_WEBHOOK_API_KEY`, `SEPAY_BANK`, `SEPAY_ACCOUNT_NUMBER` | no | empty | SePay receiving account; leave empty in dev |
| `CLOUDINARY_*` | no | empty | Image uploads; empty disables them |
| `SMTP_*`, `MAIL_FROM` | no | empty | Outgoing email; an empty `SMTP_HOST` disables it |

`app/.env`:

| Variable | Default | Purpose |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | `http://localhost:3000` | Backend root; the REST client appends `/api`, Socket.IO connects to the root |

## Demo data

`npm run prisma:seed` truncates the database and loads a realistic dataset: users
for every role, published and pending events, paid and expired orders, issued and
used tickets, withdrawals and notifications.

Every seeded account shares the password `Demo@123` (override with
`SEED_USER_PASSWORD`):

| Email | Role |
| --- | --- |
| `admin@eticket.vn` | Admin |
| `organizer@eticket.vn` | Organizer |
| `attendee@eticket.vn` | Attendee |

The script also prints a scanner connect code and two ready-to-scan QR payloads —
one fresh, one already used — so check-in can be tested end to end.

## Scripts

Backend:

| Command | What it does |
| --- | --- |
| `npm run start:dev` | Start the API in watch mode |
| `npm run build`, `npm run start:prod` | Build and run the compiled server |
| `npm run lint`, `npm run format` | ESLint with `--fix`, Prettier |
| `npm test`, `npm run test:e2e`, `npm run test:cov` | Unit tests, e2e tests, coverage |
| `npm run prisma:generate`, `prisma:push`, `prisma:seed`, `prisma:studio` | Prisma client, schema sync, seed, GUI |

App:

| Command | What it does |
| --- | --- |
| `npx expo start` | Start the dev server |
| `npm run web`, `npm run android`, `npm run ios` | Run on a specific target |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | `expo lint` |
| `npm run gen:api` | Regenerate API types from the running backend |

## AI assistant

Attendees can open the assistant from the floating button on their main tabs or
from a contextual button on an event, order, or Help Center screen. It opens in a
corner panel on desktop web and a bottom sheet on phones. Minimizing it keeps the
draft, conversation and ticket quantities for the current sign-in. It cites FAQ,
terms, privacy and published event descriptions. The chat model calls read-only
NestJS functions to look up support content, find events, read live ticket availability and check the
signed-in attendee's orders. Starting chat from an event or order makes that
screen's context visible in the conversation. The attendee can clear that
context or start a new conversation.

For new purchases, the assistant prepares a ticket selection inline. After
the attendee reviews the quantity and total and taps the confirmation button,
the app creates the order through the normal order API and opens the existing
checkout. Checkout validates price and availability again against the database.

### Enable and index

1. Set `OPENAI_API_KEY` in `backend/.env`. For an OpenAI-compatible
   marketplace, set `OPENAI_BASE_URL` to its API root and use its exact model
   IDs in `OPENAI_CHAT_MODEL` and `OPENAI_EMBEDDING_MODEL`. With the official
   endpoint the defaults are `gpt-4.1-mini` and `text-embedding-3-small`.
   The chat model must support tools on `/chat/completions`. The embedding
   endpoint must support `/embeddings`.
2. From `backend/`, run `npm run prisma:generate`, `npm run prisma:push` and
   `npm run build`. Run `npm run assistant:index` once. The backend refreshes
   changed documents every five minutes after startup.
3. Start the server and Expo app normally. A phone needs the reachable LAN API
   URL. If the AI service is unavailable, the chat screen links to the Help
   Center.

The chat and embedding providers can be configured independently. Point
`OPENAI_EMBEDDING_BASE_URL` and `OPENAI_EMBEDDING_API_KEY` at a second provider
when your chat marketplace only serves chat. Leave the embedding URL and key
empty to reuse the chat provider. Set `OPENAI_EMBEDDING_DIMENSIONS` only if the
model supports specifying dimensions. The default uses the model's native
dimensions. To see tool names in the demo, set `ASSISTANT_DEMO_TRACE=true`.

After switching from Gemini or changing the embedding endpoint, model ID, or
dimensions, run `npm run assistant:index` again. The retriever uses vectors
from the active embedding configuration and falls back to keyword search
while the new index is populated.

### Update the knowledge base

Edit the matching Vietnamese and English items in
`app/src/i18n/locales/support-vi.json` and `support-en.json`. Use a stable item
ID in both files and put policy text under the appropriate terms or privacy
section. Run the following commands from the repository root, commit both
generated snapshots with the source edits, and rebuild and reindex the backend.

```
node scripts/sync-assistant-content.mjs
node scripts/sync-assistant-content.mjs --check
```

Event-specific policies come from the organizer's published event description.
Price, remaining tickets and payment deadlines come from the current database.

### Demo and evaluation

Use a disposable database with the existing demo seed. Ask about a payment
that still shows as pending, then open its FAQ citation. Compare the refund
policy for **Đêm nhạc Sài Gòn: Chạm 2026** with **Vietnam Future Tech Summit
2026**, which has no refund policy in its event description. Ask what tickets
remain for the concert, then open an active pending order through the chat.
Create a fresh pending order just before the demo if the seeded one has expired.

Run `npm run assistant:benchmark` from `backend/` after building and seeding.
It runs 30 Vietnamese and English cases and reports keyword and semantic
top-three matches, expected citations, and p50/p95 times. Review the printed
answers against their cited text before reporting grounded-answer accuracy.

## Testing

Unit tests live in `backend/test/unit`, e2e tests in `backend/test`. The e2e suites
cover the flows that are easiest to break: ordering, payments, check-in, staff
management, withdrawals, notifications, and the admin moderation endpoints.

```bash
cd backend
npm test          # unit
npm run test:e2e  # end to end
```

E2E tests run against a real database and clean up after themselves, so point
`DATABASE_URL` at a database you are willing to write to.

## Project structure

```text
event-ticketing/
├── app/                    # Expo app (iOS, Android, web)
│   ├── src/
│   │   ├── app/            # Expo Router routes: attendee, auth, event, order,
│   │   │                   # organizer, admin, scanner, account, support
│   │   ├── components/     # Domain components plus the shared ui library
│   │   ├── constants/      # Breakpoints, province list
│   │   ├── design/         # Design tokens and themes
│   │   ├── hooks/          # Shared React hooks
│   │   ├── i18n/           # vi/en translations
│   │   ├── lib/            # API client, auth, query, socket, formatting, mocks
│   │   └── stores/         # Zustand stores
│   └── package.json
│
├── backend/                # NestJS API server
│   ├── prisma/
│   │   ├── schema.prisma   # Data model
│   │   └── seed.ts         # Demo dataset
│   ├── src/
│   │   ├── common/         # Error codes, filters, middleware
│   │   ├── config/         # Runtime config, env validation, logger
│   │   ├── generated/      # Generated Prisma client
│   │   ├── modules/        # auth, events, orders, payments, tickets, checkin,
│   │   │                   # realtime, notifications, statistics, withdrawals,
│   │   │                   # staff, admin, uploads, mail
│   │   ├── prisma/         # Prisma module and service
│   │   └── main.ts         # Bootstrap
│   ├── test/               # Unit and e2e tests
│   └── package.json
│
├── diagrams/               # Use case, activity, sequence, class, architecture
├── docs/                   # Architecture, business flows, specs
├── ref/                    # Reference material and design assets
│
├── docker-compose.yml      # Postgres + backend
├── .nvmrc                  # Shared Node.js version
└── README.md
```
