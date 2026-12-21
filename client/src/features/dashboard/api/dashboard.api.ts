import { toDateInputValue } from "@/lib/format/date"
import { http } from "@/lib/http"

import type {
  DashboardData,
  DashboardInvoiceStatus,
} from "../model/dashboard"

interface DashboardApiResponse {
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
  statusBreakdown: Array<{
    status: DashboardInvoiceStatus
    count: number
  }>
  recentInvoices: Array<{
    id: string
    number: string
    customerName: string
    issuedAt: string
    grandTotal: number
    balance: number
    status: DashboardInvoiceStatus
  }>
}

function plural(count: number, singular: string, pluralForm = `${singular}s`) {
  return count === 1 ? singular : pluralForm
}

/**
 * Maps the server's billing aggregate onto the dashboard view model. The API
 * remains the source of truth for every figure and every recent invoice.
 */
export async function fetchDashboard(search?: string): Promise<DashboardData> {
  const payload = await http.get<DashboardApiResponse>("/reports/dashboard", {
    query: {
      date: toDateInputValue(new Date()),
      q: search?.trim() || undefined,
    },
  })

  const monthShort =
    payload.kpis.monthLabel.split(" ")[0]?.slice(0, 3) ??
    new Intl.DateTimeFormat("en-GB", { month: "short" }).format(new Date())

  return {
    kpis: [
      {
        label: "Invoiced today",
        value: payload.kpis.invoicedToday,
        note: `${payload.kpis.invoicesToday} ${plural(
          payload.kpis.invoicesToday,
          "invoice",
        )} issued today`,
      },
      {
        label: "Payments received today",
        value: payload.kpis.receivedToday,
        note: `${payload.kpis.paymentsToday} ${plural(
          payload.kpis.paymentsToday,
          "payment",
        )} recorded`,
      },
      {
        label: "Outstanding balance",
        value: payload.kpis.outstanding,
        note: `${payload.kpis.invoicesWithBalance} ${plural(
          payload.kpis.invoicesWithBalance,
          "invoice",
        )} with balance due`,
      },
      {
        label: `This month (${monthShort})`,
        value: payload.kpis.monthInvoiced,
        note: `${payload.kpis.monthInvoiceCount} ${plural(
          payload.kpis.monthInvoiceCount,
          "invoice",
        )} issued`,
      },
    ],
    invoices: payload.recentInvoices.map((invoice) => ({
      number: invoice.number,
      customer: invoice.customerName,
      date: new Date(invoice.issuedAt),
      amount: invoice.grandTotal,
      balance: invoice.status === "cancelled" ? null : invoice.balance,
      status: invoice.status,
    })),
    statusBreakdown: payload.statusBreakdown,
    totalInvoices: payload.statusBreakdown.reduce(
      (sum, row) => sum + row.count,
      0,
    ),
    monthLongLabel: payload.kpis.monthLabel,
  }
}
