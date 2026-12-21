import { Router } from "express"

import {
  requireAuth,
  requirePlatformAdmin,
} from "../../middlewares/authenticate.js"

import {
  createShopHandler,
  deleteShopHandler,
  listShopsHandler,
  setShopPlanHandler,
  setShopStatusHandler,
  shopOverviewHandler,
  updateShopHandler,
} from "./shop.controller.js"

/**
 * Platform-administrator routes. Shop accounts must never reach these; every
 * handler is gated by `requirePlatformAdmin`.
 */
export const shopsRouter: Router = Router()

shopsRouter.use(requireAuth, requirePlatformAdmin)

shopsRouter.get("/", listShopsHandler)
shopsRouter.get("/overview", shopOverviewHandler)
shopsRouter.post("/", createShopHandler)
shopsRouter.patch("/:id", updateShopHandler)
shopsRouter.patch("/:id/status", setShopStatusHandler)
shopsRouter.patch("/:id/plan", setShopPlanHandler)
shopsRouter.delete("/:id", deleteShopHandler)
