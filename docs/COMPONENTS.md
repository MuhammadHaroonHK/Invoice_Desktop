# Components

Figma source: `b7xBph3kUM6vtpq4LC7YvQ` — Components `1:39`, Login `2:2`,
Dashboard `2:73`, New Invoice `4:378`, Invoice History `6:832`,
Invoice Detail (`06 – Invoice Detail`), the Record Payment modal and the
Manage Shops frame.

Components are presentational and data-agnostic unless noted. Import from the
public path shown; do not duplicate markup inside feature pages.

## Tokens

All values come from `client/src/styles/tokens.css`.

| Purpose | Utility / token |
| --- | --- |
| Brand | `bg-primary` `#2563eb`, `bg-brand-700` hover |
| Canvas | `bg-background` `#f5f7fa` |
| Surface | `bg-card` `#ffffff` |
| Text | `text-foreground` `#0f172a`, `text-muted-foreground` `#475569`, `text-subtle-foreground` `#94a3b8` |
| Borders | `border-border` `#e2e8f0`, `border-border-strong` `#cbd5e1` |
| Sidebar | `bg-sidebar` `#0f172a`, `bg-sidebar-active` `#1e293b`, `text-sidebar-accent` `#60a5fa` |
| Status | `success`, `warning`, `danger`, `neutral` + `-surface` variants |
| Type | `text-display` 28/36 700, `text-h1` 22/30 600, `text-h2` 18/26 600, `text-h3` 15/22 600, `text-body` 14/20 400, `text-body-medium` 14/20 500, `text-caption` 12/16 400, `text-caption-medium` 12/16 500, `text-overline` 11/16 600 |
| Radius | `rounded-control` 8px, `rounded-tile` 10px, `rounded-card` 12px, `rounded-2xl` 16px |
| Layout | `Container` content 768 / page 1200 / wide 1440; settings 1128 |

Use semantic utilities first. Sidebar surfaces are always dark, so use
`sidebar-*` tokens instead of adaptive `primary-foreground`.

## AppLogo

`@/components/shared/app-logo`

| Prop | Default | Notes |
| --- | --- | --- |
| `tone` | `"on-dark"` | `on-dark` for sidebar/login panel, `default` for light surfaces |
| `size` | `"md"` | `md` = 38px tile/20px icon/15px title; `lg` = 44px tile/24px icon/18px title |
| `showTagline` | `true` | Shows “Repair Shop Billing” |
| `className` | — | Applied to the lockup |

## Button

`@/components/ui/button`

- Variants: `primary` (default), `secondary`, `ghost`, `danger`.
- Sizes: `sm` 36px, `md` 40px (default), `lg` 44px, `icon` 40px,
  `icon-sm` 32px.
- `loading` swaps the left icon for a spinner and disables the button.
- `leftIcon` / `rightIcon` accept Lucide icons at the standard 16px size.
- `asChild` lets a router `Link` or other element receive button styling.

```tsx
<Button type="submit" className="w-full" loading={isSubmitting}>
  Sign in
</Button>

<Button variant="secondary" leftIcon={LogOut} onClick={signOut}>
  Sign out
</Button>
```

## Input

`@/components/ui/input` — `forwardRef` wrapper around a native input.

| Prop | Notes |
| --- | --- |
| `label` | 12/16 medium label, wired with `htmlFor` |
| `helperText` | Muted guidance when there is no error |
| `error` | Red message, error border, `aria-invalid` + `aria-describedby` |
| `startAdornment` | Optional leading node, e.g. a calendar icon |
| `endAdornment` | Optional trailing node |
| `className` / `fieldClassName` | Outer stack / visual field |

The field is 40px high with an 8px radius. Focus and error states use a 2px
inset ring so text does not shift. All native input props pass through.

```tsx
<Input
  label="Username"
  autoComplete="username"
  error={errors.identifier?.message}
  {...register("identifier")}
/>
```

## SelectField

`@/components/ui/select-field` — native select with the same 40px field, radius
and inset border as `Input`.

| Prop | Notes |
| --- | --- |
| `label` | 12/16 medium label, wired with `htmlFor` |
| `options` | `{ value, label }[]`, rendered as native options |
| `helperText` / `error` | Same message and error styling as `Input` |
| `className` / `fieldClassName` | Outer stack / visual field |

A transparent native `<select>` sits over the styled value, so keyboard, touch
and platform pickers work without a custom popover. Use it for form selects;
`components/ui/select.tsx` remains available for richer menu needs.

## StatusBadge

`@/components/ui/status-badge`

```tsx
<StatusBadge status="partially-paid" />
```

Statuses: `paid`, `partially-paid`, `unpaid`, `cancelled`, `active`, `inactive`,
`draft`. Each renders a 6px dot and a tinted pill using the status tokens.

## KpiCard

`@/components/ui/kpi-card`

```tsx
<KpiCard label="Outstanding" value="$4,280" note="12 open invoices" icon={Wallet} />
```

| Prop | Notes |
| --- | --- |
| `label` | 12/16 medium |
| `value` | 28/36 bold; pass a string or node |
| `note` | Optional 12/16 muted line |
| `icon` | Optional Lucide icon |
| `className` | Width/grid placement from the parent |

## TopBar

`@/app/layouts/components/top-bar`

| Prop | Notes |
| --- | --- |
| `title` | Page title, 22/30 semibold |
| `subtitle` | Optional 12/16 muted line |
| `searchPlaceholder` | Defaults to invoice/customer search |
| `searchValue` / `onSearchChange` | Controlled search |
| `date` | Preformatted chip text; defaults to today |
| `userInitials` | Avatar initials |
| `titleAs` | `h1` (default), `h2`, `h3` |
| `onMenuClick` | Shows the mobile menu trigger when provided |
| `actions` | Extra controls before the avatar |
| `showSearch` | Defaults to `true`; set `false` on pages without a search |

72px tall with 32px gutters at `lg`. Below `md`, search moves to a second row;
from `md` to `lg` it uses a 260px field so the page title stays readable. The
date chip appears from `xl` up. The sidebar/user menu is not wired into this
component; the host layout owns it.

## Sidebar

`@/app/layouts/components/sidebar`

| Prop | Notes |
| --- | --- |
| `activeItem` | `NavItemKey`, defaults to `dashboard` |
| `items` | Flat fallback, defaults to `mainNav` from `config/navigation.ts` |
| `sections` | Grouped navigation, e.g. Menu + Management for platform admins |
| `user` | `{ name, role, initials }` |
| `onNavigate` | Receives the clicked item; host handles routing |
| `onLogout` | Wired to the bottom user card |

248px wide, `#0f172a`, 16px gutters, 42px rows. Active rows use
`bg-sidebar-active` with a `#60a5fa` icon. The host decides when to show it
versus a mobile drawer.

## SearchInput and UserAvatar

- `@/components/ui/search-input` — 40px muted search field with a 16px search
  icon. Accepts native input props plus `containerClassName` and an optional
  `endAdornment` (used by the catalog combobox).
- `@/components/ui/user-avatar` — initials avatar; `size` `sm` (34px) or `md`
  (40px), `tone` `subtle` or `solid`. Pass `name` when the avatar is standalone
  so it receives an accessible label.

## Shared settings components

`@/components/shared`

- `settings-page-layout` — the 1128px settings page container.
- `settings-page-skeleton` — shared loading placeholder.
- `settings-load-error` — shared query failure card with retry.
- `account-settings-section` and `password-settings-section` — the account and
  password forms shared by shop and platform settings.
- `logo-upload-field` — Cloudinary-backed logo upload control.
- `app-logo`, `container`, `full-page-loader` — reusable app-level components.

## Login page and session

`@/features/auth`

- Route: `/login`; authenticated platform admins land on `/admin`, while shop
  users land on `/dashboard` (the shop dashboard). The public landing page is
  `/`. Requested protected URLs are honored only when the role can access them.
- `AuthProvider` wraps the app and exposes `useAuth()`:
  `user`, `isLoading`, `login`, `logout`, `isLoggingIn`, `isLoggingOut`.
  `user.shopId`/`shopName` distinguish platform and shop accounts.
- The form uses React Hook Form + Zod; server errors render in a `role="alert"`.
- Forgot password opens an administrator-reset dialog (no mail provider is
  configured yet), rather than a dead link.
- Sessions are HttpOnly cookies; the client never reads or stores tokens.
- The HTTP client refreshes the session once on 401 and retries the request.
- Seed the platform administrator with `npm run seed`; local defaults are
  `admin` / `Admin@12345`. `npm run migrate:shops` creates the default shop
  administrator `shop` / `Shop@12345` and assigns legacy billing data.

### Responsive behavior

| Viewport | Login |
| --- | --- |
| 1280px+ | 620px brand panel + 820px form area at 1440; 440×498 card |
| 1024–1279px | 45% brand panel + form column; 440px card |
| < 1024px | Brand panel hidden; compact logo above a 440px card |
| 390 / 320px | Card `p-6`, full width with 16px page gutters |

The layout has no horizontal overflow down to 320px. The brand panel’s checklist
and footer remain visible at `lg` and above; mobile keeps only the essentials.

## App shell

`@/app/layouts/app-shell` — presentational shell chrome.

| Prop | Notes |
| --- | --- |
| `activeItem` | Highlighted `NavItemKey` |
| `title` / `subtitle` | Passed through to `TopBar` |
| `searchPlaceholder` | Optional search hint |
| `searchValue` / `onSearchChange` | Controlled global search |
| `hideSearch` | Hides the top-bar search (used by the platform overview) |
| `children` | Page content below the sticky top bar |

The shell owns the 248px desktop sidebar, the mobile `Sheet` navigation drawer,
the user card and sign-out flow. The sidebar is sticky at `lg`; below that the
drawer closes after a navigation or sign-out. Platform admins see only
**Overview** and **Manage Shops**; shop admins and staff see the billing menu.
The route tree enforces the same split, so a hand-typed URL cannot cross it.

`@/app/layouts/app-shell-layout` — protected route layout. Authenticated pages
are nested under it and provide an `AppShellHandle` route `handle`:

```tsx
{
  index: true,
  element: <DashboardPage />,
  handle: {
    activeItem: "dashboard",
    title: "Dashboard",
    subtitle: (firstName) => `Welcome back, ${firstName}`,
    searchPlaceholder: "Search invoice # or customer…",
  },
}
```

The top-bar search is written to the URL as `?q=` (debounced) so pages can read
it through `useSearchParams`. Navigating to another route clears the query.
Feature pages read the current role only through the `useAuth()` public surface
to gate admin actions; they never import the app shell directly.

## Platform overview and Manage Shops

`@/features/shops` — platform-admin routes `/admin` and `/shops`.

- `AdminOverviewPage` shows four KPI cards (total shops, total earnings, this
  month and pending review), a recent-shops list linking into the filtered shop
  table, and a live payments card with this-month earnings, the review queue,
  all-time earnings and a six-month trend. The top-bar search is hidden.
- `ManageShopsPage` combines the 320px search, 160px status filter and Add shop
  action. `ShopsTable` is the 1128px Figma table at 1440px: 44px header, 88px
  rows and six rows per page. At 1280–1439px the five columns tighten; below
  1280px each shop becomes a card with status and actions.
- Row actions are Message owner (opens that shop's conversation in the support
  inbox so the admin can send the first message), View details, Set plan, Edit
  (label + icon), Activate/Deactivate (icon only, with an undo toast) and Delete
  (icon only). Delete opens a confirmation that names the shop and its cascaded
  billing data.
- `ShopFormDialog` creates a shop and its administrator login together. Editing
  can change the shop details, username/email and optionally reset the password;
  leaving the password blank keeps the current one. The dialog caps at
  `100dvh - 2rem` and scrolls internally.
- `useShops()` reads `GET /api/shops` with server-side search, status and
  pagination; `useShopOverview()` reads `GET /api/shops/overview`. Create,
  update, status and delete mutations invalidate the whole shop cache, so the
  list, footer counts and overview stay in sync.
- The server returns `login` with each shop. A shop without an owner is shown as
  "No login configured" and cannot have its login fields edited.
- These screens are platform-admin only. Shop accounts are redirected to their
  dashboard; platform admins are redirected away from billing pages.

## Plan payments

`@/features/plan-payments` — platform-admin route `/admin/payments`.

- Four KPI cards show earnings for the selected period, today's approved
  earnings, this month's earnings with a month-over-month comparison and the
  pending-review amount. The cards follow the same 1 / 2 / 4-column grid as the
  rest of the app.
- `PaymentFilters` provides quick ranges (this month, last month, last 3/6
  months, this year and all time) plus From/To date fields. Editing a date
  switches to a custom range; the range is validated so the start never passes
  the end.
- Status pills (Pending, Approved, Rejected, All requests) and the list re-query
  with the selected period. Counts and summary figures come from
  `GET /api/plan-payments/summary` and `GET /api/plan-payments` so both stay in
  sync.
- `usePlanPaymentSummary()` is shared with the overview screen, keeping the
  earnings definition in one place. Approving or rejecting a request
  invalidates the payment cache and refreshes both the list and the totals.

## Dashboard

`@/features/dashboard` — Figma node `2:73`.

- KPI values use `KpiCard` in a 1 / 2 / 4-column responsive grid.
- `RecentInvoicesCard` renders a six-column table from `md` up and compact
  invoice cards below `md`, so there is no page-level horizontal scrolling.
- `QuickActionsCard` and `InvoiceStatusCard` stack in the 320px side column at
  `3xl` (1440px), sit side-by-side from `md` to `1399px`, and stack on phones.
- `useDashboardReport()` reads `/api/reports/dashboard`; the API mapper converts
  server values to the card view models. KPI values, status counts and recent
  invoices all refresh from MongoDB.
- The URL-backed (`?q=`) top-bar search filters the recent invoice list by
  invoice number or customer. Services & Items and Reports are implemented as
  their own API-backed screens.

`3xl` is the custom 1440px breakpoint in `styles/tokens.css`, matching the Figma
desktop frame. The dashboard has no horizontal overflow at 1440, 1280, 1024,
768, 640, 390 or 320px.

## Services & Items

`@/features/services` — Figma frame "03 – Services & Items", route `/services`.

- `ServicesToolbar` combines the Figma category tabs (All, Services, Toner
  refilling, New items), local search, status select and the admin-only Add
  button. The top-bar `?q=` search is combined with the local search.
- `ServicesTable` is the six-column Figma table at `xl` and above and a card list
  below `xl`, with status badges and inline Edit/Activate actions. Admin users
  see actions; staff get a read-only catalog.
- `ServiceFormDialog` is shared by Add and Edit. It validates name, category,
  type, unit price, description and active state. It uses React Hook Form
  controllers for the selects and scrolls internally when the viewport is short.
- `useServices()`, `useCreateService()`, `useUpdateService()` and
  `useSetServiceActive()` own cache invalidation for the catalog and any invoice
  catalog reads. Inactive rows remain visible under the default "All statuses"
  filter.

## Invoice History

`@/features/invoice-history` — Figma node `6:832`, route `/invoices`.

- `InvoiceHistoryFilters` combines the card search, inclusive issue-date range,
  payment-status select and Reset/Apply actions. Values are staged locally and
  only applied on submit, matching the Figma Apply filters control.
- `InvoiceStatusTabs` renders the Figma segmented status strip and the
  Invoiced/Received/Outstanding summary. Tabs filter immediately and reset the
  result page.
- `InvoiceHistoryTable` renders nine columns at 1440px. At 1280–1439px it keeps
  all nine with tighter tracks; at 1024–1279px it hides Lines and Paid and shows
  the balance beneath the grand total; below `lg` every invoice becomes a card
  with all totals and View/Download actions.
- `InvoiceHistoryPagination` is the table-card footer: filtered result range,
  sorted-by-newest hint and 32px page controls driven by the server's
  `page`/`totalPages`.
- View or row click opens the dedicated `/invoices/:invoiceNumber` route. The
  legacy `?invoice=<number>` links redirect there, so dashboard and bookmark
  links keep working.
- `useInvoiceHistory()` reads `/api/invoices`; counts and
  Invoiced/Received/Outstanding always reflect the applied search and date range.
  The top-bar `?q=` value is combined with the card search, so both controls
  filter the list.
- Cancelling an invoice with payments is rejected by the API. Staff can inspect
  and download but cannot mutate billing records.

The Figma frame is 1440×1006. The implementation preserves the 24px page top
gutter, 96px filter card, 20px section gaps, 60px rows and 57px footer, and has
no horizontal overflow at 1440, 1280, 1024, 768, 640, 390 or 320px.

## Invoice Detail

`@/features/invoice-history` — route `/invoices/:invoiceNumber`.

- `InvoiceDetailPage` owns the route, action bar and the two dialogs. At 1440px
  the 1128px content row is a 768px document + 20px gap + 340px side column;
  below `xl` the side cards stack under the document.
- `InvoiceDocument` is the printable Figma sheet: shop header, customer/device
  meta, five-column item table, 300px totals stack and notes. At `lg` it keeps
  the 40px/36px padding and 28px section gaps; line items collapse to a
  three-column mobile layout.
- `InvoicePaymentSummary` shows grand total, paid amount, a collection progress
  bar and the live balance. Admins with a balance due get **Record Payment**;
  staff see a read-only note, and paid/cancelled invoices show their final state.
- `InvoicePaymentHistory` is the append-only ledger: amount, method, exact
  timestamp and the operator's reference/note. `InvoiceActivity` derives the
  audit trail from the invoice issue event, payments and cancellation, including
  the creator/recorder/canceller names returned by the API.
- `RecordPaymentDialog` is the 540×661 Figma modal. The amount defaults to the
  full balance, with Full balance / Custom shortcuts, four method tiles
  (Mobile wallet reveals Easypaisa or JazzCash), and a reference/note field. The
  green preview recalculates the after-payment balance; the server stamps the
  timestamp with the authenticated admin and recalculates invoice state.
- `CancelInvoiceDialog` is the admin-only confirmation. It explains that the
  invoice stays in history but can no longer accept payments.
- The action bar mirrors the frame: Back to invoice history, Download PDF,
  Print, Cancel invoice (admin, unpaid) and Record Payment (admin, balance due).
  Print uses the browser print dialog with a print-only stylesheet that hides the
  app chrome and side cards.
- `RecordPaymentDialog` and `CancelInvoiceDialog` share the same React Query
  invalidation, so the detail page, invoice history, dashboard and reports all
  refresh after a mutation.

## New Invoice

`@/features/invoices` — Figma node `4:378`, route `/invoices/new`.

- The builder is a two-step flow. Step 1 is `LineItemsCard`; once a line exists
  a Next action appears, enabled only when every line has a description and a
  valid quantity. Step 2 shows `CustomerDetailsCard` plus
  `InvoiceSummaryCard`, with a Back to services action.
- `CustomerDetailsCard` holds the customer, device/job and invoice metadata.
  The invoice number is read-only and comes from
  `GET /api/invoices/next-number`; the date field keeps the native picker behind
  the Figma-styled field.
- `LineItemsCard` combines the catalog combobox (`ServicePicker`), quick-add
  chips, editable line descriptions/quantities/prices, and the live footer
  subtotal. The active catalog is read from `GET /api/services` through
  `useInvoiceCatalog()` and mapped by `toCatalogItem()`. Custom line appends an
  empty line and focuses its description; the description and optional note use
  placeholders instead of prefilled fixture text.
- `InvoiceSummaryCard` mirrors server pricing rules for immediate feedback:
  valid lines only, amount or percent discount, clamped grand total, optional
  payment and the invalid-line warning. The payment amount cannot exceed the
  grand total, and a live status panel shows the remaining balance, the amount
  received so far or Paid in full. `useInvoiceBuilder()` also clamps the draft
  when a discount or line edit lowers the grand total.
- `useInvoiceBuilder()` owns the local draft and totals; unsaved drafts persist
  in `localStorage`. New invoices start empty rather than with Figma fixture
  customer or line data.
- Issuing validates customer, date and line data, posts to `POST /api/invoices`,
  clears the draft and navigates to `/invoices/:invoiceNumber`. The prefilled
  payment is recorded through the API when present.
- `Preview PDF` explains that the PDF becomes available after issuing; the real
  download is the server-generated PDF in invoice history/detail.
- The server remains authoritative for catalog prices, discounts, totals,
  balance and the atomic invoice number.

At 1440px step 2 preserves the frame geometry: 748px left column + 20px gap +
360px summary, 326px customer card and 576px summary card. Step 1 uses the full
content width for the line-items card. From 1280–1439px the summary narrows to
320px and the table columns tighten; below `xl` the summary stacks under the
customer card. From `md` down the six-column line table becomes editable line
cards. The screen has no horizontal overflow at 1440, 1280, 1024, 768, 640, 390
or 320px.

## Reports

`@/features/reports` — route `/reports`.

- `ReportsPage` keeps `?view=daily|monthly` and `?month=YYYY-MM` in the URL. The
  current month is the default and future months are disabled. Changing either
  control refetches `/api/reports/summary`; the current month stops at today,
  while past months include the whole month.
- `MonthPicker` is the Figma month chip (168px minimum, growing for longer month
  names) with a year stepper and a 12-month grid. Future months are disabled.
- `ReportChart` is a dependency-free grouped bar chart. Bars scale with the
  container, every column is a focusable button, and hovering or focusing a
  column shows invoiced, received, outstanding and payment counts. Daily mode
  plots every day in the selected month; Monthly mode plots the five-month
  window ending with it.
- `DailySummaryCard` shows the last seven days of the selected month and
  `MonthlySummaryCard` shows the five months ending with it plus a total row.
  Both use compact rows below `3xl` and the full Figma tables at `3xl`.
- Four KPI cards show total invoiced, payments received, outstanding balance and
  average invoice for the selected period (the month in Daily mode, the
  five-month window in Monthly mode). Cancelled invoices are excluded.
- `Export` downloads the visible series as a UTF-8 CSV with a BOM. The top-bar
  search (`?q=`) filters the daily and monthly summary rows by their labels.
- The page has no page-level horizontal overflow at 1440, 1280, 1024, 768, 640,
  390 or 320px.
