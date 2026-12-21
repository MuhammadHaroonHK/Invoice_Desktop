import { Router } from "express"

import {
  requireAuth,
  requirePlatformAdmin,
  requireShopUser,
} from "../../middlewares/authenticate.js"

import {
  platformPaymentAccountHandler,
  platformSettingsHandler,
  publicPlatformHandler,
  updatePlatformSettingsHandler,
} from "./platform.controller.js"

export const platformRouter: Router = Router()

// Public branding powers the sign-in screen and the splash state.
platformRouter.get("/", publicPlatformHandler)

platformRouter.get(
  "/payment-account",
  requireAuth,
  requireShopUser,
  platformPaymentAccountHandler,
)

platformRouter.get(
  "/settings",
  requireAuth,
  requirePlatformAdmin,
  platformSettingsHandler,
)
platformRouter.patch(
  "/settings",
  requireAuth,
  requirePlatformAdmin,
  updatePlatformSettingsHandler,
)
