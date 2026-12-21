import type { Request, RequestHandler } from "express"

import { ApiError } from "../../lib/api-error.js"

import { updateOwnShopSchema } from "./shop-settings.schemas.js"
import {
  getOwnShopSettings,
  getShopBranding,
  updateOwnShopSettings,
} from "./shop-settings.service.js"

function currentShopId(req: Request) {
  if (!req.user?.shopId) {
    throw ApiError.forbidden("This area is only available to shop accounts.")
  }

  return req.user.shopId
}

export const shopBrandingHandler: RequestHandler = async (req, res) => {
  res.json({ shop: await getShopBranding(currentShopId(req)) })
}

export const shopSettingsHandler: RequestHandler = async (req, res) => {
  res.json({ shop: await getOwnShopSettings(currentShopId(req)) })
}

export const updateShopSettingsHandler: RequestHandler = async (req, res) => {
  const input = updateOwnShopSchema.parse(req.body)

  res.json({
    shop: await updateOwnShopSettings(currentShopId(req), input),
  })
}
