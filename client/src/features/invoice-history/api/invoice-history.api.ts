import { downloadBlob } from "@/lib/download"
import { http } from "@/lib/http"

import type {
  InvoiceDetail,
  InvoiceDetailLine,
  InvoiceHistoryPageResult,
  InvoiceHistoryRow,
  InvoiceHistoryStatus,
  InvoicePayment,
  InvoiceStatusFilter,
  PaymentMethod,
} from "../model/invoice-history"

interface InvoiceSummaryApi {
  id: string
  number: string
  customerName: string
  phoneNumber: string
  issuedAt: string
  lineCount: number
  grandTotal: number
  paidAmount: number
  balance: number
  status: InvoiceHistoryStatus
}

interface InvoiceDetailApi extends InvoiceSummaryApi {
  shop: {
    id: string
    name: string
    address: string
    phone: string
    logoUrl: string | null
  }
  address: string
  jobReference: string
  lines: InvoiceDetailLine[]
  subtotal: number
  discountMode: "percent" | "flat"
  discountValue: number
  discountAmount: number
  notes: string
  payments: Array<{
    id: string
    invoiceId: string
    amount: number
    method: PaymentMethod
    paidAt: string
    note: string
    recordedByName: string
  }>
  createdByName: string
  cancelledAt: string | null
  cancelledByName: string | null
}

interface InvoiceListApiResponse {
  items: InvoiceSummaryApi[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  counts: Record<InvoiceStatusFilter, number>
  summary: {
    invoiced: number
    received: number
    outstanding: number
  }
}

interface InvoiceDetailResponse {
  invoice: InvoiceDetailApi
}

export interface InvoiceHistoryQuery {
  q?: string
  status: InvoiceStatusFilter
  from?: string
  to?: string
  page: number
  pageSize: number
}

export interface RecordPaymentInput {
  invoiceId: string
  amount: number
  method: PaymentMethod
  paidAt?: string
  note?: string
}

function toRow(invoice: InvoiceSummaryApi): InvoiceHistoryRow {
  return {
    number: invoice.number,
    customer: invoice.customerName,
    phone: invoice.phoneNumber,
    date: new Date(invoice.issuedAt),
    lineCount: invoice.lineCount,
    grandTotal: invoice.grandTotal,
    paidAmount: invoice.paidAmount,
    balance: invoice.status === "cancelled" ? null : invoice.balance,
    status: invoice.status,
  }
}

function toPayment(
  payment: InvoiceDetailApi["payments"][number],
): InvoicePayment {
  return {
    ...payment,
    paidAt: new Date(payment.paidAt),
  }
}

function toDetail(invoice: InvoiceDetailApi): InvoiceDetail {
  return {
    ...toRow(invoice),
    id: invoice.id,
    shop: invoice.shop,
    address: invoice.address,
    jobReference: invoice.jobReference,
    lines: invoice.lines,
    subtotal: invoice.subtotal,
    discountMode: invoice.discountMode,
    discountValue: invoice.discountValue,
    discountAmount: invoice.discountAmount,
    notes: invoice.notes,
    payments: invoice.payments.map(toPayment),
    createdByName: invoice.createdByName,
    cancelledAt: invoice.cancelledAt ? new Date(invoice.cancelledAt) : null,
    cancelledByName: invoice.cancelledByName,
  }
}

export async function fetchInvoiceHistory(
  query: InvoiceHistoryQuery,
): Promise<InvoiceHistoryPageResult> {
  const payload = await http.get<InvoiceListApiResponse>("/invoices", {
    query: {
      q: query.q?.trim() || undefined,
      status: query.status,
      from: query.from || undefined,
      to: query.to || undefined,
      page: query.page,
      pageSize: query.pageSize,
    },
  })

  return {
    items: payload.items.map(toRow),
    page: payload.page,
    pageSize: payload.pageSize,
    total: payload.total,
    totalPages: payload.totalPages,
    counts: payload.counts,
    summary: payload.summary,
  }
}

export async function fetchInvoiceDetail(
  idOrNumber: string,
): Promise<InvoiceDetail> {
  const payload = await http.get<InvoiceDetailResponse>(
    `/invoices/${encodeURIComponent(idOrNumber)}`,
  )

  return toDetail(payload.invoice)
}

export async function recordPaymentRequest(
  input: RecordPaymentInput,
): Promise<InvoiceDetail> {
  const payload = await http.post<InvoiceDetailResponse>("/payments", input)

  return toDetail(payload.invoice)
}

export async function cancelInvoiceRequest(
  idOrNumber: string,
): Promise<InvoiceDetail> {
  const payload = await http.post<InvoiceDetailResponse>(
    `/invoices/${encodeURIComponent(idOrNumber)}/cancel`,
  )

  return toDetail(payload.invoice)
}

export async function downloadInvoicePdfRequest(
  invoiceNumber: string,
): Promise<void> {
  const blob = await http.get<Blob>(
    `/invoices/${encodeURIComponent(invoiceNumber)}/pdf`,
    { responseType: "blob" },
  )

  downloadBlob(blob, `${invoiceNumber}.pdf`)
}
