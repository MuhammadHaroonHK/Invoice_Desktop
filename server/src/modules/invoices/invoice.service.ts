import { Types, type QueryFilter } from "mongoose"

import { ApiError } from "../../lib/api-error.js"
import { UserModel } from "../auth/user.model.js"
import { ServiceModel } from "../services/service.model.js"
import { ShopModel } from "../shops/shop.model.js"
import { PaymentModel, type Payment, type PaymentMethod } from "../payments/payment.model.js"

import {
  formatInvoiceNumber,
  nextInvoiceSequence,
  peekNextInvoiceNumber,
} from "./invoice-number.model.js"
import {
  InvoiceModel,
  type DiscountMode,
  type Invoice,
  type InvoiceLineSnapshot,
  type InvoiceStatus,
} from "./invoice.model.js"
import type {
  CreateInvoiceInput,
  ListInvoicesQuery,
} from "./invoice.schemas.js"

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

export interface PublicInvoiceLine {
  name: string
  description: string
  category: InvoiceLineSnapshot["category"]
  type: InvoiceLineSnapshot["type"]
  qty: number
  unitPrice: number
  lineTotal: number
}

export interface PublicPayment {
  id: string
  invoiceId: string
  amount: number
  method: PaymentMethod
  paidAt: string
  note: string
  /** Display name captured for the audit trail shown on the invoice page. */
  recordedByName: string
}

export interface PublicInvoiceShop {
  id: string
  name: string
  address: string
  phone: string
  logoUrl: string | null
}

export interface PublicInvoiceDetail extends PublicInvoiceSummary {
  shop: PublicInvoiceShop
  address: string
  jobReference: string
  lines: PublicInvoiceLine[]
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

export interface InvoiceListResult {
  items: PublicInvoiceSummary[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  counts: {
    all: number
    paid: number
    "partially-paid": number
    unpaid: number
    cancelled: number
  }
  summary: {
    invoiced: number
    received: number
    outstanding: number
  }
}

type LeanInvoice = Invoice & { _id: Types.ObjectId }
type LeanPayment = Payment & { _id: Types.ObjectId }

const STATUS_FILTERS: InvoiceStatus[] = [
  "paid",
  "partially-paid",
  "unpaid",
  "cancelled",
]

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function dayBoundary(value: string, endOfDay: boolean) {
  const [year, month, day] = value.split("-").map(Number)

  if (!year || !month || !day) {
    throw ApiError.badRequest("Use a valid YYYY-MM-DD date.")
  }

  return endOfDay
    ? new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999))
    : new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0))
}

function buildFilterClauses(query: ListInvoicesQuery): QueryFilter<Invoice>[] {
  const clauses: QueryFilter<Invoice>[] = []

  const terms = query.q?.trim().split(/\s+/).filter(Boolean) ?? []

  if (terms.length > 0) {
    clauses.push({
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
    })
  }

  const issuedAt: Record<string, Date> = {}

  if (query.from) issuedAt.$gte = dayBoundary(query.from, false)
  if (query.to) issuedAt.$lte = dayBoundary(query.to, true)
  if (Object.keys(issuedAt).length > 0) clauses.push({ issuedAt })

  return clauses
}

function withStatus(
  clauses: QueryFilter<Invoice>[],
  status: InvoiceStatus | "all",
): QueryFilter<Invoice> {
  if (status === "all") {
    return clauses.length > 0 ? { $and: clauses } : {}
  }

  return { $and: [...clauses, { status }] }
}

function toPublicSummary(invoice: LeanInvoice): PublicInvoiceSummary {
  return {
    id: invoice._id.toString(),
    number: invoice.number,
    customerName: invoice.customerName,
    phoneNumber: invoice.phoneNumber,
    issuedAt: invoice.issuedAt.toISOString(),
    lineCount: invoice.lines.length,
    grandTotal: invoice.grandTotal,
    paidAmount: invoice.paidAmount,
    balance: invoice.balance,
    status: invoice.status,
  }
}

function toPublicLine(line: InvoiceLineSnapshot): PublicInvoiceLine {
  return {
    name: line.name,
    description: line.description,
    category: line.category,
    type: line.type,
    qty: line.qty,
    unitPrice: line.unitPrice,
    lineTotal: line.lineTotal,
  }
}

interface LeanUser {
  _id: Types.ObjectId
  name: string
}

interface LeanShopBrand {
  _id: Types.ObjectId
  name: string
  address: string
  phone: string
  logoUrl?: string | null
}

/**
 * Resolve the display names used by the invoice activity trail. Payments and
 * cancellations are append-only records, so the name shown must come from the
 * user that performed the action rather than the current viewer.
 */
export async function loadUserNames(
  input: Array<Types.ObjectId | null | undefined>,
): Promise<Map<string, string>> {
  const ids = [
    ...new Set(
      input
        .filter((id): id is Types.ObjectId => id !== null && id !== undefined)
        .map((id) => id.toString()),
    ),
  ]

  if (ids.length === 0) return new Map()

  const users = await UserModel.find({
    _id: { $in: ids.map((id) => new Types.ObjectId(id)) },
  })
    .select("name")
    .lean<LeanUser[]>()

  return new Map(users.map((user) => [user._id.toString(), user.name]))
}

export function mapPaymentToPublic(
  payment: LeanPayment,
  names: Map<string, string> = new Map(),
): PublicPayment {
  return {
    id: payment._id.toString(),
    invoiceId: payment.invoice.toString(),
    amount: payment.amount,
    method: payment.method,
    paidAt: payment.paidAt.toISOString(),
    note: payment.note,
    recordedByName:
      names.get(payment.recordedBy.toString()) ?? "Unknown user",
  }
}

function toPublicDetail(
  invoice: LeanInvoice,
  payments: LeanPayment[],
  names: Map<string, string>,
  shop: PublicInvoiceShop,
): PublicInvoiceDetail {
  return {
    ...toPublicSummary(invoice),
    shop,
    address: invoice.address,
    jobReference: invoice.jobReference,
    lines: invoice.lines.map(toPublicLine),
    subtotal: invoice.subtotal,
    discountMode: invoice.discountMode,
    discountValue: invoice.discountValue,
    discountAmount: invoice.discountAmount,
    notes: invoice.notes,
    payments: payments.map((payment) => mapPaymentToPublic(payment, names)),
    createdByName:
      names.get(invoice.createdBy.toString()) ?? "Unknown user",
    cancelledAt: invoice.cancelledAt ? invoice.cancelledAt.toISOString() : null,
    cancelledByName: invoice.cancelledBy
      ? (names.get(invoice.cancelledBy.toString()) ?? "Unknown user")
      : null,
  }
}

function lookupFilter(value: string, shopId: string): QueryFilter<Invoice> {
  const trimmed = value.trim()
  const shop = new Types.ObjectId(shopId)

  if (Types.ObjectId.isValid(trimmed)) {
    return {
      shop,
      $or: [
        { _id: new Types.ObjectId(trimmed) },
        { number: trimmed.toUpperCase() },
      ],
    }
  }

  return { shop, number: trimmed.toUpperCase() }
}

export async function listInvoices(
  query: ListInvoicesQuery,
  shopId: string,
): Promise<InvoiceListResult> {
  const clauses: QueryFilter<Invoice>[] = [
    { shop: new Types.ObjectId(shopId) },
    ...buildFilterClauses(query),
  ]
  const baseMatch = withStatus(clauses, "all")
  const listFilter = withStatus(clauses, query.status)
  const summaryMatch = withStatus(clauses, "all")

  const total = await InvoiceModel.countDocuments(listFilter)
  const totalPages = Math.max(1, Math.ceil(total / query.pageSize))
  const page = Math.min(Math.max(query.page, 1), totalPages)

  const [documents, countRows, summaryRows] = await Promise.all([
    InvoiceModel.find(listFilter)
      .sort({ issuedAt: -1, sequence: -1 })
      .skip((page - 1) * query.pageSize)
      .limit(query.pageSize)
      .lean<LeanInvoice[]>(),
    InvoiceModel.aggregate<{ _id: InvoiceStatus; count: number }>([
      { $match: baseMatch },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    InvoiceModel.aggregate<{
      invoiced: number
      received: number
      outstanding: number
    }>([
      {
        $match: {
          $and: [
            ...(Array.isArray(summaryMatch.$and) ? summaryMatch.$and : []),
            { status: { $ne: "cancelled" } },
          ],
        },
      },
      {
        $group: {
          _id: null,
          invoiced: { $sum: "$grandTotal" },
          received: { $sum: "$paidAmount" },
          outstanding: { $sum: "$balance" },
        },
      },
    ]),
  ])

  const byStatus = new Map(countRows.map((row) => [row._id, row.count]))
  const summaryRow = summaryRows[0]
  const summary = summaryRow
    ? {
        invoiced: summaryRow.invoiced,
        received: summaryRow.received,
        outstanding: summaryRow.outstanding,
      }
    : {
        invoiced: 0,
        received: 0,
        outstanding: 0,
      }

  return {
    items: documents.map(toPublicSummary),
    page,
    pageSize: query.pageSize,
    total,
    totalPages,
    counts: {
      all: countRows.reduce((sum, row) => sum + row.count, 0),
      paid: byStatus.get("paid") ?? 0,
      "partially-paid": byStatus.get("partially-paid") ?? 0,
      unpaid: byStatus.get("unpaid") ?? 0,
      cancelled: byStatus.get("cancelled") ?? 0,
    },
    summary,
  }
}

export async function getInvoice(
  idOrNumber: string,
  shopId: string,
): Promise<PublicInvoiceDetail> {
  const invoice = await InvoiceModel.findOne(
    lookupFilter(idOrNumber, shopId),
  ).lean<LeanInvoice | null>()

  if (!invoice) {
    throw ApiError.notFound("Invoice not found.")
  }

  const [payments, shop] = await Promise.all([
    PaymentModel.find({
      invoice: invoice._id,
      shop: invoice.shop,
    })
      .sort({ paidAt: 1, createdAt: 1 })
      .lean<LeanPayment[]>(),
    ShopModel.findById(invoice.shop)
      .select("name address phone logoUrl")
      .lean<LeanShopBrand | null>(),
  ])

  if (!shop) {
    throw ApiError.notFound("Shop not found.")
  }

  const names = await loadUserNames([
    invoice.createdBy,
    invoice.cancelledBy,
    ...payments.map((payment) => payment.recordedBy),
  ])

  return toPublicDetail(invoice, payments, names, {
    id: shop._id.toString(),
    name: shop.name,
    address: shop.address,
    phone: shop.phone,
    logoUrl: shop.logoUrl ?? null,
  })
}

async function loadLineSnapshots(
  input: CreateInvoiceInput,
  shopId: string,
): Promise<InvoiceLineSnapshot[]> {
  const serviceIds = input.lines.flatMap((line) =>
    line.serviceId ? [line.serviceId] : [],
  )
  const invalidId = serviceIds.find((id) => !Types.ObjectId.isValid(id))

  if (invalidId) {
    throw ApiError.unprocessable("A selected catalog item is no longer valid.")
  }

  const services =
    serviceIds.length > 0
      ? await ServiceModel.find({
          _id: { $in: serviceIds },
          shop: new Types.ObjectId(shopId),
        }).lean()
      : []

  const serviceMap = new Map(
    services.map((service) => [service._id.toString(), service]),
  )

  return input.lines.map((line, index) => {
    const service = line.serviceId ? serviceMap.get(line.serviceId) : undefined

    if (line.serviceId && !service) {
      throw ApiError.unprocessable(
        `Line ${index + 1}: the selected catalog item no longer exists.`,
      )
    }

    return {
      serviceId: service ? service._id : null,
      name: line.name || service?.name || "Invoice line",
      description: line.description ?? service?.description ?? "",
      category: line.category ?? service?.category ?? "Service",
      type: line.type ?? service?.type ?? "Service",
      qty: line.qty,
      unitPrice: line.unitPrice,
      lineTotal: line.qty * line.unitPrice,
    }
  })
}

export async function createInvoice(
  input: CreateInvoiceInput,
  userId: string,
  shopId: string,
): Promise<PublicInvoiceDetail> {
  const shop = new Types.ObjectId(shopId)
  const lines = await loadLineSnapshots(input, shopId)

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0)
  const requestedDiscount = Math.max(0, input.discountValue)
  const discountAmount =
    input.discountMode === "percent"
      ? Math.round((subtotal * Math.min(requestedDiscount, 100)) / 100)
      : Math.min(requestedDiscount, subtotal)
  const grandTotal = subtotal - discountAmount

  if (input.paymentAmount > grandTotal) {
    throw ApiError.unprocessable(
      "Payment received cannot be greater than the grand total.",
    )
  }

  const issuedAt = input.issuedAt ? new Date(input.issuedAt) : new Date()

  if (Number.isNaN(issuedAt.getTime())) {
    throw ApiError.badRequest("The invoice date is invalid.")
  }

  const sequence = await nextInvoiceSequence()
  const number = formatInvoiceNumber(issuedAt.getUTCFullYear(), sequence)

  const invoice = await InvoiceModel.create({
    shop,
    number,
    sequence,
    customerName: input.customerName,
    phoneNumber: input.phoneNumber,
    address: input.address,
    jobReference: input.jobReference,
    issuedAt,
    status: grandTotal === 0 ? "paid" : "unpaid",
    lines,
    subtotal,
    discountMode: input.discountMode,
    discountValue: input.discountValue,
    discountAmount,
    grandTotal,
    paidAmount: 0,
    balance: grandTotal,
    notes: input.notes,
    createdBy: new Types.ObjectId(userId),
  })

  if (input.paymentAmount > 0) {
    await PaymentModel.create({
      shop,
      invoice: invoice._id,
      amount: input.paymentAmount,
      method: input.paymentMethod,
      paidAt: issuedAt,
      note: "Payment received when the invoice was issued.",
      recordedBy: new Types.ObjectId(userId),
    })

    invoice.paidAmount = input.paymentAmount
    invoice.balance = grandTotal - input.paymentAmount
    invoice.status = invoice.balance === 0 ? "paid" : "partially-paid"
    await invoice.save()
  }

  return getInvoice(number, shopId)
}

export async function cancelInvoice(
  idOrNumber: string,
  userId: string,
  shopId: string,
): Promise<PublicInvoiceDetail> {
  const invoice = await InvoiceModel.findOne(
    lookupFilter(idOrNumber, shopId),
  ).lean<LeanInvoice | null>()

  if (!invoice) {
    throw ApiError.notFound("Invoice not found.")
  }

  if (invoice.status === "cancelled") {
    throw ApiError.conflict("This invoice is already cancelled.")
  }

  if (invoice.paidAmount > 0) {
    throw ApiError.conflict(
      "This invoice has payments recorded. Reverse the payments before cancelling it.",
    )
  }

  const updated = await InvoiceModel.findOneAndUpdate(
    { _id: invoice._id, shop: invoice.shop },
    {
      $set: {
        status: "cancelled",
        balance: 0,
        cancelledAt: new Date(),
        cancelledBy: new Types.ObjectId(userId),
      },
    },
    { new: true },
  ).lean<LeanInvoice | null>()

  if (!updated) {
    throw ApiError.notFound("Invoice not found.")
  }

  return getInvoice(updated.number, shopId)
}

export async function previewInvoiceNumber(): Promise<string> {
  return peekNextInvoiceNumber()
}

export function isInvoiceStatus(value: string): value is InvoiceStatus {
  return (STATUS_FILTERS as string[]).includes(value)
}
