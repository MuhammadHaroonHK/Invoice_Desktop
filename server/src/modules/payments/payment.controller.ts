import type { RequestHandler } from "express"

import { ApiError } from "../../lib/api-error.js"

import {
  createPaymentSchema,
  listPaymentsQuerySchema,
} from "./payment.schemas.js"
import { createPayment, listPayments } from "./payment.service.js"

function currentShopId(req: { user?: { shopId: string | null } }) {
  if (!req.user?.shopId) {
    throw ApiError.forbidden("This area is only available to shop accounts.")
  }

  return req.user.shopId
}

export const listPaymentsHandler: RequestHandler = async (req, res) => {
  const query = listPaymentsQuerySchema.parse(req.query)

  res.json({ payments: await listPayments(query, currentShopId(req)) })
}

export const createPaymentHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw ApiError.unauthorized("Authentication required.")
  }

  const input = createPaymentSchema.parse(req.body)
  const result = await createPayment(
    input,
    req.user.id,
    currentShopId(req),
  )

  res.status(201).json(result)
}
