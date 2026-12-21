import { toDateInputValue } from "@/lib/format/date"

export interface ReportRange {
  from: string
  to: string
}

export interface ReportTotals {
  invoiced: number
  received: number
  outstanding: number
  invoiceCount: number
  paymentsReceived: number
  paymentCount: number
  paidCount: number
  "partially-paid": number
  unpaidCount: number
  cancelledCount: number
}

export interface ReportDailyPoint {
  /** `YYYY-MM-DD` as returned by the API. */
  date: string
  invoiced: number
  received: number
  /** Balance still open on invoices issued that day. */
  outstanding: number
  invoiceCount: number
  paymentCount: number
}

export interface ReportMonthPoint {
  /** `YYYY-MM` as returned by the API. */
  month: string
  invoiced: number
  /** Money collected during the month. */
  received: number
  /** Balance still open on invoices issued that month. */
  outstanding: number
  invoiceCount: number
  paymentCount: number
}

export interface ReportTopItem {
  name: string
  category: string
  qty: number
  revenue: number
}

export interface ReportSummary {
  range: ReportRange
  totals: ReportTotals
  daily: ReportDailyPoint[]
  monthly: ReportMonthPoint[]
  topItems: ReportTopItem[]
}

/** The five figures used by the KPI row for the selected period. */
export interface ReportPeriodTotals {
  invoiced: number
  paymentsReceived: number
  outstanding: number
  invoiceCount: number
  paymentCount: number
}

const MONTH_KEY_PATTERN = /^(\d{4})-(\d{2})$/

const monthLongFormatter = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
})

const monthShortFormatter = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
})

const monthNameFormatter = new Intl.DateTimeFormat("en-GB", {
  month: "long",
})

const weekdayFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
})

const DAY_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const

const dayFullFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
})

/** Local `YYYY-MM` key for a date. */
export function monthKeyOf(value: Date = new Date()) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}`
}

/** Parses `YYYY-MM` into a local date on the first of the month. */
export function parseMonthKey(value: string): Date | null {
  const match = MONTH_KEY_PATTERN.exec(value)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  if (month < 1 || month > 12) return null

  return new Date(year, month - 1, 1)
}

export function isMonthKey(value: string) {
  return parseMonthKey(value) !== null
}

/** True when the month is after the current month (future months are disabled). */
export function isFutureMonth(value: string, today: Date = new Date()) {
  return value > monthKeyOf(today)
}

/**
 * Converts a selected month into the API range. The current month stops at
 * today; past months include the whole month.
 */
export function buildMonthRange(
  value: string,
  today: Date = new Date(),
): ReportRange {
  const date = parseMonthKey(value) ?? new Date(today.getFullYear(), today.getMonth(), 1)
  const from = new Date(date.getFullYear(), date.getMonth(), 1)
  const isCurrent = monthKeyOf(from) === monthKeyOf(today)
  const to = isCurrent ? today : new Date(date.getFullYear(), date.getMonth() + 1, 0)

  return { from: toDateInputValue(from), to: toDateInputValue(to) }
}

export function formatMonthLong(value: string) {
  const date = parseMonthKey(value)
  return date ? monthLongFormatter.format(date) : value
}

export function formatMonthShort(value: string) {
  const date = parseMonthKey(value)
  return date ? monthShortFormatter.format(date) : value
}

export function formatDayRow(value: string) {
  const date = new Date(`${value}T12:00:00`)

  return `${weekdayFormatter.format(date)}, ${String(date.getDate()).padStart(
    2,
    "0",
  )} ${DAY_MONTHS[date.getMonth()]}`
}

export function formatDayFull(value: string) {
  return dayFullFormatter.format(new Date(`${value}T12:00:00`))
}

/**
 * "June – October 2026" when the window sits inside one year, otherwise
 * "December 2025 – April 2026".
 */
export function formatMonthWindow(points: ReportMonthPoint[]) {
  if (points.length === 0) return ""

  const first = points[0]!.month
  const last = points[points.length - 1]!.month
  const firstDate = parseMonthKey(first)
  const lastDate = parseMonthKey(last)

  if (!firstDate || !lastDate) return `${first} – ${last}`

  if (firstDate.getFullYear() === lastDate.getFullYear()) {
    return `${monthNameFormatter.format(firstDate)} – ${monthNameFormatter.format(
      lastDate,
    )} ${lastDate.getFullYear()}`
  }

  return `${monthShortFormatter.format(firstDate)} – ${monthShortFormatter.format(
    lastDate,
  )}`
}

export function summarizeMonths(points: ReportMonthPoint[]): ReportPeriodTotals {
  return points.reduce<ReportPeriodTotals>(
    (totals, point) => ({
      invoiced: totals.invoiced + point.invoiced,
      paymentsReceived: totals.paymentsReceived + point.received,
      outstanding: totals.outstanding + point.outstanding,
      invoiceCount: totals.invoiceCount + point.invoiceCount,
      paymentCount: totals.paymentCount + point.paymentCount,
    }),
    {
      invoiced: 0,
      paymentsReceived: 0,
      outstanding: 0,
      invoiceCount: 0,
      paymentCount: 0,
    },
  )
}

export function averageInvoiceValue(totals: ReportPeriodTotals) {
  return totals.invoiceCount > 0
    ? Math.round(totals.invoiced / totals.invoiceCount)
    : 0
}
