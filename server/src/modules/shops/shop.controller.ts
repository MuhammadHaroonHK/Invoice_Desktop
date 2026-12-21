import type { RequestHandler } from "express"

import { ApiError } from "../../lib/api-error.js"

import {
  createShopSchema,
  listShopsQuerySchema,
  setShopPlanSchema,
  setShopStatusSchema,
  updateShopSchema,
} from "./shop.schemas.js"
import {
  createShop,
  deleteShop,
  getShopOverview,
  listShops,
  setShopActive,
  setShopPlan,
  updateShop,
} from "./shop.service.js"

function paramId(value: string | string[] | undefined) {
  if (typeof value === "string" && value.trim().length > 0) return value

  throw ApiError.badRequest("Shop id is required.")
}

export const listShopsHandler: RequestHandler = async (req, res) => {
  const query = listShopsQuerySchema.parse(req.query)

  res.json(await listShops(query))
}

export const shopOverviewHandler: RequestHandler = async (_req, res) => {
  res.json(await getShopOverview())
}

export const createShopHandler: RequestHandler = async (req, res) => {
  const input = createShopSchema.parse(req.body)

  res.status(201).json({ shop: await createShop(input) })
}

export const updateShopHandler: RequestHandler = async (req, res) => {
  const input = updateShopSchema.parse(req.body)

  res.json({ shop: await updateShop(paramId(req.params.id), input) })
}

export const setShopStatusHandler: RequestHandler = async (req, res) => {
  const input = setShopStatusSchema.parse(req.body)

  res.json({
    shop: await setShopActive(paramId(req.params.id), input),
  })
}

export const setShopPlanHandler: RequestHandler = async (req, res) => {
  const input = setShopPlanSchema.parse(req.body)
  res.json({ shop: await setShopPlan(paramId(req.params.id), input.plan) })
}

export const deleteShopHandler: RequestHandler = async (req, res) => {
  res.json({ shop: await deleteShop(paramId(req.params.id)) })
}
