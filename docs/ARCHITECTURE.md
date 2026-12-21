# Architecture

## 1. Principles

1. **Layered, not tangled.** `app → features → components / lib`. Dependencies
   point one way only. A feature may import from `components`, `lib` and
   `config`; it may not import another feature. The single deliberate exception
   is the auth public surface, used by feature pages to gate admin-only actions.
2. **One source of truth per concern.** Visual values live in
   `styles/tokens.css`; env values live in `config/env.ts`; network access lives
   in `lib/http`.
3. **Design-agnostic primitives.** `components/ui` knows nothing about
   PrintFix's domain. Domain UI lives inside the feature that owns it.
4. **Backend-ready by construction.** Every screen reads data through an API
   module + React Query, never through inline `fetch`. Shared APIs live in `lib`
   when multiple features use the same domain endpoint. Catalog, invoices,
   payments, dashboard and reports are served by the local API; only the
   unsaved new-invoice draft is stored on-device.

## 2. Client structure

```
client/src/
  app/                  application shell
    guards/             ProtectedRoute (session gate), ShopRoute, PlatformAdminRoute
    layouts/            RootLayout, AppShell, AppShellLayout, route handle type
      components/       Sidebar and TopBar (shell-only, not reusable)
    pages/              404 and route error pages
    providers.tsx       query cache → auth → tooltip → toasts
    router.tsx          the single route table
  components/
    ui/                 domain-free primitives (Button, Input, Dialog, Sheet,
                        SelectField, StatusBadge, KpiCard, SearchInput, etc.)
    shared/             reusable app components (AppLogo, Container,
                        FullPageLoader, LogoUploadField, settings forms/layout)
  config/
    env.ts              typed environment contract (zod)
    routes.ts           route constants
    navigation.ts       sidebar labels/icons (single source)
  features/
    auth/               login page + cookie session state
      api/              login, logout, /me
      model/            AuthUser + zod login schema
      hooks/            AuthProvider, useAuth
      components/       LoginForm, LoginBrandPanel, ForgotPasswordDialog
      pages/            LoginPage
      index.ts          public surface
    dashboard/          Figma dashboard, API-backed KPIs/recent invoices
    invoice-history/    invoice list, detail page/payment modal and PDF
    invoices/           new-invoice builder, catalog read and issue flow
    landing/            public marketing page, pricing and in-app chat CTAs
    plan-payments/      responsive platform-admin payment review and activation
    platform-settings/  platform branding, support details and landing-page pricing
    reports/            daily/monthly totals, chart series and summary tables
    support/            public chat widget, visitor identity and admin inbox
      api/              visitor identity/thread, admin inbox and reply requests
      model/            thread, message, topic and config types
      hooks/            polling queries, mutations and unread badge
      components/       launcher, panel, identity form, start-chat, message list
      pages/            SupportPage (/support), SupportInboxPage (/admin/support)
      index.ts          public surface
    services/           service/item catalog CRUD and activation
    shop-settings/      shop profile, logo, account and password
    shops/              platform overview, shop CRUD, status and login management
    <domain>/           one folder per backend domain
      pages/            route-level screens
      components/       feature-only UI
      hooks/            React Query hooks + local state
      api/              endpoint functions (the backend contract)
      model/            types, zod schemas, mappers
      index.ts          public surface (what app/ may import)
  lib/
    format/             date, currency and name formatters
    hooks/              useDocumentTitle, useNotificationSound
    http/               fetch wrapper, ApiError, error-message helpers
    validation/         shared account/password schemas
    download.ts         blob download helper
    notification-sound.ts chat notification audio (public/sounds)
    platform-pricing.ts shared landing-page pricing model and formatter
    plan-payment.ts    shared plan-payment models and validation
    plan-payments-api.ts shared customer submission and admin review requests
    platform-payment-account.ts shared platform payment account schema
    query-client.ts     React Query defaults
    support-chat.ts     global openSupportChat() event bridge for public CTAs
    uploads.ts          Cloudinary upload request
    utils.ts            cn() and generic helpers
  styles/
    tokens.css          design tokens (primitives + semantics)
    base.css            element defaults and the shared .surface-card utility
  index.css             Tailwind entry: imports + dark variant
```

### Role-aware navigation

`config/navigation.ts` exports `platformNavSections` (Overview, Manage Shops,
Payments and Platform Settings) and `shopNavSections` (the billing menu).
`AppShell` picks the right set from
`useAuth()`, while `ShopRoute` and `PlatformAdminRoute` enforce the same split at
the route level. A platform admin never sees or reaches shop billing pages, and
a shop user never sees or reaches the platform console.

### Dependency rules

| Layer        | May import                                    |
| ------------ | --------------------------------------------- |
| `app`        | `features` public surface, `components`, `lib`, `config` |
| `features/x` | `components`, `lib`, `config`, own subfolders, auth public surface for role gating |
| `components` | `lib`, `config`                                |
| `lib`        | `config`                                       |
| `config`     | nothing app-specific                           |

Enforced by review; if a rule needs to bend, move the shared piece down a layer.

## 3. Adding a feature

Example: `features/orders`.

```
features/orders/
  api/orders.api.ts        listOrders(), getOrder(id), createOrder()
  model/order.ts           Order type + zod schema + mapper
  hooks/use-orders.ts      useQuery / useMutation wrappers
  components/order-card.tsx
  pages/orders-page.tsx
  index.ts                 export { OrdersPage }
```

Rules:
- API modules return **domain models**, not raw responses. Map snake_case or
  nested payloads in `model/`.
- Hooks own cache keys. Export them so other features can invalidate by key
  without importing the module internals.
- Pages compose components and hooks; no business logic inline.
- Register the page in `app/router.tsx` and its path in `config/routes.ts`.

Example API module:

```ts
import { env } from "@/config/env"
import { http } from "@/lib/http"
import { mockResponse } from "@/lib/mocks/mock-response"
import type { Order } from "../model/order"

export async function listOrders(): Promise<Order[]> {
  if (env.enableMocks) return mockResponse<Order[]>(fixtures)
  return http.get<Order[]>("/orders")
}
```

Example hook:

```ts
export const orderKeys = {
  all: ["orders"] as const,
  list: () => [...orderKeys.all, "list"] as const,
}

export function useOrders() {
  return useQuery({ queryKey: orderKeys.list(), queryFn: listOrders })
}
```

## 4. Design tokens

`styles/tokens.css` has two layers:

- **Primitives** (`--color-brand-600`, `--text-display`, `--shadow-md`): raw
  Figma values.
- **Semantics** (`--primary`, `--muted-foreground`, `--border`, `--sidebar`):
  what components should actually use, exposed as Tailwind utilities via
  `@theme inline`.

Rules:
- Use a **semantic** utility whenever one exists: `bg-background`,
  `text-muted-foreground`, `border-border`, `bg-primary`.
- Use a **primitive** utility only for brand-specific decoration:
  `bg-brand-600`, `text-brand-700`.
- Never hardcode hex/px in a component for anything reused 2+ times. One-off
  values may stay local, but prefer a token.
- Typography utilities are `text-display`, `text-h1`, `text-h2`, `text-h3`,
  `text-body`, `text-body-medium`, `text-caption`, `text-caption-medium`,
  `text-overline`. Do not invent `text-[43px]`.
- Radius: controls use `rounded-control` (8px), tiles `rounded-tile` (10px),
  cards `rounded-card` (12px), nav rows `rounded-nav` (8px). The login card uses
  the 16px `rounded-2xl` step. The numeric scale (`rounded-sm … rounded-3xl`)
  is derived from `--radius`.
- Dark mode: `.dark` on `<html>`. The sidebar is intentionally dark in both
  themes, so it uses `sidebar-*` tokens (including `sidebar-strong`) rather than
  adaptive `primary-foreground`.
- The values above were extracted from the Figma file
  `b7xBph3kUM6vtpq4LC7YvQ` (Components frame `1:39`, Login frame `2:2`,
  Dashboard frame `2:73`, New Invoice frame `4:378`).
  Change tokens here, never in individual components.

## 5. Responsive strategy

Mobile-first, verified at 320 / 390 / 768 / 1024 / 1440 / 1920.

| Breakpoint | Min width | Typical use                    |
| ---------- | --------- | ------------------------------ |
| base       | 0         | phone portrait                 |
| `xs`       | 480px     | large phone                    |
| `sm`       | 640px     | phone landscape / small tablet |
| `md`       | 768px     | tablet                         |
| `lg`       | 1024px    | laptop                         |
| `xl`       | 1280px    | desktop                        |
| `3xl`      | 1440px    | Figma desktop frames           |
| `2xl`      | 1536px    | large desktop                  |

- Layout width comes from `<Container>` (`content` / `page` / `wide`).
- Vertical rhythm comes from `<Section>`.
- Prefer fluid grid (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3`) over fixed
  widths; use `min-w-0` on flex children that contain text.
- Test with a 320px viewport; no horizontal scroll is acceptable.
- Login: from 1280px the brand panel is a fixed 620px and the form area takes
  the rest (820px at 1440). At 1024–1279px the panel is 45% wide. Below 1024px
  the panel is hidden and the logo sits above a 440px card. The card is
  `p-6` on mobile and `p-10` from `sm`; content taller than a short viewport
  scrolls instead of clipping (the form wrapper uses `m-auto`).
- New Invoice: step 1 shows the full-width line-items card and a Next action
  once a line is added. Step 2 puts the customer card in the left column and the
  summary in a 320px side column from 1280px, widening to the 360px Figma width
  at 1440px (`3xl`). Below 1280px the summary stacks under the customer card.
  The six-column table becomes editable line cards below 768px (`md`).
- Invoice History: nine columns at ≥1280px, a compact seven-column table at
  1024–1279px and invoice cards below 1024px. Its filters wrap to two columns on
  tablets and one on phones.
- Services & Items: the exact six-column catalog table at ≥1280px and card list
  below it; toolbar tabs scroll horizontally on phones while search, status and
  Add stack. The add/edit dialog is capped at `100dvh - 2rem` and scrolls its
  body so footer actions stay visible.
- Manage Shops: at 1440px the platform table is the 1128px Figma frame with a
  44px header, 88px rows and six rows per page. From 1280–1439px the same five
  columns tighten; below 1280px every shop becomes a card with its status and
  actions. The toolbar stacks search, status and Add shop on phones. The
  add/edit dialog caps at `100dvh - 2rem` and scrolls internally.
- Reports: the toolbar wraps the Daily/Monthly control, month picker and Export;
  four KPI cards go from four columns at 1440px (`3xl`) to two at `sm` and one on
  phones. The two summary cards stay side-by-side from `sm` using compact rows
  and switch to the full Figma tables at `3xl`. The chart keeps every column,
  hiding intermediate x-axis labels on phones, so the page has no horizontal
  overflow at 1440, 1280, 1024, 768, 390 or 320px.
- Invoice detail: at 1440px a 768px printable document + 20px gap + 340px side
  column (1128px total), with 28px document section gaps and the exact 238/241/
  220px side cards. Below `xl` the side column stacks under the document; the
  meta grid and line items collapse at `sm`, and the action bar wraps to a 2×2
  button grid on phones. The Record Payment modal is 540px on desktop and caps
  at `100dvh - 2rem` with an internally scrolling body below that.

## 6. Backend integration

### Client transport

- `VITE_API_BASE_URL=/api` by default. Vite proxies `/api` to
  `http://localhost:4000` in development, so requests are same-origin and
  HttpOnly cookies work without cross-site cookie rules.
- `lib/http/client.ts` sends `credentials: "include"`, enforces a timeout and
  normalises failures into `ApiError` (`status === 0` = network).
- On a 401, it makes one shared `/auth/refresh` request and retries the original
  request. Concurrent 401s share the refresh so a rotating refresh cookie is
  never consumed twice.
- Browser sessions use cookies only; no token goes into JS or localStorage.
  `setAccessTokenReader()` is available for future non-browser clients.
- `VITE_ENABLE_MOCKS=true` lets UI work continue before endpoints exist.

### Auth contract

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | public, rate-limited | verify credentials, set cookies |
| POST | `/api/auth/refresh` | refresh cookie | rotate refresh token, set cookies |
| POST | `/api/auth/logout` | refresh cookie | delete session, clear cookies |
| GET | `/api/auth/me` | access cookie | current user |

- `PublicUser` includes `shopId` and `shopName`. A platform administrator is an
  `admin` with `shopId: null`; a shop administrator is an `admin` with a
  `shopId`; shop staff is a `staff` user with a `shopId`.
- `requireShopUser` gates every billing route, so a platform admin cannot read or
  write shop invoices, services, payments or reports. `requirePlatformAdmin`
  gates `/api/shops`, so shop accounts cannot manage tenants.
- Cookies: `pf_access` (HttpOnly, `/`, 15 min) and `pf_refresh` (HttpOnly,
  `/api/auth`, 7 days). `SameSite=Lax` by default; production HTTPS sets
  `Secure`. Cross-site deployments must use `SameSite=None; Secure`.
- Refresh tokens are JWTs with a session id (`sid`) and a unique `jti` per
  rotation. Only a SHA-256 hash is stored in the `authsessions` collection.
  Every refresh rotates the hash; replaying an old token deletes the session.
- The access JWT is verified on each protected request and the user is loaded
  fresh from MongoDB, so deactivation takes effect immediately.
- Login is rate-limited (`LOGIN_RATE_LIMIT_*`). Mutating requests with an
  unknown `Origin` are rejected as CSRF defence-in-depth.
- Seed the platform admin with `npm run seed` (`SEED_ADMIN_*`). `npm run
  migrate:shops` creates the default shop and its admin (`SEED_SHOP_*`) and
  assigns legacy billing data; `npm run seed:demo` does the same plus demo
  invoices. There is no public registration endpoint by design.
- Environment: `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`,
  `ACCESS_TOKEN_TTL_MINUTES`, `REFRESH_TOKEN_TTL_DAYS`, `COOKIE_*`,
  `TRUST_PROXY`.

### Billing contract

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/services` | shop auth | filter, sort and paginate the shop catalog |
| POST | `/api/services` | shop admin | create a service/item |
| PATCH | `/api/services/:id` | shop admin | edit or activate/deactivate an item |
| GET | `/api/invoices` | shop auth | filtered history, counts and summary |
| GET | `/api/invoices/next-number` | shop auth | peek at the next atomic number |
| GET | `/api/invoices/:id` | shop auth | invoice detail with lines and payments |
| GET | `/api/invoices/:id/pdf` | shop auth | download the generated PDF |
| POST | `/api/invoices` | shop admin | issue an immutable invoice |
| POST | `/api/invoices/:id/cancel` | shop admin | cancel an invoice with no payments |
| GET | `/api/payments` | shop auth | list payments (optionally by invoice) |
| POST | `/api/payments` | shop admin | record a payment and update the balance |
| GET | `/api/reports/dashboard` | shop auth | dashboard KPIs, statuses, recents |
| GET | `/api/reports/summary` | shop auth | range totals, daily + five-month series, top items |

- The server recalculates subtotal, discount and grand total from catalog prices;
  the client totals are preview-only.
- Issued invoices store line snapshots (`name`, `description`, category, type,
  qty, unit price, line total), so later catalog edits never rewrite history.
- Invoice numbers are allocated by an atomic counter (`INV-YYYY-NNNN`); invoice
  and payment writes run transactionally where MongoDB supports them.
- Cancellation is rejected once any payment exists. Cancelled invoices remain
  visible in history but are excluded from monetary reports.
- `/api/reports/summary` also returns `daily[].outstanding` and a `monthly[]`
  series for the five months ending with the selected month. A monthly row's
  `received` is money collected during that month, while `outstanding` is the
  balance still open on invoices issued in it.
- Detail responses include `createdByName`, `cancelledByName` and each payment's
  `recordedByName`, resolved from the user records so the activity trail keeps
  the operator names even if the viewer changes.
- PDFs use `server/src/lib/invoice-pdf.ts`, a dependency-free PDF 1.4 writer
  using Helvetica/WinAnsi so no headless browser or native binary is required.

### Plan payment contract

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/plan-payments` | shop auth | submit a plan payment request with a screenshot |
| GET | `/api/plan-payments` | platform admin | filter requests by status and date range |
| GET | `/api/plan-payments/summary` | platform admin | earnings, pending queue and six-month totals |
| GET | `/api/plan-payments/:id/screenshot` | platform admin | stream the private transfer screenshot |
| PATCH | `/api/plan-payments/:id/review` | platform admin | approve/reject and activate the shop plan |

- `GET /api/plan-payments` accepts optional `from`/`to` (`YYYY-MM-DD`) values
  and returns status counts for the same range. `pending` also includes
  in-flight `processing` requests.
- `/summary` accepts the same range and returns approved earnings, the pending
  amount/count, today and this-month earnings, the previous month, all-time
  earnings, a six-month series and a per-plan breakdown. Earnings use the
  request's `createdAt` date, matching the list filter.

### Support contract

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/support/config` | public | welcome copy and topic labels |
| POST | `/api/support/identity` | public, rate-limited | find/create a visitor user by email, store phone and set the chat cookie |
| GET | `/api/support/conversations/current` | optional auth | current thread plus the visitor identity resolved from the cookie |
| POST | `/api/support/conversations` | optional auth | send a first message, or append to an open conversation |
| POST | `/api/support/conversations/current/messages` | optional auth | visitor message; creates the conversation on the first send |
| POST | `/api/support/conversations/current/read` | optional auth | mark the admin's replies read |
| GET | `/api/support/conversations` | platform admin | search, filter and paginate the inbox |
| POST | `/api/support/conversations/for-shop/:shopId` | platform admin | open/create the thread an admin messages a shop owner in |
| GET | `/api/support/unread-count` | platform admin | unread conversations and message counts |
| GET | `/api/support/conversations/:id` | platform admin | thread detail; marks it read |
| POST | `/api/support/conversations/:id/messages` | platform admin | public reply or internal note |
| PATCH | `/api/support/conversations/:id` | platform admin | close or reopen a conversation |
| DELETE | `/api/support/conversations/:id` | platform admin | delete the thread and its messages |

- Visitors are stored in the `users` collection with `role: "visitor"`. Email is
  their identity and phone is optional. A visitor who enters the same email on
  another browser or device resumes their latest conversation.
- Signed-in shop owners and staff use the same widget. Their conversations are
  stored as `account` threads linked to `user`, `shop` and `shopName`, so they
  appear in the platform inbox alongside visitor chats and receive admin replies
  in the same panel. Shop administrators also get a **Chat with admin** sidebar
  entry that opens the widget without leaving the dashboard.
- The platform admin can start a conversation with any shop owner from the
  **Message owner** action in Manage shops. It opens the shop's thread in
  `/admin/support` (creating an empty open thread on first contact and reopening
  a closed one), so the admin can send the first message without waiting for the
  shop to write in.
- An email that already belongs to an `admin` or `staff` account is rejected
  with `EMAIL_IS_ACCOUNT`; they must sign in. A visitor who later signs up for a
  shop has the same user document upgraded to the shop admin, preserving their
  chat history.
- Identity is carried by an `HttpOnly` `pf_chat` cookie (30 days, path
  `/api/support`). Only the SHA-256 hash is stored in
  `supportvisitorsessions`, and the record expires through a TTL index.
- A conversation is created by the visitor's first message, so entering an
  email alone never creates an empty inbox entry. Sending to a closed
  conversation returns `CONVERSATION_CLOSED`; the visitor starts a new one.
- Support email is not used. Admin replies appear in the visitor's widget
  through polling, and no email/reply link is returned or shown in the admin UI.
- `GET /conversations/current` refreshes `lastSeenAt` but does not clear
  `unreadForVisitor`, so a closed chat can still show its launcher badge. The
  client calls `/conversations/current/read` when the thread is visible.
- Responses use polling: 4s for an active visitor thread, 10s for any idle
  thread, 60s while the visitor has no conversation, 10s for the admin inbox
  and 10s for the unread badge. Chat polling continues while the tab is in the
  background and refetches when the window regains focus.
- `/unread-count` returns the number of conversations with unread visitor
  messages (`count`) and the total unread message count (`messages`). The admin
  shell uses `count` for the sidebar badge and `messages` to play the chat
  notification sound. Shop users and visitors play the same sound from
  `unreadForVisitor` in the chat launcher.
- Shop owners reach support from the **Chat with admin** sidebar entry, which
  carries the unread badge. Their floating launcher stays hidden until an admin
  reply arrives, then disappears again once the panel is opened. Shop staff and
  public visitors keep the always-visible launcher.
- `client/public/sounds/message-notification.mp3` backs the chat notification
  sound; `lib/notification-sound.ts` unlocks audio on the first user gesture
  so browsers allow later playback. A 30-day
  inactivity sweep closes stale threads on read paths.
- `platform.whatsappNumber` remains in the database for compatibility but is no
  longer rendered or edited in the UI.

### Shop management contract

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/shops` | platform admin | search, status-filter and paginate shops |
| GET | `/api/shops/overview` | platform admin | shop health and platform-wide billing totals |
| POST | `/api/shops` | platform admin | create a shop and its owner login |
| PATCH | `/api/shops/:id` | platform admin | update shop details or reset the owner login |
| PATCH | `/api/shops/:id/status` | platform admin | activate or deactivate a shop |
| DELETE | `/api/shops/:id` | platform admin | permanently delete a shop and its data |

- Creating a shop creates its `admin` login in the same request; the shop and
  login usernames/emails are unique across the platform.
- Deactivation flips the shop and all of its users inactive and deletes their
  sessions, so an already signed-in user is rejected on the next request.
- Deletion cascades to the shop's users, sessions, invoices, payments and
  services. Invoice numbers remain globally unique and the counter is global, so
  deleting a shop never reuses an `INV-YYYY-NNNN` value.
- `GET /api/shops` returns `all`/`active`/`inactive` counts for the current
  search, plus a page clamped to the available pages.

### Server layers

```
routes/                 URL → controller
  modules/<name>/
    *.routes.ts         endpoint definitions + route-level rate limits
    *.controller.ts     parse/validate input, call service, set cookies/response
    *.service.ts        business rules
    *.schemas.ts        zod request contracts
    *.model.ts          Mongoose models (users, shops, sessions, services,
                        invoices, payments, invoice counter, support threads)
  db/mongoose.ts        connection lifecycle + health status
  lib/api-error.ts      throw ApiError.notFound() etc.
  lib/password.ts       bcrypt hashing + dummy-hash timing guard
  lib/token.ts          JWT signing/verification + refresh hashing
  lib/invoice-pdf.ts    dependency-free PDF writer
  lib/email.ts          nodemailer transport with console fallback
  middlewares/          requireAuth, optionalAuth, requireShopUser,
                        requirePlatformAdmin, requireRole, origin guard, errors
  config/env.ts         validated environment
  scripts/              seed-admin, seed-demo, migrate-shops, dev-db, smoke tests
```

Error response contract (client `ApiError` reads this):

```json
{ "message": "Invalid username or password.", "code": "INVALID_CREDENTIALS" }
```

`GET /api/health` returns `200` only while MongoDB is connected; otherwise it
returns `503` with `status: "degraded"`.

Add a feature: create `modules/<name>/` with the files above, mount its router in
`routes/index.ts`, and mirror the contract in the client's matching
`features/<name>/api` module.

## 7. Conventions

- Files: `kebab-case.tsx`; components: `PascalCase`; hooks: `use-something.ts`.
- One exported component per file (shadcn primitives excepted).
- Props interfaces are named `<Component>Props` and not exported unless reused.
- Absolute imports via `@/`; relative imports only inside the same feature.
- No default exports for components — named exports keep refactors safe.
- Accessibility: semantic landmarks, labelled inputs, visible focus rings,
  keyboard-operable menus/dialogs (Radix handles behaviour).
