import type { RequestHandler } from "express"

import { updatePlatformSettingsSchema } from "./platform.schemas.js"
import {
  getPlatformSettings,
  getPlatformPaymentAccount,
  getPublicPlatformBranding,
  updatePlatformSettings,
} from "./platform.service.js"

export const publicPlatformHandler: RequestHandler = async (_req, res) => {
  res.json({ platform: await getPublicPlatformBranding() })
}

export const platformSettingsHandler: RequestHandler = async (_req, res) => {
  res.json({ platform: await getPlatformSettings() })
}

export const platformPaymentAccountHandler: RequestHandler = async (
  _req,
  res,
) => {
  res.json({ paymentAccount: await getPlatformPaymentAccount() })
}

export const updatePlatformSettingsHandler: RequestHandler = async (
  req,
  res,
) => {
  const input = updatePlatformSettingsSchema.parse(req.body)

  res.json({ platform: await updatePlatformSettings(input) })
}
