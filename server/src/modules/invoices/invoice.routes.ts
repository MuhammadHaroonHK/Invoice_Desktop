import { Router } from "express"

import {
  requireAuth,
  requireRole,
  requireShopUser,
  requireTrialActive,
} from "../../middlewares/authenticate.js"

import {
  cancelInvoiceHandler,
  createInvoiceHandler,
  getInvoiceHandler,
  invoicePdfHandler,
  listInvoicesHandler,
  nextInvoiceNumberHandler,
} from "./invoice.controller.js"

/**
 * Issued invoices are immutable snapshots. The only mutation after issuing is
 * cancellation (and payments, which live in their own module).
 */
export const invoicesRouter: Router = Router()

invoicesRouter.use(requireAuth, requireShopUser, requireTrialActive)

invoicesRouter.get("/", listInvoicesHandler)
invoicesRouter.get("/next-number", nextInvoiceNumberHandler)
invoicesRouter.get("/:id/pdf", invoicePdfHandler)
invoicesRouter.get("/:id", getInvoiceHandler)

invoicesRouter.post("/", requireRole("admin"), createInvoiceHandler)
invoicesRouter.post(
  "/:id/cancel",
  requireRole("admin"),
  cancelInvoiceHandler,
)
