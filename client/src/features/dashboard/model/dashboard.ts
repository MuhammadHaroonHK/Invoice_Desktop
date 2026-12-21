export type DashboardInvoiceStatus =
  | "paid"
  | "partially-paid"
  | "unpaid"
  | "cancelled"

interface DashboardKpi {
  label: string
  value: number
  note: string
}

export interface DashboardInvoice {
  number: string
  customer: string
  date: Date
  amount: number
  /** `null` means the invoice was cancelled and has no collectible balance. */
  balance: number | null
  status: DashboardInvoiceStatus
}

export interface DashboardStatusBreakdown {
  status: DashboardInvoiceStatus
  count: number
}

export interface DashboardData {
  kpis: DashboardKpi[]
  invoices: DashboardInvoice[]
  statusBreakdown: DashboardStatusBreakdown[]
  totalInvoices: number
  monthLongLabel: string
}
