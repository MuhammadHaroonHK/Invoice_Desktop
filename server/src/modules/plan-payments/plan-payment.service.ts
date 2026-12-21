import { Types, type QueryFilter } from "mongoose"

import { ApiError } from "../../lib/api-error.js"
import { getPlatformSettings } from "../platform/platform.service.js"
import { activateShopPlan } from "../shops/shop.service.js"
import { ShopModel } from "../shops/shop.model.js"

import {
  PlanPaymentModel,
  type PaidPlanType,
  type PlanPayment,
  type PlanPaymentKey,
  type PlanPaymentStatus,
} from "./plan-payment.model.js"
import type {
  CreatePlanPaymentInput,
  ListPlanPaymentsQuery,
  PlanPaymentSummaryQuery,
  ReviewPlanPaymentInput,
} from "./plan-payment.schemas.js"

const MAX_SCREENSHOT_BYTES = 2.5 * 1024 * 1024

const PLAN_TYPES: Record<PlanPaymentKey, PaidPlanType> = {
  monthly: "monthly",
  sixMonths: "six-months",
  oneYear: "one-year",
  oneTime: "lifetime",
}

export interface PublicPlanPayment {
  id: string
  shopId: string
  shopName: string
  submitterName: string
  submitterEmail: string
  planKey: PlanPaymentKey
  planName: string
  planType: PaidPlanType
  amount: number
  currency: string
  bankName: string
  accountHolderName: string
  accountNumber: string
  iban: string
  transactionReference: string
  status: "pending" | "processing" | "approved" | "rejected"
  reviewedAt: string | null
  createdAt: string
}

export interface PlanPaymentListResult {
  items: PublicPlanPayment[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  counts: {
    all: number
    pending: number
    approved: number
    rejected: number
  }
}

export interface PlanPaymentSummary {
  currency: string
  range: { from: string | null; to: string | null }
  totals: {
    earnings: number
    pendingAmount: number
    pendingCount: number
    approvedCount: number
    rejectedCount: number
    requestCount: number
  }
  todayEarnings: number
  monthEarnings: number
  lastMonthEarnings: number
  allTimeEarnings: number
  monthly: Array<{ month: string; earnings: number; count: number }>
  plans: Array<{
    planKey: PlanPaymentKey
    planName: string
    amount: number
    count: number
  }>
}

const PLAN_KEYS: PlanPaymentKey[] = [
  "monthly",
  "sixMonths",
  "oneYear",
  "oneTime",
]

function requireObjectId(value: string) {
  if (!Types.ObjectId.isValid(value)) {
    throw ApiError.notFound("Payment request not found.")
  }

  return new Types.ObjectId(value)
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

function buildRangeFilter(input: {
  from?: string
  to?: string
}): QueryFilter<PlanPayment> {
  const createdAt: Record<string, Date> = {}

  if (input.from) createdAt.$gte = dayBoundary(input.from, false)
  if (input.to) createdAt.$lte = dayBoundary(input.to, true)

  return Object.keys(createdAt).length > 0 ? { createdAt } : {}
}

function startOfUtcDay(value: Date) {
  return new Date(
    Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()),
  )
}

function startOfUtcMonth(value: Date) {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), 1))
}

function addUtcDays(value: Date, days: number) {
  return new Date(value.getTime() + days * 24 * 60 * 60 * 1000)
}

function addUtcMonths(value: Date, months: number) {
  return new Date(
    Date.UTC(value.getUTCFullYear(), value.getUTCMonth() + months, 1),
  )
}

function monthKey(value: Date) {
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(
    2,
    "0",
  )}`
}

function decodeScreenshot(dataUrl: string) {
  const match =
    /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl)

  if (!match) {
    throw ApiError.badRequest("Choose a PNG, JPEG or WebP screenshot.")
  }

  const mimeType = `image/${match[1]}`
  const bytes = Buffer.from(match[2] ?? "", "base64")

  if (bytes.length === 0 || bytes.length > MAX_SCREENSHOT_BYTES) {
    throw ApiError.unprocessable("The screenshot must be under 2.5 MB.")
  }

  const isValidImage =
    (mimeType === "image/png" &&
      bytes.length >= 8 &&
      bytes.subarray(0, 8).equals(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      )) ||
    (mimeType === "image/jpeg" &&
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff) ||
    (mimeType === "image/webp" &&
      bytes.length >= 12 &&
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP")

  if (!isValidImage) {
    throw ApiError.badRequest("The uploaded file is not a valid image.")
  }

  return { mimeType, bytes }
}

function toPublicPayment(payment: {
  _id: Types.ObjectId
  shopId: Types.ObjectId
  shopName: string
  submitterName: string
  submitterEmail: string
  planKey: PlanPaymentKey
  planName: string
  planType: PaidPlanType
  amount: number
  currency: string
  bankName: string
  accountHolderName: string
  accountNumber: string
  iban: string
  transactionReference: string
  status: "pending" | "processing" | "approved" | "rejected"
  reviewedAt: Date | null
  createdAt: Date
}): PublicPlanPayment {
  return {
    id: payment._id.toString(),
    shopId: payment.shopId.toString(),
    shopName: payment.shopName,
    submitterName: payment.submitterName,
    submitterEmail: payment.submitterEmail,
    planKey: payment.planKey,
    planName: payment.planName,
    planType: payment.planType,
    amount: payment.amount,
    currency: payment.currency,
    bankName: payment.bankName,
    accountHolderName: payment.accountHolderName,
    accountNumber: payment.accountNumber,
    iban: payment.iban,
    transactionReference: payment.transactionReference,
    status: payment.status,
    reviewedAt: payment.reviewedAt?.toISOString() ?? null,
    createdAt: payment.createdAt.toISOString(),
  }
}

export async function createPlanPayment(
  input: CreatePlanPaymentInput,
  shopId: string,
  user: { id: string; name: string; email: string },
): Promise<PublicPlanPayment> {
  const screenshot = decodeScreenshot(input.screenshotDataUrl)
  const [shop, platform] = await Promise.all([
    ShopModel.findById(requireObjectId(shopId)).select("name"),
    getPlatformSettings(),
  ])

  if (!shop) throw ApiError.notFound("Shop not found.")

  const plan = platform.pricing[input.planKey]
  const payment = await PlanPaymentModel.create({
    shopId: shop._id,
    shopName: shop.name,
    submittedBy: requireObjectId(user.id),
    submitterName: user.name,
    submitterEmail: user.email,
    planKey: input.planKey,
    planName: plan.name,
    planType: PLAN_TYPES[input.planKey],
    amount: plan.price,
    currency: platform.pricing.currency,
    bankName: input.bankName,
    accountHolderName: input.accountHolderName,
    accountNumber: input.accountNumber,
    iban: input.iban,
    transactionReference: input.transactionReference,
    screenshotDataUrl: input.screenshotDataUrl,
    screenshotMimeType: screenshot.mimeType,
    status: "pending",
  })

  return toPublicPayment(payment)
}

export async function listPlanPayments(
  input: ListPlanPaymentsQuery,
): Promise<PlanPaymentListResult> {
  const statusFilter: QueryFilter<PlanPayment> =
    input.status === "all"
      ? {}
      : input.status === "pending"
        ? { status: { $in: ["pending", "processing"] } }
        : { status: input.status }
  const rangeFilter = buildRangeFilter(input)
  const filter: QueryFilter<PlanPayment> = { ...statusFilter, ...rangeFilter }
  const [count, statusRows] = await Promise.all([
    PlanPaymentModel.countDocuments(filter),
    PlanPaymentModel.aggregate<{ _id: PlanPaymentStatus; count: number }>([
      { $match: rangeFilter },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ])

  const totalPages = Math.max(1, Math.ceil(count / input.pageSize))
  const page = Math.min(input.page, totalPages)
  const documents = await PlanPaymentModel.find(filter)
    .select("-screenshotDataUrl -screenshotMimeType")
    .sort({ createdAt: -1 })
    .skip((page - 1) * input.pageSize)
    .limit(input.pageSize)
    .lean()

  const byStatus = new Map(
    statusRows.map((row) => [row._id, row.count] as const),
  )
  const pendingCount =
    (byStatus.get("pending") ?? 0) + (byStatus.get("processing") ?? 0)
  const approvedCount = byStatus.get("approved") ?? 0
  const rejectedCount = byStatus.get("rejected") ?? 0

  return {
    items: documents.map((payment) =>
      toPublicPayment(payment as Parameters<typeof toPublicPayment>[0]),
    ),
    page,
    pageSize: input.pageSize,
    total: count,
    totalPages,
    counts: {
      all: pendingCount + approvedCount + rejectedCount,
      pending: pendingCount,
      approved: approvedCount,
      rejected: rejectedCount,
    },
  }
}

export async function getPlanPaymentSummary(
  input: PlanPaymentSummaryQuery,
): Promise<PlanPaymentSummary> {
  const now = new Date()
  const todayStart = startOfUtcDay(now)
  const todayEnd = addUtcDays(todayStart, 1)
  const monthStart = startOfUtcMonth(now)
  const monthEnd = addUtcMonths(monthStart, 1)
  const lastMonthStart = addUtcMonths(monthStart, -1)
  const monthlyStart = addUtcMonths(monthEnd, -6)
  const rangeFilter = buildRangeFilter(input)

  const [platform, rangeRows, todayRows, monthRows, lastMonthRows, allTimeRows, monthlyRows, planRows] =
    await Promise.all([
      getPlatformSettings(),
      PlanPaymentModel.aggregate<{
        _id: PlanPaymentStatus
        amount: number
        count: number
      }>([
        { $match: rangeFilter },
        {
          $group: {
            _id: "$status",
            amount: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
      ]),
      PlanPaymentModel.aggregate<{ amount: number }>([
        {
          $match: {
            status: "approved",
            createdAt: { $gte: todayStart, $lt: todayEnd },
          },
        },
        { $group: { _id: null, amount: { $sum: "$amount" } } },
      ]),
      PlanPaymentModel.aggregate<{ amount: number }>([
        {
          $match: {
            status: "approved",
            createdAt: { $gte: monthStart, $lt: monthEnd },
          },
        },
        { $group: { _id: null, amount: { $sum: "$amount" } } },
      ]),
      PlanPaymentModel.aggregate<{ amount: number }>([
        {
          $match: {
            status: "approved",
            createdAt: { $gte: lastMonthStart, $lt: monthStart },
          },
        },
        { $group: { _id: null, amount: { $sum: "$amount" } } },
      ]),
      PlanPaymentModel.aggregate<{ amount: number }>([
        { $match: { status: "approved" } },
        { $group: { _id: null, amount: { $sum: "$amount" } } },
      ]),
      PlanPaymentModel.aggregate<{
        _id: string
        amount: number
        count: number
      }>([
        {
          $match: {
            status: "approved",
            createdAt: { $gte: monthlyStart, $lt: monthEnd },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m",
                date: "$createdAt",
                timezone: "UTC",
              },
            },
            amount: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
      ]),
      PlanPaymentModel.aggregate<{
        _id: PlanPaymentKey
        planName: string
        amount: number
        count: number
      }>([
        { $match: { status: "approved", ...rangeFilter } },
        {
          $group: {
            _id: "$planKey",
            planName: { $first: "$planName" },
            amount: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
      ]),
    ])

  const byStatus = new Map(rangeRows.map((row) => [row._id, row] as const))
  const approvedRow = byStatus.get("approved")
  const pendingRow = byStatus.get("pending")
  const processingRow = byStatus.get("processing")
  const rejectedRow = byStatus.get("rejected")
  const pendingCount = (pendingRow?.count ?? 0) + (processingRow?.count ?? 0)
  const pendingAmount = (pendingRow?.amount ?? 0) + (processingRow?.amount ?? 0)

  const monthlyByKey = new Map(monthlyRows.map((row) => [row._id, row] as const))
  const monthly: PlanPaymentSummary["monthly"] = []

  for (let index = 0; index < 6; index += 1) {
    const date = addUtcMonths(monthlyStart, index)
    const key = monthKey(date)
    const row = monthlyByKey.get(key)

    monthly.push({
      month: key,
      earnings: row?.amount ?? 0,
      count: row?.count ?? 0,
    })
  }

  const planByKey = new Map(planRows.map((row) => [row._id, row] as const))

  return {
    currency: platform.pricing.currency,
    range: { from: input.from ?? null, to: input.to ?? null },
    totals: {
      earnings: approvedRow?.amount ?? 0,
      pendingAmount,
      pendingCount,
      approvedCount: approvedRow?.count ?? 0,
      rejectedCount: rejectedRow?.count ?? 0,
      requestCount:
        (approvedRow?.count ?? 0) +
        pendingCount +
        (rejectedRow?.count ?? 0),
    },
    todayEarnings: todayRows[0]?.amount ?? 0,
    monthEarnings: monthRows[0]?.amount ?? 0,
    lastMonthEarnings: lastMonthRows[0]?.amount ?? 0,
    allTimeEarnings: allTimeRows[0]?.amount ?? 0,
    monthly,
    plans: PLAN_KEYS.map((planKey) => {
      const row = planByKey.get(planKey)

      return {
        planKey,
        planName: row?.planName ?? platform.pricing[planKey].name,
        amount: row?.amount ?? 0,
        count: row?.count ?? 0,
      }
    }),
  }
}

export async function getPlanPaymentScreenshot(id: string) {
  const payment = await PlanPaymentModel.findById(requireObjectId(id))
    .select("screenshotDataUrl screenshotMimeType")
    .lean()

  if (!payment) throw ApiError.notFound("Payment request not found.")

  const screenshot = decodeScreenshot(payment.screenshotDataUrl)

  if (screenshot.mimeType !== payment.screenshotMimeType) {
    throw ApiError.badRequest("The stored payment screenshot is invalid.")
  }

  return screenshot
}

export async function reviewPlanPayment(
  id: string,
  input: ReviewPlanPaymentInput,
  reviewerId: string,
) {
  const paymentId = requireObjectId(id)
  const reviewerObjectId = requireObjectId(reviewerId)

  if (input.decision === "reject") {
    const rejected = await PlanPaymentModel.findOneAndUpdate(
      { _id: paymentId, status: "pending" },
      {
        $set: {
          status: "rejected",
          reviewedBy: reviewerObjectId,
          reviewedAt: new Date(),
        },
      },
      { new: true },
    ).select("_id status")

    if (!rejected) {
      const existing = await PlanPaymentModel.findById(paymentId).select("status")
      if (!existing) throw ApiError.notFound("Payment request not found.")
      throw ApiError.conflict("This payment request has already been reviewed.")
    }

    return { id: rejected._id.toString(), status: rejected.status }
  }

  let payment = await PlanPaymentModel.findOneAndUpdate(
    { _id: paymentId, status: "pending" },
    {
      $set: {
        status: "processing",
        reviewedBy: reviewerObjectId,
        reviewedAt: new Date(),
      },
    },
    { new: true },
  ).select("shopId planType status reviewedAt")

  if (!payment) {
    payment = await PlanPaymentModel.findOne({
      _id: paymentId,
      status: "processing",
    }).select("shopId planType status reviewedAt")
  }

  if (!payment) {
    const existing = await PlanPaymentModel.findById(paymentId).select("status")
    if (!existing) throw ApiError.notFound("Payment request not found.")
    throw ApiError.conflict("This payment request has already been reviewed.")
  }

  try {
    await activateShopPlan(
      payment.shopId.toString(),
      payment.planType,
      payment.reviewedAt ?? new Date(),
    )
  } catch (error) {
    await PlanPaymentModel.updateOne(
      { _id: paymentId, status: "processing" },
      {
        $set: { status: "pending", reviewedBy: null, reviewedAt: null },
      },
    )
    throw error
  }

  const approved = await PlanPaymentModel.findOneAndUpdate(
    { _id: paymentId, status: "processing" },
    { $set: { status: "approved", reviewedAt: new Date() } },
    { new: true },
  )

  if (!approved) {
    const existing = await PlanPaymentModel.findById(paymentId).select("status")
    if (existing?.status === "approved") {
      return { id: paymentId.toString(), status: existing.status }
    }

    throw ApiError.conflict(
      "The plan was activated, but the payment status could not be updated.",
    )
  }

  return { id: approved._id.toString(), status: approved.status }
}
