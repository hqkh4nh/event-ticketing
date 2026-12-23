<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="app/assets/images/eticket-logo-dark-bg.svg">
  <img src="app/assets/images/eticket-logo-light-bg.svg" alt="eTicket" width="320">
</picture>

![Expo SDK 58](https://img.shields.io/badge/Expo-58-000020?logo=expo&logoColor=white)
![React Native 0.88](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![NestJS 11](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)
![Prisma 7](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)

</div>

# eTicket – Event management and ticketing

Organizers use eTicket to publish events and sell tickets. Attendees can book a ticket on the web,
open it on their phone, and show the QR code to staff at the gate. One TypeScript codebase
supports **Android, iOS, and the web**.

[Cross-platform design](#cross-platform-design) · [Getting started](#getting-started) · [AI assistant](#ai-assistant) · [Testing](#testing)

## Features by role

| Role | What you can do |
| --- | --- |
| Attendee | Find events by location and category, book free or paid tickets, view QR codes, check orders, and ask the AI assistant for help. |
| Organizer | Create events and ticket types, submit events for review, pair staff devices, track check-ins, export revenue reports, and request payouts. |
| Gate staff | Connect a device to an event and check tickets at the entrance. |
| Administrator | Review and hide events, manage accounts, reconcile payments, process payout requests, and monitor platform activity. |

## Cross-platform design

The app shares screens, API calls, and state management across platforms. It adapts navigation
to screen size and uses platform-specific APIs for camera access, storage, and file sharing.

| Feature | Android and iOS | Web |
| --- | --- | --- |
| [Admin navigation](app/src/app/admin/%28tabs%29/_layout.tsx) | Bottom tabs | Sidebar on wide screens, bottom tabs on narrow screens |
| [Ticket check-in](app/src/app/scanner/scan/%5BeventId%5D.tsx) | Scan with the camera or enter the QR data manually | Enter the QR data manually |
| [Token storage](app/src/lib/auth/token-storage.ts) | Expo SecureStore | `localStorage` |
| [CSV reports](app/src/lib/revenue-report-file.ts) | Cache the file and open the system share sheet | Download the file in the browser |
| [AI assistant](app/src/components/assistant/assistant-widget.tsx) | Bottom sheet | Floating chat panel on desktop, bottom sheet on narrow screens |

For example, the check-in screen imports a single camera component. Expo resolves that import to
[`qr-camera.ts`](app/src/components/ui/qr-camera.ts) on mobile and
[`qr-camera.web.ts`](app/src/components/ui/qr-camera.web.ts) in the browser.
Both scanned and manually entered tickets go through the same check-in API.

The app supports English and Vietnamese. Users can choose a light or dark theme or follow
their system settings. See the [design guide](docs/DESIGN.md) for details.

## Architecture and technology

```mermaid
flowchart LR
    App["Expo · Android / iOS / Web"] -->|REST /api| API["NestJS"]
    API -->|Prisma| DB[(PostgreSQL)]
    API -->|Socket.IO · check-ins| App
    SePay -->|Payment webhook| API
    API -->|Chat and embeddings| AI["Optional AI provider"]
```

| Layer | Technologies |
| --- | --- |
| App | Expo SDK 58, React Native 0.88.1, React 19.3, Expo Router 58 |
| UI and state | NativeWind, i18next, Zustand, TanStack Query, Socket.IO |
| Backend | NestJS 11, JWT, Swagger/OpenAPI, Prisma 7, PostgreSQL 16 |
| Integrations | VietQR, SePay, Cloudinary, SMTP, OpenAI-compatible APIs |

### From booking to check-in

1. **Booking.** The system issues free tickets immediately. Paid orders start as `PENDING` and reserve tickets for 15 minutes by default. When an order expires, the tickets become available again.
2. **Payment.** The buyer makes a bank transfer using VietQR. The backend matches the SePay webhook to an order and uses `sepayTxnId` to prevent duplicate ticket issuance. Administrators review unmatched transfers.
3. **Check-in.** The backend verifies the QR code's HMAC-SHA256 signature, event, and ticket status. A conditional database update admits the ticket holder only once, even if two devices scan the ticket simultaneously. Organizers receive live check-in updates over Socket.IO.

## Getting started

Install **Node.js 24** as specified in [`.nvmrc`](.nvmrc), npm, and PostgreSQL 16.
The commands below use Bash. Start each terminal in the repository root and run
`nvm use` if you use nvm.

### 1. Set up the database and backend

Use a dedicated development database. If you have Docker Compose, you can start PostgreSQL
with `docker compose up -d postgres` from the repository root.

```bash
cd backend
npm install
test -f .env || cp .env.example .env
```

The last command preserves an existing `backend/.env`. Compare it with the
[example configuration](backend/.env.example) and check these settings before continuing.

| Variable | Configuration |
| --- | --- |
| `DATABASE_URL` | Point this at your development database. |
| `JWT_SECRET`, `TICKET_HMAC_SECRET` | Use two distinct secrets of at least 16 characters each. |
| `SMTP_HOST` | Clear the prefilled host to disable email. |
| `PORT` | Defaults to `3000`. Update the app's API URL if you change it. |

> [!WARNING]
> `npm run prisma:seed` deletes existing users and related records before loading sample data.
> Only run it on a disposable database.

```bash
# Continue in backend/
npm run prisma:generate
npm run prisma:push
# Uncomment the next line to replace existing data with sample records.
# npm run prisma:seed
npm run start:dev
```

Open [Swagger UI](http://localhost:3000/docs) or the [OpenAPI document](http://localhost:3000/docs-json)
to check that the server is running. REST endpoints use the `/api` prefix.

### 2. Run the app

Open a second terminal in the repository root.

```bash
cd app
npm install
```

To change the backend address, set `EXPO_PUBLIC_API_URL` in `app/.env`.
The REST client appends `/api` automatically.

| Environment | `EXPO_PUBLIC_API_URL` |
| --- | --- |
| Browser or iOS Simulator on the backend host | `http://localhost:3000` (default) |
| Android Studio emulator | `http://10.0.2.2:3000` |
| Physical device | The backend host's LAN address, such as `http://192.168.1.10:3000` |

Choose a launch command from the `app/` directory.

| Command | Purpose |
| --- | --- |
| `npm run web` | Open the app in a browser. |
| `npx expo start` | Start Expo and scan the QR code with an SDK 58-compatible version of Expo Go. |
| `npx expo start --tunnel` | Connect to the Expo development server through a tunnel. |
| `npm run android` or `npm run ios` | Build and run the native app using the Android toolchain or Xcode on macOS for iOS. |

**On a physical device**, connect to the same network as the backend host and open
`http://<backend-host-ip>:3000/docs` on the device to verify connectivity.
The Expo tunnel only forwards traffic to the Expo development server.
The device must also be able to reach the configured API URL.

## AI assistant

Attendees can find events, check ticket availability, look up their orders, and ask about policies.
For example, open a concert and ask **“Can I get a refund if I cancel my ticket?”**
Compare the answer with the event description cited by the assistant.

- **Retrieval-augmented generation (RAG).** The backend stores embeddings as `Float[]` values in PostgreSQL and combines keyword matching with semantic similarity to find relevant passages.
- **Live data.** The assistant calls backend functions to retrieve current prices, ticket availability, and the signed-in attendee's orders.
- **Purchase confirmation.** The assistant proposes a ticket type, quantity, and total. The app submits the order only after the attendee confirms. The backend then checks the price and availability again.

<details>
<summary>Configure the assistant, update content, and evaluate retrieval</summary>

Set `OPENAI_API_KEY` in `backend/.env`. The default models are `gpt-4.1-mini` and
`text-embedding-3-small`. For an OpenAI-compatible provider, set `OPENAI_BASE_URL`,
`OPENAI_CHAT_MODEL`, and `OPENAI_EMBEDDING_MODEL`. The chat model must support tool calls.
To use a separate embedding provider, set `OPENAI_EMBEDDING_BASE_URL` and `OPENAI_EMBEDDING_API_KEY`.

After syncing the schema and loading sample data, run these commands in `backend/`.
Indexing and benchmarking may incur API charges.

```bash
npm run build
npm run assistant:index
# Optional retrieval benchmark
npm run assistant:benchmark
```

Restart the backend after changing its configuration. It checks for content changes every five minutes.
Run `npm run assistant:index` again after changing the embedding model, endpoint, or vector dimensions.

When editing `support-vi.json` and `support-en.json` in the [locales directory](app/src/i18n/locales),
keep item IDs consistent across languages. From the repository root, run
`node scripts/sync-assistant-content.mjs` followed by `node scripts/sync-assistant-content.mjs --check`
before rebuilding the backend and refreshing the index.

</details>

## Testing

| Directory | Command | Purpose |
| --- | --- | --- |
| `app/` | `npm run typecheck` and `npm run lint` | Check TypeScript types and lint the app. |
| `backend/` | `npm test` | Run unit tests. |
| `backend/` | `npm run test:e2e` | Run end-to-end API tests against a dedicated PostgreSQL test database. |
| `backend/` | `npm run build` | Compile the backend. |

After changing the API contract, start the backend on port 3000 and run `npm run gen:api`
in `app/` to regenerate TypeScript types from OpenAPI.

## Project structure

| Path | Contents |
| --- | --- |
| [app/src/app](app/src/app) | Screens and role-based navigation |
| [app/src/components](app/src/components) | Shared and feature-specific UI components |
| [app/src/lib](app/src/lib) | API client, session storage, real-time connections, and file handling |
| [backend/src/modules](backend/src/modules) | Business logic for orders, payments, check-in, the AI assistant, and other features |
| [backend/prisma](backend/prisma) | Database schema and sample data |
| [backend/test](backend/test) | Unit and end-to-end tests |

## Runtime requirements

- Check-in requires a connection to the backend. Staff can enter QR data manually if camera access is unavailable.
- Live payments require `SEPAY_BANK`, `SEPAY_ACCOUNT_NUMBER`, `SEPAY_WEBHOOK_API_KEY`, and a publicly reachable SePay webhook.
- Image uploads require Cloudinary. Email delivery requires SMTP. See the [example configuration](backend/.env.example) for the full list of settings.
