import { Router } from "express"

import {
  requireAuth,
  requireRole,
  requireShopUser,
  requireTrialActive,
} from "../../middlewares/authenticate.js"

import {
  shopBrandingHandler,
  shopSettingsHandler,
  updateShopSettingsHandler,
} from "./shop-settings.controller.js"

export const shopSettingsRouter: Router = Router()

shopSettingsRouter.use(requireAuth, requireShopUser)

shopSettingsRouter.get("/branding", shopBrandingHandler)

shopSettingsRouter.get(
  "/settings",
  requireTrialActive,
  requireRole("admin"),
  shopSettingsHandler,
)
shopSettingsRouter.patch(
  "/settings",
  requireTrialActive,
  requireRole("admin"),
  updateShopSettingsHandler,
)
