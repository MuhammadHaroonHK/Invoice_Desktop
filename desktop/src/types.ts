export const PAYMENT_METHODS = [
  "cash",
  "card",
  "bank-transfer",
  "easypaisa",
  "jazzcash",
] as const

export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export const SERVICE_CATEGORIES = [
  "Service",
  "Toner Refilling",
  "Service Charges",
  "New Item",
] as const

export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number]

export const SERVICE_TYPES = ["Service", "Refill", "Charge", "Sale"] as const

export type ServiceType = (typeof SERVICE_TYPES)[number]

export const INVOICE_STATUSES = [
  "paid",
  "partially-paid",
  "unpaid",
  "cancelled",
] as const

export type InvoiceStatus = (typeof INVOICE_STATUSES)[number]

export type DiscountMode = "amount" | "percent"

export interface PublicShop {
  id: string
  name: string
  address: string
  phone: string
  logoUrl: string | null
  isActive: boolean
}

export interface PublicService {
  id: string
  name: string
  description: string
  category: ServiceCategory
  type: ServiceType
  unitPrice: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface InvoiceLineSnapshot {
  serviceId: string | null
  name: string
  description: string
  category: ServiceCategory
  type: ServiceType
  qty: number
  unitPrice: number
  lineTotal: number
}

export interface PublicInvoiceSummary {
  id: string
  number: string
  customerName: string
  phoneNumber: string
  issuedAt: string
  lineCount: number
  grandTotal: number
  paidAmount: number
  balance: number
  status: InvoiceStatus
}

export interface PublicPayment {
  id: string
  invoiceId: string
  amount: number
  method: PaymentMethod
  paidAt: string
  note: string
  recordedByName: string
}

export interface PublicInvoiceDetail extends PublicInvoiceSummary {
  shop: {
    id: string
    name: string
    address: string
    phone: string
    logoUrl: string | null
  }
  address: string
  jobReference: string
  lines: Array<{
    name: string
    description: string
    category: ServiceCategory
    type: ServiceType
    qty: number
    unitPrice: number
    lineTotal: number
  }>
  subtotal: number
  discountMode: DiscountMode
  discountValue: number
  discountAmount: number
  notes: string
  payments: PublicPayment[]
  createdByName: string
  cancelledAt: string | null
  cancelledByName: string | null
}

export interface DashboardReport {
  kpis: {
    invoicedToday: number
    invoicesToday: number
    receivedToday: number
    paymentsToday: number
    outstanding: number
    invoicesWithBalance: number
    monthInvoiced: number
    monthInvoiceCount: number
    monthLabel: string
  }
  statusBreakdown: Array<{ status: InvoiceStatus; count: number }>
  recentInvoices: Array<{
    id: string
    number: string
    customerName: string
    issuedAt: string
    grandTotal: number
    balance: number
    status: InvoiceStatus
  }>
}

export interface ReportSummary {
  range: { from: string; to: string }
  totals: {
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
  daily: Array<{
    date: string
    invoiced: number
    received: number
    outstanding: number
    invoiceCount: number
    paymentCount: number
  }>
  monthly: Array<{
    month: string
    invoiced: number
    received: number
    outstanding: number
    invoiceCount: number
    paymentCount: number
  }>
  topItems: Array<{
    name: string
    category: string
    qty: number
    revenue: number
  }>
}

export interface DesktopSession {
  trial: {
    status: "not_started" | "active" | "expired"
    startedAt: string | null
    expiresAt: string | null
    expired: boolean
  }
  shop: PublicShop | null
}
