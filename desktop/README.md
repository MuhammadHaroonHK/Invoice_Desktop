# PrintFix Desktop

Fully offline Windows and Linux edition of PrintFix. The app bundles the React
client, a local Express API and a SQLite database inside Electron — no internet
connection, accounts or external services are needed.

## What it does

- First launch shows a single **Start 7-day free trial** button (no email or
  name required).
- Next, the owner enters shop name, phone, address and an optional logo. The
  shop is stored locally and can be edited later in **Shop settings**.
- Services/items, invoices, payments, invoice history, dashboard, reports,
  PDF/print and CSV export reuse the existing PrintFix UI and workflows.
- Invoices can be cancelled but never permanently deleted.
- The trial is stored in SQLite plus a checksummed `trial-marker.json` in the
  Electron user-data folder. After 7 days the app locks until a future product
  key/licensing feature is added. Data stays intact on disk.
- PDFs and CSVs use the native Save dialog; Print uses the native system print
  dialog; external links open in the default browser.

## Local data

Everything lives under Electron's `app.getPath("userData")` directory:

| OS      | Location                                        |
| ------- | ----------------------------------------------- |
| Linux   | `~/.config/PrintFix/`                           |
| Windows | `%APPDATA%\PrintFix\`                           |

Inside that folder:

- `printfix.db` — SQLite database (`shops`, `services`, `invoices`, `payments`,
  `meta`, `counters`) using Node's built-in `node:sqlite`.
- `trial-marker.json` — checksummed trial state.

## Development

Prerequisites: Node 22+ (Electron 39 bundles Node 22.22.1 with `node:sqlite`).

```bash
cd desktop
npm install
npm run dev        # builds main process and opens Electron
```

The dev script loads the built client from `client/dist`, so run the client
build once (or use `npm start`, which builds both) before opening the app:

```bash
cd desktop
npm start          # build client + main, then launch Electron
```

## Packaging

```bash
cd desktop

# Linux: AppImage + .deb
npm run package:linux

# Windows: NSIS installer
npm run package:win

# Both (on a machine with Wine for Windows resources, or on Windows)
npm run package
```

Outputs are written to `desktop/release/`:

- Linux: `PrintFix-<version>.AppImage`,
  `printfix-desktop_<version>_amd64.deb`
- Windows: `PrintFix Setup <version>.exe`

The Windows NSIS installer cannot be fully built on a Linux machine without
Wine (the unpacked `win-unpacked/` folder is still produced). Build it on
Windows or install Wine first.

App icons are `build/icon.png` (Linux, 512 px) and `build/icon.ico` (Windows),
generated from `client/public/favicon.svg`.

## Architecture

```
desktop/
  src/main.ts      Electron lifecycle, local HTTP server, save/print/external links
  src/preload.ts   window.printfixDesktop bridge (print, quit, platform)
  src/api.ts       Local Express API + static client + SPA fallback
  src/store.ts     SQLite schema, trial protection, billing/report logic
  src/schemas.ts   Zod request validation
  src/pdf.ts       Invoice PDF writer (embeds local JPEG data-URL logos)
  src/types.ts     Response model types
  scripts/build-client.mjs  Builds client with VITE_API_BASE_URL=/api
```

The local server listens on `127.0.0.1` on a random free port. The renderer
branches on `window.printfixDesktop`: web builds keep the existing online
landing/login/admin flow, while desktop builds strip those routes and use the
local trial onboarding and workspace routes.
