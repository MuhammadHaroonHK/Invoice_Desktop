import { Router } from "express"

import {
  requireAuth,
  requireRole,
  requireShopUser,
  requireTrialActive,
} from "../../middlewares/authenticate.js"

import {
  createPaymentHandler,
  listPaymentsHandler,
} from "./payment.controller.js"

/** Payments are append-only; correcting one means recording a new entry. */
export const paymentsRouter: Router = Router()

paymentsRouter.use(requireAuth, requireShopUser, requireTrialActive)

paymentsRouter.get("/", listPaymentsHandler)
paymentsRouter.post("/", requireRole("admin"), createPaymentHandler)
