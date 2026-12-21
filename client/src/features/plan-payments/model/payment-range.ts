import { toDateInputValue } from "@/lib/format/date"

export type PaymentRangePreset =
  | "this-month"
  | "last-month"
  | "last-3-months"
  | "last-6-months"
  | "this-year"
  | "all-time"
  | "custom"

export interface PaymentRange {
  from: string
  to: string
}

function startOfMonth(year: number, month: number) {
  return new Date(year, month, 1)
}

function endOfMonth(year: number, month: number) {
  return new Date(year, month + 1, 0)
}

/**
 * Resolves a quick preset into local `YYYY-MM-DD` values. `all-time` returns
 * empty strings so the request omits the date range completely.
 */
export function resolvePaymentRange(
  preset: Exclude<PaymentRangePreset, "custom">,
  now: Date = new Date(),
): PaymentRange {
  const year = now.getFullYear()
  const month = now.getMonth()

  switch (preset) {
    case "last-month": {
      const lastMonth = month - 1
      const date = new Date(year, lastMonth, 1)

      return {
        from: toDateInputValue(
          startOfMonth(date.getFullYear(), date.getMonth()),
        ),
        to: toDateInputValue(
          endOfMonth(date.getFullYear(), date.getMonth()),
        ),
      }
    }
    case "last-3-months":
      return {
        from: toDateInputValue(startOfMonth(year, month - 2)),
        to: toDateInputValue(now),
      }
    case "last-6-months":
      return {
        from: toDateInputValue(startOfMonth(year, month - 5)),
        to: toDateInputValue(now),
      }
    case "this-year":
      return {
        from: toDateInputValue(startOfMonth(year, 0)),
        to: toDateInputValue(now),
      }
    case "all-time":
      return { from: "", to: "" }
    case "this-month":
    default:
      return {
        from: toDateInputValue(startOfMonth(year, month)),
        to: toDateInputValue(now),
      }
  }
}

/** Short label for a `YYYY-MM` key, e.g. "Nov". */
export function formatPaymentMonth(month: string) {
  const [year, monthNumber] = month.split("-").map(Number)

  if (!year || !monthNumber) return month

  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthNumber - 1, 1)))
}
