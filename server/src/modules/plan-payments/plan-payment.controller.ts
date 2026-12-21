import type { RequestHandler } from "express"

import { ApiError } from "../../lib/api-error.js"

import {
  createPlanPaymentSchema,
  listPlanPaymentsQuerySchema,
  planPaymentSummaryQuerySchema,
  reviewPlanPaymentSchema,
} from "./plan-payment.schemas.js"
import {
  createPlanPayment,
  getPlanPaymentScreenshot,
  getPlanPaymentSummary,
  listPlanPayments,
  reviewPlanPayment,
} from "./plan-payment.service.js"

function currentShopId(req: { user?: { shopId: string | null } }) {
  if (!req.user?.shopId) {
    throw ApiError.forbidden("This area is only available to shop accounts.")
  }

  return req.user.shopId
}

export const createPlanPaymentHandler: RequestHandler = async (req, res) => {
  if (!req.user) throw ApiError.unauthorized("Authentication required.")

  const input = createPlanPaymentSchema.parse(req.body)
  const payment = await createPlanPayment(input, currentShopId(req), {
    id: req.user.id,
    name: req.user.name,
    email: req.user.email,
  })

  res.status(201).json({ payment })
}

export const listPlanPaymentsHandler: RequestHandler = async (req, res) => {
  const query = listPlanPaymentsQuerySchema.parse(req.query)
  res.json(await listPlanPayments(query))
}

export const planPaymentSummaryHandler: RequestHandler = async (req, res) => {
  const query = planPaymentSummaryQuerySchema.parse(req.query)
  res.json(await getPlanPaymentSummary(query))
}

export const planPaymentScreenshotHandler: RequestHandler = async (
  req,
  res,
) => {
  const id = typeof req.params.id === "string" ? req.params.id : ""
  const screenshot = await getPlanPaymentScreenshot(id)

  res
    .set("Cache-Control", "private, no-store")
    .set("X-Content-Type-Options", "nosniff")
    .type(screenshot.mimeType)
    .send(screenshot.bytes)
}

export const reviewPlanPaymentHandler: RequestHandler = async (req, res) => {
  if (!req.user) throw ApiError.unauthorized("Authentication required.")

  const id = typeof req.params.id === "string" ? req.params.id : ""
  const input = reviewPlanPaymentSchema.parse(req.body)

  res.json({
    payment: await reviewPlanPayment(id, input, req.user.id),
  })
}
