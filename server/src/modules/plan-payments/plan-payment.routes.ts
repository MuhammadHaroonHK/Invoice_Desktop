import { Router } from "express"

import {
  requireAuth,
  requirePlatformAdmin,
  requireShopUser,
} from "../../middlewares/authenticate.js"

import {
  createPlanPaymentHandler,
  listPlanPaymentsHandler,
  planPaymentScreenshotHandler,
  planPaymentSummaryHandler,
  reviewPlanPaymentHandler,
} from "./plan-payment.controller.js"

export const planPaymentsRouter: Router = Router()

planPaymentsRouter.post("/", requireAuth, requireShopUser, createPlanPaymentHandler)
planPaymentsRouter.get(
  "/",
  requireAuth,
  requirePlatformAdmin,
  listPlanPaymentsHandler,
)
planPaymentsRouter.get(
  "/summary",
  requireAuth,
  requirePlatformAdmin,
  planPaymentSummaryHandler,
)
planPaymentsRouter.get(
  "/:id/screenshot",
  requireAuth,
  requirePlatformAdmin,
  planPaymentScreenshotHandler,
)
planPaymentsRouter.patch(
  "/:id/review",
  requireAuth,
  requirePlatformAdmin,
  reviewPlanPaymentHandler,
)
