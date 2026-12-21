# PrintFix

Multi-tenant printer repair shop billing platform. A platform administrator
onboards shops and manages their access from `/admin` and `/shops`; each shop
signs in to its own isolated billing workspace with invoices, payments, catalog
and reports. The repository is a two-package workspace:

```
PrintFix/
  client/   React 18 + Vite + TypeScript + Tailwind v4 + shadcn/ui
  server/   Node + Express 5 + TypeScript + MongoDB (layered)
  desktop/  Electron + local SQLite offline app for Windows and Linux
  docs/     Architecture and component reference
```

## Offline desktop app

`desktop/` packages the shop workspace as a fully offline Windows/Linux app:
local SQLite storage, a 7-day local trial, shop onboarding and settings, and
native save/print dialogs. It needs no MongoDB, internet connection or account.
See [`desktop/README.md`](desktop/README.md) for development, data location and
packaging instructions (`npm run package:linux`, `npm run package:win`).

## Getting started

Prerequisites: Node 20+ and MongoDB 8+ (local or MongoDB Atlas).

### 1. Server

```bash
cd server
npm install
cp .env.example .env
# Set MONGODB_URI (default: mongodb://127.0.0.1:27017/printfix)
# Set JWT_ACCESS_SECRET and JWT_REFRESH_SECRET to random 32+ char strings.

# Start MongoDB first (local install or MongoDB Atlas).
# No local MongoDB? Run this in a second terminal: npm run dev:db
npm run seed      # creates the platform admin from SEED_ADMIN_* in .env
npm run migrate:shops  # creates the default shop + shop login and assigns legacy data
npm run dev       # http://localhost:4000/api/health
```

For an empty database, `npm run seed:demo` creates the platform admin, the
default shop and its login, a demo catalog, and sample invoices. On an existing
billing database, run `npm run migrate:shops` once to assign legacy services,
invoices and payments to the default shop.

`npm run dev:db` starts a real `mongod` process with data in
`server/.data/mongodb`, for machines without MongoDB installed. The first run
downloads a MongoDB binary; a normal local/Atlas setup should skip it.

### 2. Client

```bash
cd client
npm install
cp .env.example .env.local
npm run dev       # http://localhost:5173
```

Open <http://localhost:5173/login>. The Vite dev server proxies `/api` to
`http://localhost:4000`, so auth cookies stay first-party.

**Local seed credentials** (from `server/.env`):

| Role | Username | Password | Lands on |
| --- | --- | --- | --- |
| Platform administrator | `admin` | `Admin@12345` | `/admin` |
| Default shop administrator | `shop` | `Shop@12345` | `/` (shop dashboard) |

Change `SEED_ADMIN_PASSWORD`, `SEED_SHOP_PASSWORD` and the JWT secrets before
any real deployment.

## Authentication and roles

- A platform administrator is `role: "admin"` with no `shopId`; shop admins are
  `role: "admin"` with a `shopId`, and shop staff are `role: "staff"` with a
  `shopId`.
- Billing routes require a shop account. Platform admins are rejected from
  services, invoices, payments and reports; shop users are rejected from
  `/api/shops`.
- Deactivating a shop also deactivates its users and revokes their sessions.
  Deleting a shop permanently removes its users, invoices, payments and catalog.
- Passwords are hashed with bcrypt (cost 12); only a hash is stored.
- The API issues a short-lived access JWT and a rotating refresh JWT, both in
  `HttpOnly` cookies (`pf_access`, `pf_refresh`). No token is stored in JS or
  `localStorage`.
- Refresh tokens are hashed in MongoDB sessions. Every refresh rotates the
  token; replaying an old token revokes the session.
- `GET /api/auth/me` restores the session on page reload. Expired access
  cookies are refreshed once automatically by the HTTP client.
- Sign-in is rate-limited, and state-changing requests reject unknown origins.
- Protected client routes redirect to `/login` and return to the requested
  page after sign-in.

## Support chat

Visitors can contact the platform administrator without registering. The
floating chat button appears on every public and shop page, but never in the
platform-admin console.

- Guests provide a name and email before their first message. Phone is optional.
- A guest conversation is bound to a 30-day `HttpOnly` `pf_chat` cookie, so the
  visitor can return in the same browser.
- When the admin replies, the visitor receives a secure email link that opens
  `/support` and restores the conversation on another device. Links expire
  after 7 days.
- Signed-in shop users get conversations linked to their user and shop, with no
  guest pre-chat form.
- The admin inbox is `/admin/support`; only the single platform administrator
  can open it. New messages use 4–10 second polling rather than WebSockets.
- Text only. Conversations with no activity for 30 days close automatically.
- WhatsApp is no longer shown on public pages. The legacy
  `platform.whatsappNumber` field is retained in the database but not edited or
  displayed in the public/admin UI.

### Gmail SMTP (no domain or mailbox required)

1. Enable 2-Step Verification on the Google account.
2. Create an App Password at Google Account → Security → App passwords.
3. Set these values in `server/.env`:

```bash
APP_PUBLIC_URL=http://localhost:5173
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-address@gmail.com
SMTP_PASS=your-16-character-app-password
EMAIL_FROM=PrintFix Support <your-address@gmail.com>
SUPPORT_NOTIFY_EMAIL=your-address@gmail.com
```

Without SMTP credentials the server logs support emails to the console so the
chat still works locally. In that mode the admin inbox shows a **Copy link**
button next to a reply when the email could not be delivered.

## Scripts

| Client              | Server                    |
| ------------------- | ------------------------- |
| `npm run dev`       | `npm run dev`             |
| `npm run build`     | `npm run build`           |
| `npm run typecheck` | `npm run typecheck`       |
| `npm run lint`      | `npm run seed`            |
| `npm run preview`   | `npm run dev:db`          |
|                     | `npm run seed:demo`       |
|                     | `npm run migrate:shops`   |
|                     | `npm run smoke:auth`      |
|                     | `npm run smoke:plan-payments` |
|                     | `npm run smoke:support`   |
|                     | `npm start`               |

`smoke:auth` uses a separate local `printfix_smoke` database (override with
`SMOKE_MONGODB_URI`) and verifies login, `/me`, refresh rotation and logout
end-to-end. It never touches the development database. The plan-payment and
support smoke tests use an in-memory MongoDB instance.

## Where to start reading

- `docs/ARCHITECTURE.md` — folder layers, dependency rules, auth flow.
- `docs/COMPONENTS.md` — reusable components, props and responsive behavior.
- `client/src/styles/tokens.css` — every colour, font, radius and shadow.
- `client/src/lib/http/client.ts` — the only place that talks to `fetch`.
- `server/src/modules/auth/` — login, refresh rotation, session models.
- `server/src/modules/shops/` — platform shop CRUD, overview metrics and cascade
  deletion.
- `server/src/middlewares/authenticate.ts` — `requireShopUser` and
  `requirePlatformAdmin` tenant guards.
- `server/src/modules/` — one folder per backend domain.

The platform console lives at `/admin` (overview) and `/shops` (manage shops).
The shop workspace starts at `/`; KPIs, statuses and recent invoices come from
`GET /api/reports/dashboard`. Unauthenticated visitors always land on `/login`.
Platform admins are redirected away from shop billing pages, and shop users are
redirected away from the platform console.

`/invoices/new` implements the Figma New Invoice frame (node `4:378`) with a
local draft, catalog combobox, editable lines and live totals. The catalog is
read from `GET /api/services`, issuance posts to `POST /api/invoices`, and a
successful issue opens the new invoice detail page.

`/invoices` implements the Figma Invoice History frame (node `6:832`) with
server-backed search, date/status filters, status tabs, summary totals and
pagination. Rows open `/invoices/:invoiceNumber`; legacy `?invoice=<number>`
links redirect there. The detail page includes the printable invoice document,
server-generated PDF, payment summary/history and the audit activity trail.
Shop admins can record payments and cancel unpaid invoices; shop staff have
read-only billing access.
