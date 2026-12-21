import { toDateInputValue } from "@/lib/format/date"

export type InvoiceHistoryStatus =
  | "paid"
  | "partially-paid"
  | "unpaid"
  | "cancelled"

export type InvoiceStatusFilter = InvoiceHistoryStatus | "all"

export type PaymentMethod =
  | "cash"
  | "card"
  | "bank-transfer"
  | "easypaisa"
  | "jazzcash"

export const paymentMethodOptions: ReadonlyArray<{
  value: PaymentMethod
  label: string
}> = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "bank-transfer", label: "Bank transfer" },
  { value: "easypaisa", label: "Easypaisa" },
  { value: "jazzcash", label: "JazzCash" },
]

export function getPaymentMethodLabel(method: PaymentMethod) {
  return (
    paymentMethodOptions.find((option) => option.value === method)?.label ??
    method
  )
}

export interface InvoiceHistoryRow {
  number: string
  customer: string
  phone: string
  date: Date
  lineCount: number
  grandTotal: number
  paidAmount: number
  /** `null` means the invoice was cancelled and has no collectible balance. */
  balance: number | null
  status: InvoiceHistoryStatus
}

export interface InvoiceDetailLine {
  name: string
  description: string
  category: string
  type: string
  qty: number
  unitPrice: number
  lineTotal: number
}

export interface InvoicePayment {
  id: string
  invoiceId: string
  amount: number
  method: PaymentMethod
  paidAt: Date
  note: string
  recordedByName: string
}

export interface InvoiceShopBranding {
  id: string
  name: string
  address: string
  phone: string
  logoUrl: string | null
}

export interface InvoiceDetail extends InvoiceHistoryRow {
  id: string
  shop: InvoiceShopBranding
  address: string
  jobReference: string
  lines: InvoiceDetailLine[]
  subtotal: number
  discountMode: "percent" | "flat"
  discountValue: number
  discountAmount: number
  notes: string
  payments: InvoicePayment[]
  createdByName: string
  cancelledAt: Date | null
  cancelledByName: string | null
}

export interface InvoiceHistoryFilters {
  search: string
  from: string
  to: string
  status: InvoiceStatusFilter
}

export interface InvoiceHistorySummary {
  invoiced: number
  received: number
  outstanding: number
}

export interface InvoiceHistoryPageResult {
  items: InvoiceHistoryRow[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  counts: Record<InvoiceStatusFilter, number>
  summary: InvoiceHistorySummary
}

/** Figma shows ten invoices per page. */
export const INVOICE_HISTORY_PAGE_SIZE = 10

/** Default range is the current month to date, as in the Figma frame. */
export function buildDefaultInvoiceHistoryFilters(
  anchor = new Date(),
): InvoiceHistoryFilters {
  return {
    search: "",
    from: toDateInputValue(
      new Date(anchor.getFullYear(), anchor.getMonth(), 1),
    ),
    to: toDateInputValue(anchor),
    status: "all",
  }
}
