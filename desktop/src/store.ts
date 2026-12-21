import { createHash, randomUUID } from "node:crypto"
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs"
import path from "node:path"
import { DatabaseSync } from "node:sqlite"

import { ApiError } from "./errors"
import type {
  CreateInvoiceInput,
  CreatePaymentInput,
  CreateServiceInput,
  DashboardQuery,
  ListInvoicesQuery,
  ListServicesQuery,
  ReportSummaryQuery,
  ShopSetupInput,
  UpdateServiceInput,
  UpdateShopInput,
} from "./schemas"
import type {
  DashboardReport,
  DiscountMode,
  InvoiceLineSnapshot,
  InvoiceStatus,
  PaymentMethod,
  PublicInvoiceDetail,
  PublicInvoiceSummary,
  PublicPayment,
  PublicService,
  PublicShop,
  ReportSummary,
  ServiceCategory,
  ServiceType,
} from "./types"
import {
  INVOICE_STATUSES,
  PAYMENT_METHODS,
  SERVICE_CATEGORIES,
  SERVICE_TYPES,
} from "./types"

const SHOP_ID = "local-shop"
const OWNER_USER_ID = "local-owner"
const TRIAL_MS = 7 * 24 * 60 * 60 * 1000
const MARKER_VERSION = 1
const MARKER_SALT = "printfix-offline-trial-v1"

interface TrialRecord {
  startedAt: number
  expiresAt: number
  lastSeenAt: number
  expired: boolean
}

interface TrialMarker {
  version: number
  startedAt: number
  expiresAt: number
  lastSeenAt: number
  check: string
}

interface ShopRow {
  id: string
  name: string
  address: string
  phone: string
  logo_url: string | null
  created_at: string
  updated_at: string
}

interface ServiceRow {
  id: string
  name: string
  description: string
  category: string
  type: string
  unit_price: number
  is_active: number
  sort_order: number
  created_at: string
  updated_at: string
}

interface InvoiceRow {
  id: string
  number: string
  sequence: number
  customer_name: string
  phone_number: string
  address: string
  job_reference: string
  issued_at: string
  status: string
  lines_json: string
  line_count: number
  subtotal: number
  discount_mode: string
  discount_value: number
  discount_amount: number
  grand_total: number
  paid_amount: number
  balance: number
  notes: string
  created_by_name: string
  cancelled_at: string | null
  cancelled_by_name: string | null
  created_at: string
  updated_at: string
}

interface PaymentRow {
  id: string
  invoice_id: string
  amount: number
  method: string
  paid_at: string
  note: string
  recorded_by_name: string
  created_at: string
}

function nowIso() {
  return new Date().toISOString()
}

function toNumberOrNull(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

function checksum(startedAt: number, expiresAt: number, lastSeenAt: number) {
  return createHash("sha256")
    .update(`${MARKER_SALT}:${startedAt}:${expiresAt}:${lastSeenAt}`)
    .digest("hex")
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, "\\$&")
}

function parseYmd(value: string, label: string) {
  const [year, month, day] = value.split("-").map(Number)

  if (!year || !month || !day) {
    throw ApiError.badRequest(`${label} is not a valid date.`)
  }

  const parsed = new Date(Date.UTC(year, month - 1, day))
  const check = `${parsed.getUTCFullYear()}-${String(
    parsed.getUTCMonth() + 1,
  ).padStart(2, "0")}-${String(parsed.getUTCDate()).padStart(2, "0")}`

  if (check !== value) {
    throw ApiError.badRequest(`${label} is not a valid date.`)
  }

  return parsed
}

function startOfDay(value: Date) {
  return new Date(
    Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()),
  )
}

function addDays(value: Date, days: number) {
  return new Date(value.getTime() + days * 24 * 60 * 60 * 1000)
}

function startOfMonth(value: Date) {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), 1))
}

function addMonths(value: Date, months: number) {
  return new Date(
    Date.UTC(value.getUTCFullYear(), value.getUTCMonth() + months, 1),
  )
}

function dayBoundary(value: string, endOfDay: boolean) {
  const [year, month, day] = value.split("-").map(Number)

  if (!year || !month || !day) {
    throw ApiError.badRequest("Use a valid YYYY-MM-DD date.")
  }

  return endOfDay
    ? new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999)).toISOString()
    : new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0)).toISOString()
}

function parseLines(row: InvoiceRow): InvoiceLineSnapshot[] {
  try {
    const parsed = JSON.parse(row.lines_json) as InvoiceLineSnapshot[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function toShop(row: ShopRow): PublicShop {
  return {
    id: row.id,
    name: row.name,
    address: row.address,
    phone: row.phone,
    logoUrl: row.logo_url ?? null,
    isActive: true,
  }
}

function toService(row: ServiceRow): PublicService {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category as ServiceCategory,
    type: row.type as ServiceType,
    unitPrice: row.unit_price,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function toInvoiceSummary(row: InvoiceRow): PublicInvoiceSummary {
  return {
    id: row.id,
    number: row.number,
    customerName: row.customer_name,
    phoneNumber: row.phone_number,
    issuedAt: row.issued_at,
    lineCount: row.line_count,
    grandTotal: row.grand_total,
    paidAmount: row.paid_amount,
    balance: row.balance,
    status: row.status as InvoiceStatus,
  }
}

function toPayment(row: PaymentRow): PublicPayment {
  return {
    id: row.id,
    invoiceId: row.invoice_id,
    amount: row.amount,
    method: row.method as PaymentMethod,
    paidAt: row.paid_at,
    note: row.note,
    recordedByName: row.recorded_by_name,
  }
}

function platformPricing() {
  return {
    currency: "Rs",
    trialDays: 7,
    monthly: {
      name: "Monthly",
      price: 2500,
      period: "per month",
      description: "Flexible billing for a single repair shop.",
    },
    sixMonths: {
      name: "6 Months",
      price: 12000,
      period: "every 6 months",
      description: "Save more with a six-month plan.",
    },
    oneYear: {
      name: "1 Year",
      price: 20000,
      period: "per year",
      description: "Save more with a full-year plan.",
    },
    oneTime: {
      name: "One-time",
      price: 45000,
      period: "one-time",
      description: "Pay once and use PrintFix for life.",
    },
  }
}

export class DesktopStore {
  private readonly db: DatabaseSync
  private readonly markerPath: string
  private readonly invoiceOwnerName = "Shop owner"

  constructor(dataDir: string) {
    mkdirSync(dataDir, { recursive: true })
    this.markerPath = path.join(dataDir, "trial-marker.json")
    this.db = new DatabaseSync(path.join(dataDir, "printfix.db"))

    this.db.exec("PRAGMA journal_mode = WAL;")
    this.db.exec("PRAGMA foreign_keys = ON;")
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS shops (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        address TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL,
        logo_url TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS services (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL,
        type TEXT NOT NULL,
        unit_price INTEGER NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS invoices (
        id TEXT PRIMARY KEY,
        number TEXT NOT NULL UNIQUE,
        sequence INTEGER NOT NULL UNIQUE,
        customer_name TEXT NOT NULL,
        phone_number TEXT NOT NULL,
        address TEXT NOT NULL DEFAULT '',
        job_reference TEXT NOT NULL DEFAULT '',
        issued_at TEXT NOT NULL,
        status TEXT NOT NULL,
        lines_json TEXT NOT NULL,
        line_count INTEGER NOT NULL,
        subtotal INTEGER NOT NULL,
        discount_mode TEXT NOT NULL,
        discount_value INTEGER NOT NULL,
        discount_amount INTEGER NOT NULL,
        grand_total INTEGER NOT NULL,
        paid_amount INTEGER NOT NULL DEFAULT 0,
        balance INTEGER NOT NULL DEFAULT 0,
        notes TEXT NOT NULL DEFAULT '',
        created_by_name TEXT NOT NULL,
        cancelled_at TEXT,
        cancelled_by_name TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        invoice_id TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
        amount INTEGER NOT NULL,
        method TEXT NOT NULL,
        paid_at TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        recorded_by_name TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS counters (
        name TEXT PRIMARY KEY,
        seq INTEGER NOT NULL DEFAULT 0
      );

      CREATE INDEX IF NOT EXISTS idx_services_name ON services(name);
      CREATE INDEX IF NOT EXISTS idx_invoices_issued_at ON invoices(issued_at);
      CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
      CREATE INDEX IF NOT EXISTS idx_payments_paid_at ON payments(paid_at);
    `)
  }

  close() {
    this.db.close()
  }

  private transaction<T>(fn: () => T): T {
    this.db.exec("BEGIN IMMEDIATE")

    try {
      const result = fn()
      this.db.exec("COMMIT")
      return result
    } catch (error) {
      this.db.exec("ROLLBACK")
      throw error
    }
  }

  private getMeta(key: string) {
    const row = this.db
      .prepare("SELECT value FROM meta WHERE key = ?")
      .get(key) as { value?: string } | undefined
    return row?.value
  }

  private setMeta(key: string, value: string) {
    this.db
      .prepare(
        "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      )
      .run(key, value)
  }

  private readMarker(): TrialMarker | null {
    if (!existsSync(this.markerPath)) return null

    try {
      const parsed = JSON.parse(
        readFileSync(this.markerPath, "utf8"),
      ) as Partial<TrialMarker>

      if (
        parsed.version !== MARKER_VERSION ||
        typeof parsed.startedAt !== "number" ||
        typeof parsed.expiresAt !== "number" ||
        typeof parsed.lastSeenAt !== "number" ||
        typeof parsed.check !== "string"
      ) {
        return null
      }

      if (
        parsed.check !==
        checksum(parsed.startedAt, parsed.expiresAt, parsed.lastSeenAt)
      ) {
        return null
      }

      return parsed as TrialMarker
    } catch {
      return null
    }
  }

  private writeMarker(startedAt: number, expiresAt: number, lastSeenAt: number) {
    const marker: TrialMarker = {
      version: MARKER_VERSION,
      startedAt,
      expiresAt,
      lastSeenAt,
      check: checksum(startedAt, expiresAt, lastSeenAt),
    }
    const tempPath = `${this.markerPath}.tmp`

    writeFileSync(tempPath, JSON.stringify(marker), { mode: 0o600 })
    renameSync(tempPath, this.markerPath)
  }

  private syncTrial(now = Date.now(), persistLastSeen = false): TrialRecord | null {
    const dbStarted = toNumberOrNull(this.getMeta("trial_started_at"))
    const dbExpires = toNumberOrNull(this.getMeta("trial_expires_at"))
    const dbLastSeen = toNumberOrNull(this.getMeta("last_seen_at"))
    const marker = this.readMarker()

    const starts = [dbStarted, marker?.startedAt].filter(
      (value): value is number => typeof value === "number",
    )

    if (starts.length === 0) {
      // No trial exists yet: only an explicit "Start free trial" may create one.
      return null
    }

    const startedAt = Math.min(...starts)
    let expiresAt = startedAt + TRIAL_MS

    for (const candidate of [dbExpires, marker?.expiresAt]) {
      if (typeof candidate === "number" && candidate >= startedAt) {
        expiresAt = Math.min(expiresAt, candidate)
      }
    }

    const storedLastSeen = Math.max(dbLastSeen ?? 0, marker?.lastSeenAt ?? 0)
    const effectiveNow = Math.max(now, storedLastSeen)
    const lastSeenAt = Math.max(now, storedLastSeen)
    const expired = effectiveNow >= expiresAt

    const changed =
      persistLastSeen ||
      dbStarted !== startedAt ||
      dbExpires !== expiresAt ||
      dbLastSeen !== lastSeenAt

    if (changed) {
      this.setMeta("trial_started_at", String(startedAt))
      this.setMeta("trial_expires_at", String(expiresAt))
      this.setMeta("last_seen_at", String(lastSeenAt))
      this.writeMarker(startedAt, expiresAt, lastSeenAt)
    }

    return { startedAt, expiresAt, lastSeenAt, expired }
  }

  private requireActiveTrial() {
    const trial = this.syncTrial(Date.now(), false)

    if (!trial) {
      throw ApiError.forbidden(
        "Start your free trial to use this feature.",
        "TRIAL_NOT_STARTED",
      )
    }

    if (trial.expired) {
      throw ApiError.forbidden(
        "Your 7-day free trial has ended.",
        "TRIAL_EXPIRED",
      )
    }

    return trial
  }

  assertActiveTrial() {
    this.requireActiveTrial()
  }

  getDesktopSession() {
    const trial = this.syncTrial(Date.now(), true)
    const shop = this.getShop()

    if (!trial) {
      return {
        trial: {
          status: "not_started" as const,
          startedAt: null,
          expiresAt: null,
          expired: false,
        },
        shop,
      }
    }

    return {
      trial: {
        status: trial.expired ? ("expired" as const) : ("active" as const),
        startedAt: new Date(trial.startedAt).toISOString(),
        expiresAt: new Date(trial.expiresAt).toISOString(),
        expired: trial.expired,
      },
      shop,
    }
  }

  startTrial() {
    const existing = this.syncTrial(Date.now(), false)

    if (!existing) {
      const now = Date.now()
      const startedAt = now
      const expiresAt = now + TRIAL_MS
      this.setMeta("trial_started_at", String(startedAt))
      this.setMeta("trial_expires_at", String(expiresAt))
      this.setMeta("last_seen_at", String(now))
      this.writeMarker(startedAt, expiresAt, now)
    }

    return this.getDesktopSession()
  }

  getTrialForAuth() {
    const trial = this.syncTrial(Date.now(), true)

    if (!trial) return null

    return {
      startedAt: new Date(trial.startedAt).toISOString(),
      expiresAt: new Date(trial.expiresAt).toISOString(),
      expired: trial.expired,
    }
  }

  getShop(): PublicShop | null {
    const row = this.db
      .prepare("SELECT * FROM shops WHERE id = ?")
      .get(SHOP_ID) as unknown as ShopRow | undefined

    return row ? toShop(row) : null
  }

  private requireShop() {
    const shop = this.getShop()

    if (!shop) {
      throw ApiError.conflict(
        "Finish setting up your shop first.",
        "SHOP_NOT_CONFIGURED",
      )
    }

    return shop
  }

  createShop(input: ShopSetupInput) {
    this.requireActiveTrial()

    if (this.getShop()) {
      throw ApiError.conflict("Shop details are already set up.")
    }

    const now = nowIso()
    const logoUrl = input.logoUrl ?? null

    if (logoUrl && !/^data:image\//.test(logoUrl)) {
      throw ApiError.badRequest(
        "Upload the logo through the app so it is stored locally.",
      )
    }

    this.db
      .prepare(
        `INSERT INTO shops (id, name, address, phone, logo_url, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(SHOP_ID, input.name, input.address, input.phone, logoUrl, now, now)

    return this.requireShop()
  }

  updateShop(input: UpdateShopInput) {
    this.requireActiveTrial()
    const shop = this.requireShop()

    if (input.logoUrl && !/^data:image\//.test(input.logoUrl)) {
      throw ApiError.badRequest(
        "Upload the logo through the app so it is stored locally.",
      )
    }

    const name = input.name ?? shop.name
    const phone = input.phone ?? shop.phone
    const address = input.address ?? shop.address
    const logoUrl =
      input.logoUrl === undefined ? shop.logoUrl : input.logoUrl

    this.db
      .prepare(
        `UPDATE shops
         SET name = ?, phone = ?, address = ?, logo_url = ?, updated_at = ?
         WHERE id = ?`,
      )
      .run(name, phone, address, logoUrl, nowIso(), SHOP_ID)

    return this.requireShop()
  }

  getAuthUser() {
    const trial = this.syncTrial(Date.now(), true)
    const shop = this.getShop()

    if (!shop) return null

    return {
      id: OWNER_USER_ID,
      username: "owner",
      email: "owner@printfix.local",
      name: shop.name,
      role: "admin" as const,
      shopId: shop.id,
      shopName: shop.name,
      plan: "trial" as const,
      planExpiresAt: trial
        ? new Date(trial.expiresAt).toISOString()
        : null,
      trialEndsAt: trial ? new Date(trial.expiresAt).toISOString() : null,
      trialExpired: trial?.expired ?? false,
      lastLoginAt: null,
    }
  }

  // ---------------------------------------------------------------- services

  listServices(input: ListServicesQuery) {
    this.requireActiveTrial()
    this.requireShop()

    const statusWhere =
      input.status === "active"
        ? "is_active = 1"
        : input.status === "inactive"
          ? "is_active = 0"
          : "1 = 1"

    const searchParts: string[] = []
    const searchParams: string[] = []
    const term = input.q?.trim()

    if (term) {
      const pattern = `%${escapeLike(term.toLowerCase())}%`
      searchParts.push(
        "(lower(name) LIKE ? ESCAPE '\\' OR lower(description) LIKE ? ESCAPE '\\' OR lower(category) LIKE ? ESCAPE '\\' OR lower(type) LIKE ? ESCAPE '\\')",
      )
      searchParams.push(pattern, pattern, pattern, pattern)
    }

    const baseWhere = [statusWhere, ...searchParts].join(" AND ")

    const categoryRows = this.db
      .prepare(
        `SELECT category, COUNT(*) AS count FROM services WHERE ${baseWhere} GROUP BY category`,
      )
      .all(...searchParams) as Array<{ category: string; count: number }>

    const groupCategories: ServiceCategory[] | null =
      input.group === "services"
        ? ["Service", "Service Charges"]
        : input.group === "toner"
          ? ["Toner Refilling"]
          : input.group === "items"
            ? ["New Item"]
            : null

    const listWhereParts = [baseWhere]
    const listParams = [...searchParams]

    if (groupCategories) {
      listWhereParts.push(
        `category IN (${groupCategories.map(() => "?").join(", ")})`,
      )
      listParams.push(...groupCategories)
    }

    const listWhere = listWhereParts.join(" AND ")
    const totalRow = this.db
      .prepare(`SELECT COUNT(*) AS count FROM services WHERE ${listWhere}`)
      .get(...listParams) as { count: number }
    const total = totalRow.count
    const totalPages = Math.max(1, Math.ceil(total / input.pageSize))
    const page = Math.min(Math.max(input.page, 1), totalPages)
    const offset = (page - 1) * input.pageSize

    const rows = this.db
      .prepare(
        `SELECT * FROM services WHERE ${listWhere}
         ORDER BY sort_order ASC, name COLLATE NOCASE ASC
         LIMIT ? OFFSET ?`,
      )
      .all(...listParams, input.pageSize, offset) as unknown as ServiceRow[]

    const byCategory = new Map(
      categoryRows.map((row) => [row.category, row.count]),
    )

    return {
      items: rows.map(toService),
      page,
      pageSize: input.pageSize,
      total,
      totalPages,
      counts: {
        all: categoryRows.reduce((sum, row) => sum + row.count, 0),
        services:
          (byCategory.get("Service") ?? 0) +
          (byCategory.get("Service Charges") ?? 0),
        toner: byCategory.get("Toner Refilling") ?? 0,
        items: byCategory.get("New Item") ?? 0,
      },
    }
  }

  private ensureUniqueServiceName(name: string, excludeId?: string) {
    const row = this.db
      .prepare(
        `SELECT id FROM services WHERE lower(name) = lower(?) ${
          excludeId ? "AND id != ?" : ""
        } LIMIT 1`,
      )
      .get(...(excludeId ? [name, excludeId] : [name])) as
      | { id: string }
      | undefined

    if (row) {
      throw ApiError.conflict(
        "A service or item with this name already exists.",
      )
    }
  }

  createService(input: CreateServiceInput) {
    this.requireActiveTrial()
    this.requireShop()
    this.ensureUniqueServiceName(input.name)

    const lastRow = this.db
      .prepare("SELECT MAX(sort_order) AS max_order FROM services")
      .get() as { max_order: number | null }
    const now = nowIso()
    const id = randomUUID()

    this.db
      .prepare(
        `INSERT INTO services
         (id, name, description, category, type, unit_price, is_active, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        input.name,
        input.description,
        input.category,
        input.type,
        input.unitPrice,
        input.isActive ? 1 : 0,
        (lastRow.max_order ?? 0) + 1,
        now,
        now,
      )

    return this.getService(id)
  }

  getService(id: string) {
    const row = this.db
      .prepare("SELECT * FROM services WHERE id = ?")
      .get(id) as unknown as ServiceRow | undefined

    if (!row) {
      throw ApiError.notFound("Service or item not found.")
    }

    return toService(row)
  }

  updateService(id: string, input: UpdateServiceInput) {
    this.requireActiveTrial()
    this.requireShop()
    const existing = this.getService(id)

    if (input.name) {
      this.ensureUniqueServiceName(input.name, id)
    }

    const name = input.name ?? existing.name
    const description = input.description ?? existing.description
    const category = input.category ?? existing.category
    const type = input.type ?? existing.type
    const unitPrice = input.unitPrice ?? existing.unitPrice
    const isActive = input.isActive ?? existing.isActive

    this.db
      .prepare(
        `UPDATE services
         SET name = ?, description = ?, category = ?, type = ?, unit_price = ?, is_active = ?, updated_at = ?
         WHERE id = ?`,
      )
      .run(
        name,
        description,
        category,
        type,
        unitPrice,
        isActive ? 1 : 0,
        nowIso(),
        id,
      )

    return this.getService(id)
  }

  deleteService(id: string) {
    this.requireActiveTrial()
    this.requireShop()
    const existing = this.getService(id)
    this.db.prepare("DELETE FROM services WHERE id = ?").run(id)
    return existing
  }

  // ---------------------------------------------------------------- invoices

  private invoiceSearchWhere(q?: string) {
    const terms = q?.trim().split(/\s+/).filter(Boolean) ?? []
    const parts: string[] = []
    const params: string[] = []

    for (const term of terms) {
      const pattern = `%${escapeLike(term.toLowerCase())}%`
      parts.push(
        "(lower(number) LIKE ? ESCAPE '\\' OR lower(customer_name) LIKE ? ESCAPE '\\' OR lower(phone_number) LIKE ? ESCAPE '\\')",
      )
      params.push(pattern, pattern, pattern)
    }

    return { parts, params }
  }

  listInvoices(input: ListInvoicesQuery) {
    this.requireActiveTrial()
    this.requireShop()

    const baseParts: string[] = ["1 = 1"]
    const baseParams: Array<string | number> = []
    const search = this.invoiceSearchWhere(input.q)

    baseParts.push(...search.parts)
    baseParams.push(...search.params)

    if (input.from) {
      baseParts.push("issued_at >= ?")
      baseParams.push(dayBoundary(input.from, false))
    }

    if (input.to) {
      baseParts.push("issued_at <= ?")
      baseParams.push(dayBoundary(input.to, true))
    }

    const baseWhere = baseParts.join(" AND ")

    const countRows = this.db
      .prepare(
        `SELECT status, COUNT(*) AS count FROM invoices WHERE ${baseWhere} GROUP BY status`,
      )
      .all(...baseParams) as Array<{ status: string; count: number }>
    const byStatus = new Map(countRows.map((row) => [row.status, row.count]))

    const summaryRow = this.db
      .prepare(
        `SELECT
           COALESCE(SUM(grand_total), 0) AS invoiced,
           COALESCE(SUM(paid_amount), 0) AS received,
           COALESCE(SUM(balance), 0) AS outstanding
         FROM invoices WHERE ${baseWhere} AND status != 'cancelled'`,
      )
      .get(...baseParams) as {
      invoiced: number
      received: number
      outstanding: number
    }

    const listParts = [...baseParts]
    const listParams = [...baseParams]

    if (input.status !== "all") {
      listParts.push("status = ?")
      listParams.push(input.status)
    }

    const listWhere = listParts.join(" AND ")
    const totalRow = this.db
      .prepare(`SELECT COUNT(*) AS count FROM invoices WHERE ${listWhere}`)
      .get(...listParams) as { count: number }
    const total = totalRow.count
    const totalPages = Math.max(1, Math.ceil(total / input.pageSize))
    const page = Math.min(Math.max(input.page, 1), totalPages)
    const offset = (page - 1) * input.pageSize

    const rows = this.db
      .prepare(
        `SELECT * FROM invoices WHERE ${listWhere}
         ORDER BY issued_at DESC, sequence DESC
         LIMIT ? OFFSET ?`,
      )
      .all(...listParams, input.pageSize, offset) as unknown as InvoiceRow[]

    return {
      items: rows.map(toInvoiceSummary),
      page,
      pageSize: input.pageSize,
      total,
      totalPages,
      counts: {
        all: countRows.reduce((sum, row) => sum + row.count, 0),
        paid: byStatus.get("paid") ?? 0,
        "partially-paid": byStatus.get("partially-paid") ?? 0,
        unpaid: byStatus.get("unpaid") ?? 0,
        cancelled: byStatus.get("cancelled") ?? 0,
      },
      summary: {
        invoiced: summaryRow.invoiced,
        received: summaryRow.received,
        outstanding: summaryRow.outstanding,
      },
    }
  }

  private findInvoiceRow(idOrNumber: string) {
    const trimmed = idOrNumber.trim()
    const row = this.db
      .prepare(
        "SELECT * FROM invoices WHERE id = ? OR upper(number) = upper(?) LIMIT 1",
      )
      .get(trimmed, trimmed) as unknown as InvoiceRow | undefined

    if (!row) {
      throw ApiError.notFound("Invoice not found.")
    }

    return row
  }

  getInvoiceDetail(idOrNumber: string): PublicInvoiceDetail {
    const row = this.findInvoiceRow(idOrNumber)
    const shop = this.requireShop()
    const paymentRows = this.db
      .prepare(
        "SELECT * FROM payments WHERE invoice_id = ? ORDER BY paid_at ASC, created_at ASC",
      )
      .all(row.id) as unknown as PaymentRow[]

    return {
      ...toInvoiceSummary(row),
      shop: {
        id: shop.id,
        name: shop.name,
        address: shop.address,
        phone: shop.phone,
        logoUrl: shop.logoUrl,
      },
      address: row.address,
      jobReference: row.job_reference,
      lines: parseLines(row).map((line) => ({
        name: line.name,
        description: line.description,
        category: line.category,
        type: line.type,
        qty: line.qty,
        unitPrice: line.unitPrice,
        lineTotal: line.lineTotal,
      })),
      subtotal: row.subtotal,
      discountMode: row.discount_mode as DiscountMode,
      discountValue: row.discount_value,
      discountAmount: row.discount_amount,
      notes: row.notes,
      payments: paymentRows.map(toPayment),
      createdByName: row.created_by_name,
      cancelledAt: row.cancelled_at,
      cancelledByName: row.cancelled_by_name,
    }
  }

  previewInvoiceNumber(issuedAt = new Date()) {
    this.requireActiveTrial()
    this.requireShop()
    const row = this.db
      .prepare("SELECT seq FROM counters WHERE name = 'invoice'")
      .get() as { seq: number } | undefined
    return `INV-${issuedAt.getFullYear()}-${String((row?.seq ?? 0) + 1).padStart(4, "0")}`
  }

  private nextInvoiceSequence() {
    const row = this.db
      .prepare("SELECT seq FROM counters WHERE name = 'invoice'")
      .get() as { seq: number } | undefined
    const seq = (row?.seq ?? 0) + 1

    this.db
      .prepare(
        "INSERT INTO counters (name, seq) VALUES ('invoice', ?) ON CONFLICT(name) DO UPDATE SET seq = excluded.seq",
      )
      .run(seq)

    return seq
  }

  private loadLineSnapshots(input: CreateInvoiceInput): InvoiceLineSnapshot[] {
    return input.lines.map((line, index) => {
      let service: PublicService | null = null

      if (line.serviceId) {
        const serviceRow = this.db
          .prepare("SELECT * FROM services WHERE id = ?")
          .get(line.serviceId) as unknown as ServiceRow | undefined

        if (!serviceRow) {
          throw ApiError.unprocessable(
            `Line ${index + 1}: the selected catalog item no longer exists.`,
          )
        }

        service = toService(serviceRow)
      }

      return {
        serviceId: service?.id ?? null,
        name: line.name || service?.name || "Invoice line",
        description: line.description ?? service?.description ?? "",
        category: line.category ?? service?.category ?? "Service",
        type: line.type ?? service?.type ?? "Service",
        qty: line.qty,
        unitPrice: line.unitPrice,
        lineTotal: line.qty * line.unitPrice,
      }
    })
  }

  createInvoice(input: CreateInvoiceInput) {
    this.requireActiveTrial()
    const shop = this.requireShop()
    const lines = this.loadLineSnapshots(input)
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0)
    const requestedDiscount = Math.max(0, input.discountValue)
    const discountAmount =
      input.discountMode === "percent"
        ? Math.round((subtotal * Math.min(requestedDiscount, 100)) / 100)
        : Math.min(requestedDiscount, subtotal)
    const grandTotal = subtotal - discountAmount

    if (input.paymentAmount > grandTotal) {
      throw ApiError.unprocessable(
        "Payment received cannot be greater than the grand total.",
      )
    }

    const issuedAt = input.issuedAt ? new Date(input.issuedAt) : new Date()

    if (Number.isNaN(issuedAt.getTime())) {
      throw ApiError.badRequest("The invoice date is invalid.")
    }

    const invoiceId = randomUUID()

    this.transaction(() => {
      const sequence = this.nextInvoiceSequence()
      const number = `INV-${issuedAt.getUTCFullYear()}-${String(sequence).padStart(4, "0")}`
      const now = nowIso()
      const issuedIso = issuedAt.toISOString()
      const paidAmount = input.paymentAmount
      const balance = grandTotal - paidAmount
      const status: InvoiceStatus =
        grandTotal === 0 || balance === 0
          ? "paid"
          : paidAmount > 0
            ? "partially-paid"
            : "unpaid"

      this.db
        .prepare(
          `INSERT INTO invoices (
            id, number, sequence, customer_name, phone_number, address, job_reference,
            issued_at, status, lines_json, line_count, subtotal, discount_mode,
            discount_value, discount_amount, grand_total, paid_amount, balance, notes,
            created_by_name, cancelled_at, cancelled_by_name, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?)`,
        )
        .run(
          invoiceId,
          number,
          sequence,
          input.customerName,
          input.phoneNumber,
          input.address,
          input.jobReference,
          issuedIso,
          status,
          JSON.stringify(lines),
          lines.length,
          subtotal,
          input.discountMode,
          input.discountValue,
          discountAmount,
          grandTotal,
          paidAmount,
          balance,
          input.notes,
          shop.name,
          now,
          now,
        )

      if (paidAmount > 0) {
        this.db
          .prepare(
            `INSERT INTO payments
             (id, invoice_id, amount, method, paid_at, note, recorded_by_name, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            randomUUID(),
            invoiceId,
            paidAmount,
            input.paymentMethod,
            issuedIso,
            "Payment received when the invoice was issued.",
            shop.name,
            now,
          )
      }
    })

    return this.getInvoiceDetail(invoiceId)
  }

  cancelInvoice(idOrNumber: string) {
    this.requireActiveTrial()
    const shop = this.requireShop()
    const row = this.findInvoiceRow(idOrNumber)

    if (row.status === "cancelled") {
      throw ApiError.conflict("This invoice is already cancelled.")
    }

    if (row.paid_amount > 0) {
      throw ApiError.conflict(
        "This invoice has payments recorded. Reverse the payments before cancelling it.",
      )
    }

    const now = nowIso()
    this.db
      .prepare(
        "UPDATE invoices SET status = 'cancelled', balance = 0, cancelled_at = ?, cancelled_by_name = ?, updated_at = ? WHERE id = ?",
      )
      .run(now, shop.name, now, row.id)

    return this.getInvoiceDetail(row.number)
  }

  // ---------------------------------------------------------------- payments

  recordPayment(input: CreatePaymentInput) {
    this.requireActiveTrial()
    const shop = this.requireShop()
    const invoice = this.findInvoiceRow(input.invoiceId)

    if (invoice.status === "cancelled") {
      throw ApiError.conflict(
        "Payments cannot be recorded against a cancelled invoice.",
      )
    }

    if (invoice.balance <= 0) {
      throw ApiError.conflict("This invoice is already fully paid.")
    }

    if (input.amount > invoice.balance) {
      throw ApiError.unprocessable(
        "The payment is greater than the outstanding balance.",
      )
    }

    const paidAt = input.paidAt ? new Date(input.paidAt) : new Date()

    if (Number.isNaN(paidAt.getTime())) {
      throw ApiError.badRequest("The payment date is invalid.")
    }

    const paymentId = randomUUID()

    this.transaction(() => {
      const paidAmount = invoice.paid_amount + input.amount
      const balance = invoice.balance - input.amount
      const status: InvoiceStatus = balance === 0 ? "paid" : "partially-paid"
      const now = nowIso()

      this.db
        .prepare(
          "UPDATE invoices SET paid_amount = ?, balance = ?, status = ?, updated_at = ? WHERE id = ?",
        )
        .run(paidAmount, balance, status, now, invoice.id)

      this.db
        .prepare(
          `INSERT INTO payments
           (id, invoice_id, amount, method, paid_at, note, recorded_by_name, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          paymentId,
          invoice.id,
          input.amount,
          input.method,
          paidAt.toISOString(),
          input.note,
          shop.name,
          now,
        )
    })

    const detail = this.getInvoiceDetail(invoice.number)
    const paymentRow = this.db
      .prepare("SELECT * FROM payments WHERE id = ?")
      .get(paymentId) as unknown as PaymentRow

    return {
      payment: toPayment(paymentRow),
      invoice: detail,
    }
  }

  // ---------------------------------------------------------------- reports

  getDashboardReport(input: DashboardQuery): DashboardReport {
    this.requireActiveTrial()
    this.requireShop()

    const anchor = input.date ? parseYmd(input.date, "Today") : new Date()
    const todayStart = startOfDay(anchor)
    const todayEnd = addDays(todayStart, 1)
    const monthStart = startOfMonth(anchor)
    const monthEnd = addMonths(monthStart, 1)

    const scalar = (sql: string, params: Array<string | number>) =>
      this.db.prepare(sql).get(...params) as Record<string, number>

    const today = scalar(
      `SELECT COALESCE(SUM(grand_total), 0) AS invoiced, COUNT(*) AS count
       FROM invoices
       WHERE status != 'cancelled' AND issued_at >= ? AND issued_at < ?`,
      [todayStart.toISOString(), todayEnd.toISOString()],
    )
    const month = scalar(
      `SELECT COALESCE(SUM(grand_total), 0) AS invoiced, COUNT(*) AS count
       FROM invoices
       WHERE status != 'cancelled' AND issued_at >= ? AND issued_at < ?`,
      [monthStart.toISOString(), monthEnd.toISOString()],
    )
    const statusRows = this.db
      .prepare(
        `SELECT status, COUNT(*) AS count FROM invoices
         WHERE issued_at >= ? AND issued_at < ? GROUP BY status`,
      )
      .all(monthStart.toISOString(), monthEnd.toISOString()) as Array<{
      status: string
      count: number
    }>
    const byStatus = new Map(statusRows.map((row) => [row.status, row.count]))
    const outstanding = scalar(
      `SELECT COALESCE(SUM(balance), 0) AS outstanding, COUNT(*) AS count
       FROM invoices WHERE status != 'cancelled' AND balance > 0`,
      [],
    )
    const payments = scalar(
      `SELECT COALESCE(SUM(amount), 0) AS received, COUNT(*) AS count
       FROM payments WHERE paid_at >= ? AND paid_at < ?`,
      [todayStart.toISOString(), todayEnd.toISOString()],
    )

    const search = this.invoiceSearchWhere(input.q)
    const recentWhere = ["1 = 1", ...search.parts].join(" AND ")
    const recentRows = this.db
      .prepare(
        `SELECT * FROM invoices WHERE ${recentWhere}
         ORDER BY issued_at DESC, sequence DESC LIMIT 7`,
      )
      .all(...search.params) as unknown as InvoiceRow[]

    return {
      kpis: {
        invoicedToday: today.invoiced ?? 0,
        invoicesToday: today.count ?? 0,
        receivedToday: payments.received ?? 0,
        paymentsToday: payments.count ?? 0,
        outstanding: outstanding.outstanding ?? 0,
        invoicesWithBalance: outstanding.count ?? 0,
        monthInvoiced: month.invoiced ?? 0,
        monthInvoiceCount: statusRows.reduce((sum, row) => sum + row.count, 0),
        monthLabel: new Intl.DateTimeFormat("en-GB", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        }).format(monthStart),
      },
      statusBreakdown: INVOICE_STATUSES.map((status) => ({
        status,
        count: byStatus.get(status) ?? 0,
      })),
      recentInvoices: recentRows.map((invoice) => ({
        id: invoice.id,
        number: invoice.number,
        customerName: invoice.customer_name,
        issuedAt: invoice.issued_at,
        grandTotal: invoice.grand_total,
        balance: invoice.balance,
        status: invoice.status as InvoiceStatus,
      })),
    }
  }

  getReportSummary(input: ReportSummaryQuery): ReportSummary {
    this.requireActiveTrial()
    this.requireShop()

    const today = startOfDay(new Date())
    const defaultTo = today.toISOString().slice(0, 10)
    const to = parseYmd(input.to ?? defaultTo, "End date")
    const from = parseYmd(
      input.from ?? startOfMonth(to).toISOString().slice(0, 10),
      "Start date",
    )

    if (from.getTime() > to.getTime()) {
      throw ApiError.badRequest(
        "The start date must be on or before the end date.",
      )
    }

    const toEnd = addDays(to, 1)
    const monthlyEnd = addMonths(startOfMonth(to), 1)
    const monthlyStart = addMonths(monthlyEnd, -5)

    const rangeRows = this.db
      .prepare("SELECT * FROM invoices WHERE issued_at >= ? AND issued_at < ?")
      .all(from.toISOString(), toEnd.toISOString()) as unknown as InvoiceRow[]
    const paymentRows = this.db
      .prepare("SELECT * FROM payments WHERE paid_at >= ? AND paid_at < ?")
      .all(from.toISOString(), toEnd.toISOString()) as unknown as PaymentRow[]
    const monthlyInvoiceRows = this.db
      .prepare("SELECT * FROM invoices WHERE issued_at >= ? AND issued_at < ?")
      .all(
        monthlyStart.toISOString(),
        monthlyEnd.toISOString(),
      ) as unknown as InvoiceRow[]
    const monthlyPaymentRows = this.db
      .prepare("SELECT * FROM payments WHERE paid_at >= ? AND paid_at < ?")
      .all(
        monthlyStart.toISOString(),
        monthlyEnd.toISOString(),
      ) as unknown as PaymentRow[]

    const byStatus = new Map<string, number>()

    for (const row of rangeRows) {
      byStatus.set(row.status, (byStatus.get(row.status) ?? 0) + 1)
    }

    const nonCancelled = rangeRows.filter((row) => row.status !== "cancelled")
    const totals = nonCancelled.reduce(
      (acc, row) => ({
        invoiced: acc.invoiced + row.grand_total,
        received: acc.received + row.paid_amount,
        outstanding: acc.outstanding + row.balance,
        invoiceCount: acc.invoiceCount + 1,
      }),
      { invoiced: 0, received: 0, outstanding: 0, invoiceCount: 0 },
    )

    const invoiceByDay = new Map<
      string,
      { invoiced: number; outstanding: number; invoiceCount: number }
    >()
    const paymentByDay = new Map<
      string,
      { received: number; paymentCount: number }
    >()

    for (const row of nonCancelled) {
      const key = row.issued_at.slice(0, 10)
      const current = invoiceByDay.get(key) ?? {
        invoiced: 0,
        outstanding: 0,
        invoiceCount: 0,
      }
      current.invoiced += row.grand_total
      current.outstanding += row.balance
      current.invoiceCount += 1
      invoiceByDay.set(key, current)
    }

    for (const row of paymentRows) {
      const key = row.paid_at.slice(0, 10)
      const current = paymentByDay.get(key) ?? {
        received: 0,
        paymentCount: 0,
      }
      current.received += row.amount
      current.paymentCount += 1
      paymentByDay.set(key, current)
    }

    const invoiceByMonth = new Map<
      string,
      { invoiced: number; outstanding: number; invoiceCount: number }
    >()
    const paymentByMonth = new Map<
      string,
      { received: number; paymentCount: number }
    >()

    for (const row of monthlyInvoiceRows) {
      if (row.status === "cancelled") continue

      const key = row.issued_at.slice(0, 7)
      const current = invoiceByMonth.get(key) ?? {
        invoiced: 0,
        outstanding: 0,
        invoiceCount: 0,
      }
      current.invoiced += row.grand_total
      current.outstanding += row.balance
      current.invoiceCount += 1
      invoiceByMonth.set(key, current)
    }

    for (const row of monthlyPaymentRows) {
      const key = row.paid_at.slice(0, 7)
      const current = paymentByMonth.get(key) ?? {
        received: 0,
        paymentCount: 0,
      }
      current.received += row.amount
      current.paymentCount += 1
      paymentByMonth.set(key, current)
    }

    const dayCount = Math.round(
      (to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000),
    )
    const daily: ReportSummary["daily"] = []

    if (dayCount <= 92) {
      for (let index = 0; index <= dayCount; index += 1) {
        const day = addDays(from, index)
        const key = day.toISOString().slice(0, 10)
        const invoiceRow = invoiceByDay.get(key)
        const paymentRow = paymentByDay.get(key)

        daily.push({
          date: key,
          invoiced: invoiceRow?.invoiced ?? 0,
          outstanding: invoiceRow?.outstanding ?? 0,
          invoiceCount: invoiceRow?.invoiceCount ?? 0,
          received: paymentRow?.received ?? 0,
          paymentCount: paymentRow?.paymentCount ?? 0,
        })
      }
    } else {
      const keys = new Set([
        ...invoiceByDay.keys(),
        ...paymentByDay.keys(),
      ])

      for (const key of [...keys].sort()) {
        const invoiceRow = invoiceByDay.get(key)
        const paymentRow = paymentByDay.get(key)

        daily.push({
          date: key,
          invoiced: invoiceRow?.invoiced ?? 0,
          outstanding: invoiceRow?.outstanding ?? 0,
          invoiceCount: invoiceRow?.invoiceCount ?? 0,
          received: paymentRow?.received ?? 0,
          paymentCount: paymentRow?.paymentCount ?? 0,
        })
      }
    }

    const monthly: ReportSummary["monthly"] = []

    for (let index = 0; index < 5; index += 1) {
      const monthDate = addMonths(monthlyStart, index)
      const key = `${monthDate.getUTCFullYear()}-${String(
        monthDate.getUTCMonth() + 1,
      ).padStart(2, "0")}`
      const invoiceRow = invoiceByMonth.get(key)
      const paymentRow = paymentByMonth.get(key)

      monthly.push({
        month: key,
        invoiced: invoiceRow?.invoiced ?? 0,
        outstanding: invoiceRow?.outstanding ?? 0,
        invoiceCount: invoiceRow?.invoiceCount ?? 0,
        received: paymentRow?.received ?? 0,
        paymentCount: paymentRow?.paymentCount ?? 0,
      })
    }

    const topMap = new Map<
      string,
      { name: string; category: string; qty: number; revenue: number }
    >()

    for (const row of nonCancelled) {
      for (const line of parseLines(row)) {
        const key = `${line.name}\u0000${line.category}`
        const current = topMap.get(key) ?? {
          name: line.name,
          category: line.category,
          qty: 0,
          revenue: 0,
        }
        current.qty += line.qty
        current.revenue += line.lineTotal
        topMap.set(key, current)
      }
    }

    const topItems = [...topMap.values()]
      .sort((left, right) => right.revenue - left.revenue)
      .slice(0, 8)

    const paymentsReceived = paymentRows.reduce(
      (sum, row) => sum + row.amount,
      0,
    )

    return {
      range: {
        from: from.toISOString().slice(0, 10),
        to: to.toISOString().slice(0, 10),
      },
      totals: {
        ...totals,
        paymentsReceived,
        paymentCount: paymentRows.length,
        paidCount: byStatus.get("paid") ?? 0,
        "partially-paid": byStatus.get("partially-paid") ?? 0,
        unpaidCount: byStatus.get("unpaid") ?? 0,
        cancelledCount: byStatus.get("cancelled") ?? 0,
      },
      daily,
      monthly,
      topItems,
    }
  }

  // ---------------------------------------------------------------- branding

  getPlatformBranding() {
    return {
      name: "PrintFix",
      logoUrl: null,
      supportEmail: "",
      supportPhone: "",
      whatsappNumber: "",
      address: "",
      pricing: platformPricing(),
      updatedAt: new Date(0).toISOString(),
    }
  }

}

export const constants = {
  SHOP_ID,
  OWNER_USER_ID,
  SERVICE_CATEGORIES,
  SERVICE_TYPES,
  PAYMENT_METHODS,
}
