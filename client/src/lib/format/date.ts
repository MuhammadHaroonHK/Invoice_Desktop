/**
 * Short, human date used in the top bar: "Mon, 26 Oct 2026".
 */
export function formatShortDate(value: Date | string | number = new Date()) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value))
}

/**
 * Compact date used in tables: "26 Oct 2026".
 */
export function formatDate(value: Date | string | number = new Date()) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value))
}

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
})

/**
 * Payment timestamps: "26 Oct 2026 · 10:45 AM".
 */
export function formatDateTime(value: Date | string | number = new Date()) {
  return `${formatDate(value)} · ${timeFormatter.format(new Date(value))}`
}

/**
 * Compact activity timestamp: "26 Oct · 10:45 AM".
 */
export function formatActivityDate(value: Date | string | number = new Date()) {
  const date = new Date(value)
  const dayMonth = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
  }).format(date)

  return `${dayMonth} · ${timeFormatter.format(date)}`
}

/**
 * Local `YYYY-MM-DD` value for `<input type="date">`. Building the string from
 * local parts avoids the UTC shift that `toISOString()` introduces.
 */
export function toDateInputValue(value: Date = new Date()) {
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, "0")
  const day = String(value.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

/**
 * Parse a `YYYY-MM-DD` input value as a local date. `new Date("2026-10-26")`
 * treats the value as UTC and can display the previous day west of Greenwich.
 */
export function parseDateInputValue(value: string) {
  const [year, month, day] = value.split("-").map(Number)

  if (!year || !month || !day) return new Date()

  return new Date(year, month - 1, day)
}
