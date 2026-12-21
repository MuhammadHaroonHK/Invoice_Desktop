import { Types, type QueryFilter } from "mongoose"

import { ApiError } from "../../lib/api-error.js"
import {
  InvoiceModel,
  type Invoice,
  type InvoiceStatus,
} from "../invoices/invoice.model.js"
import { PaymentModel } from "../payments/payment.model.js"

import type {
  DashboardQuery,
  ReportSummaryQuery,
} from "./report.schemas.js"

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
  /**
   * Five months ending with the month that contains `range.to`, oldest first.
   * `received` is money collected during the month; `outstanding` is the
   * balance still open on invoices issued that month.
   */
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

type LeanInvoice = Invoice & { _id: Types.ObjectId }

const STATUS_ORDER: InvoiceStatus[] = [
  "paid",
  "partially-paid",
  "unpaid",
  "cancelled",
]

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function parseDate(value: string, label: string) {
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

function dateKey(value: Date) {
  return value.toISOString().slice(0, 10)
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

function buildSearchFilter(q: string | undefined): QueryFilter<Invoice> {
  const terms = q?.trim().split(/\s+/).filter(Boolean) ?? []

  if (terms.length === 0) return {}

  return {
    $and: terms.map((term) => {
      const pattern = new RegExp(escapeRegex(term), "i")

      return {
        $or: [
          { number: pattern },
          { customerName: pattern },
          { phoneNumber: pattern },
        ],
      }
    }),
  }
}

export async function getDashboardReport(
  input: DashboardQuery,
  shopId: string,
): Promise<DashboardReport> {
  const shop = new Types.ObjectId(shopId)
  const anchor = input.date ? parseDate(input.date, "Today") : new Date()
  const todayStart = startOfDay(anchor)
  const todayEnd = addDays(todayStart, 1)
  const monthStart = startOfMonth(anchor)
  const monthEnd = addMonths(monthStart, 1)

  const todayMatch = {
    shop,
    status: { $ne: "cancelled" as const },
    issuedAt: { $gte: todayStart, $lt: todayEnd },
  }
  const monthMatch = {
    shop,
    status: { $ne: "cancelled" as const },
    issuedAt: { $gte: monthStart, $lt: monthEnd },
  }
  const monthStatusMatch = {
    shop,
    issuedAt: { $gte: monthStart, $lt: monthEnd },
  }

  const [
    todayRows,
    monthRows,
    statusRows,
    outstandingRows,
    paymentRows,
    recentDocuments,
  ] = await Promise.all([
    InvoiceModel.aggregate<{ invoiced: number; count: number }>([
      { $match: todayMatch },
      {
        $group: {
          _id: null,
          invoiced: { $sum: "$grandTotal" },
          count: { $sum: 1 },
        },
      },
    ]),
    InvoiceModel.aggregate<{ invoiced: number; count: number }>([
      { $match: monthMatch },
      {
        $group: {
          _id: null,
          invoiced: { $sum: "$grandTotal" },
          count: { $sum: 1 },
        },
      },
    ]),
    InvoiceModel.aggregate<{ _id: InvoiceStatus; count: number }>([
      { $match: monthStatusMatch },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    InvoiceModel.aggregate<{ outstanding: number; count: number }>([
      {
        $match: {
          shop,
          status: { $ne: "cancelled" as const },
          balance: { $gt: 0 },
        },
      },
      {
        $group: {
          _id: null,
          outstanding: { $sum: "$balance" },
          count: { $sum: 1 },
        },
      },
    ]),
    PaymentModel.aggregate<{ received: number; count: number }>([
      { $match: { shop, paidAt: { $gte: todayStart, $lt: todayEnd } } },
      {
        $group: {
          _id: null,
          received: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
    ]),
    InvoiceModel.find({ shop, ...buildSearchFilter(input.q) })
      .sort({ issuedAt: -1, sequence: -1 })
      .limit(7)
      .lean<LeanInvoice[]>(),
  ])

  const byStatus = new Map(statusRows.map((row) => [row._id, row.count]))
  const today = todayRows[0] ?? { invoiced: 0, count: 0 }
  const month = monthRows[0] ?? { invoiced: 0, count: 0 }
  const outstanding = outstandingRows[0] ?? { outstanding: 0, count: 0 }
  const payments = paymentRows[0] ?? { received: 0, count: 0 }

  return {
    kpis: {
      invoicedToday: today.invoiced,
      invoicesToday: today.count,
      receivedToday: payments.received,
      paymentsToday: payments.count,
      outstanding: outstanding.outstanding,
      invoicesWithBalance: outstanding.count,
      monthInvoiced: month.invoiced,
      monthInvoiceCount: statusRows.reduce((sum, row) => sum + row.count, 0),
      monthLabel: new Intl.DateTimeFormat("en-GB", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(monthStart),
    },
    statusBreakdown: STATUS_ORDER.map((status) => ({
      status,
      count: byStatus.get(status) ?? 0,
    })),
    recentInvoices: recentDocuments.map((invoice) => ({
      id: invoice._id.toString(),
      number: invoice.number,
      customerName: invoice.customerName,
      issuedAt: invoice.issuedAt.toISOString(),
      grandTotal: invoice.grandTotal,
      balance: invoice.balance,
      status: invoice.status,
    })),
  }
}

export async function getReportSummary(
  input: ReportSummaryQuery,
  shopId: string,
): Promise<ReportSummary> {
  const shop = new Types.ObjectId(shopId)
  const today = startOfDay(new Date())
  const defaultTo = dateKey(today)
  const to = parseDate(input.to ?? defaultTo, "End date")
  const from = parseDate(
    input.from ?? dateKey(startOfMonth(to)),
    "Start date",
  )

  if (from.getTime() > to.getTime()) {
    throw ApiError.badRequest("The start date must be on or before the end date.")
  }

  const toEnd = addDays(to, 1)

  // The monthly cards always show five months ending with the selected month,
  // independent of the daily range that drives the main chart.
  const monthlyEnd = addMonths(startOfMonth(to), 1)
  const monthlyStart = addMonths(monthlyEnd, -5)

  const invoiceMatch = {
    shop,
    status: { $ne: "cancelled" as const },
    issuedAt: { $gte: from, $lt: toEnd },
  }
  const monthlyInvoiceMatch = {
    shop,
    status: { $ne: "cancelled" as const },
    issuedAt: { $gte: monthlyStart, $lt: monthlyEnd },
  }

  const [
    totalsRows,
    statusRows,
    dailyInvoiceRows,
    dailyPaymentRows,
    monthlyInvoiceRows,
    monthlyPaymentRows,
    topRows,
  ] = await Promise.all([
      InvoiceModel.aggregate<{
        invoiced: number
        received: number
        outstanding: number
        invoiceCount: number
      }>([
        { $match: invoiceMatch },
        {
          $group: {
            _id: null,
            invoiced: { $sum: "$grandTotal" },
            received: { $sum: "$paidAmount" },
            outstanding: { $sum: "$balance" },
            invoiceCount: { $sum: 1 },
          },
        },
      ]),
      InvoiceModel.aggregate<{ _id: InvoiceStatus; count: number }>([
        { $match: { shop, issuedAt: { $gte: from, $lt: toEnd } } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      InvoiceModel.aggregate<{
        _id: string
        invoiced: number
        outstanding: number
        invoiceCount: number
      }>([
        { $match: invoiceMatch },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$issuedAt",
                timezone: "UTC",
              },
            },
            invoiced: { $sum: "$grandTotal" },
            outstanding: { $sum: "$balance" },
            invoiceCount: { $sum: 1 },
          },
        },
      ]),
      PaymentModel.aggregate<{
        _id: string
        received: number
        paymentCount: number
      }>([
        { $match: { shop, paidAt: { $gte: from, $lt: toEnd } } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$paidAt",
                timezone: "UTC",
              },
            },
            received: { $sum: "$amount" },
            paymentCount: { $sum: 1 },
          },
        },
      ]),
      InvoiceModel.aggregate<{
        _id: string
        invoiced: number
        outstanding: number
        invoiceCount: number
      }>([
        { $match: monthlyInvoiceMatch },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m",
                date: "$issuedAt",
                timezone: "UTC",
              },
            },
            invoiced: { $sum: "$grandTotal" },
            outstanding: { $sum: "$balance" },
            invoiceCount: { $sum: 1 },
          },
        },
      ]),
      PaymentModel.aggregate<{
        _id: string
        received: number
        paymentCount: number
      }>([
        {
          $match: {
            shop,
            paidAt: { $gte: monthlyStart, $lt: monthlyEnd },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m",
                date: "$paidAt",
                timezone: "UTC",
              },
            },
            received: { $sum: "$amount" },
            paymentCount: { $sum: 1 },
          },
        },
      ]),
      InvoiceModel.aggregate<{
        _id: { name: string; category: string }
        qty: number
        revenue: number
      }>([
        { $match: invoiceMatch },
        { $unwind: "$lines" },
        {
          $group: {
            _id: { name: "$lines.name", category: "$lines.category" },
            qty: { $sum: "$lines.qty" },
            revenue: { $sum: "$lines.lineTotal" },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 8 },
      ]),
    ])

  const totalsRow = totalsRows[0]
  const totals = {
    invoiced: totalsRow?.invoiced ?? 0,
    received: totalsRow?.received ?? 0,
    outstanding: totalsRow?.outstanding ?? 0,
    invoiceCount: totalsRow?.invoiceCount ?? 0,
  }
  const byStatus = new Map(statusRows.map((row) => [row._id, row.count]))
  const invoiceByDay = new Map(dailyInvoiceRows.map((row) => [row._id, row]))
  const paymentByDay = new Map(dailyPaymentRows.map((row) => [row._id, row]))
  const invoiceByMonth = new Map(
    monthlyInvoiceRows.map((row) => [row._id, row]),
  )
  const paymentByMonth = new Map(
    monthlyPaymentRows.map((row) => [row._id, row]),
  )

  const dayCount = Math.round(
    (to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000),
  )
  const daily: ReportSummary["daily"] = []

  if (dayCount <= 92) {
    for (let index = 0; index <= dayCount; index += 1) {
      const day = addDays(from, index)
      const key = dateKey(day)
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

  const paymentsReceived = dailyPaymentRows.reduce(
    (sum, row) => sum + row.received,
    0,
  )
  const paymentCount = dailyPaymentRows.reduce(
    (sum, row) => sum + row.paymentCount,
    0,
  )

  return {
    range: { from: dateKey(from), to: dateKey(to) },
    totals: {
      ...totals,
      paymentsReceived,
      paymentCount,
      paidCount: byStatus.get("paid") ?? 0,
      "partially-paid": byStatus.get("partially-paid") ?? 0,
      unpaidCount: byStatus.get("unpaid") ?? 0,
      cancelledCount: byStatus.get("cancelled") ?? 0,
    },
    daily,
    monthly,
    topItems: topRows.map((row) => ({
      name: row._id.name,
      category: row._id.category,
      qty: row.qty,
      revenue: row.revenue,
    })),
  }
}
