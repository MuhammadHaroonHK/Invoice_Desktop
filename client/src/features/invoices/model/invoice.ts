export type InvoiceLineKind =
  | "service"
  | "toner-refill"
  | "item"
  | "service-charge"
  | "custom"

export interface InvoiceLine {
  id: string
  description: string
  detail: string
  kind: InvoiceLineKind
  /** Catalog link; null/undefined for custom lines. */
  serviceId?: string | null
  qty: number
  unitPrice: number
  /** Quantities below this value make the line invalid. */
  minQty: number
}

export type DiscountMode = "amount" | "percent"

export interface InvoiceDraft {
  customerName: string
  phoneNumber: string
  address: string
  jobReference: string
  invoiceNumber: string
  /** Local date value in `YYYY-MM-DD` form. */
  invoiceDate: string
  lines: InvoiceLine[]
  discountMode: DiscountMode
  discountValue: number
  paymentAmount: number
  paymentMethod: string
}

export interface InvoiceTotals {
  lineCount: number
  validLineCount: number
  /** 1-based row numbers so the warning can point at the visible table. */
  invalidLineNumbers: number[]
  subtotal: number
  discountAmount: number
  grandTotal: number
  hasInvalidLines: boolean
}

let lineSequence = 0

export function createLineId() {
  lineSequence += 1

  return `invoice-line-${Date.now()}-${lineSequence}`
}

export function isLineValid(line: InvoiceLine) {
  return (
    Number.isFinite(line.qty) &&
    line.qty >= line.minQty &&
    line.qty > 0 &&
    Number.isFinite(line.unitPrice) &&
    line.unitPrice >= 0
  )
}

export function getLineTotal(line: InvoiceLine) {
  if (!isLineValid(line)) return null

  return Math.round(line.qty * line.unitPrice)
}

/**
 * Client-side mirror of the totals that the billing API will recalculate.
 * Percent discounts are rounded to whole rupees and clamped to the subtotal so
 * an invoice can never total below zero.
 */
export function calculateInvoiceTotals(
  lines: InvoiceLine[],
  discountMode: DiscountMode,
  discountValue: number,
): InvoiceTotals {
  const validLines = lines.filter(isLineValid)
  const invalidLineNumbers = lines.flatMap((line, index) =>
    isLineValid(line) ? [] : [index + 1],
  )

  const subtotal = validLines.reduce(
    (sum, line) => sum + (getLineTotal(line) ?? 0),
    0,
  )

  const requestedDiscount = Number.isFinite(discountValue)
    ? Math.max(0, discountValue)
    : 0

  const calculatedDiscount =
    discountMode === "percent"
      ? Math.round((subtotal * requestedDiscount) / 100)
      : Math.round(requestedDiscount)

  const discountAmount = Math.min(calculatedDiscount, subtotal)

  return {
    lineCount: lines.length,
    validLineCount: validLines.length,
    invalidLineNumbers,
    subtotal,
    discountAmount,
    grandTotal: subtotal - discountAmount,
    hasInvalidLines: invalidLineNumbers.length > 0,
  }
}
