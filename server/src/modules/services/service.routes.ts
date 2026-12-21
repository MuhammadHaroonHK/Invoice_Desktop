import { Router } from "express"

import {
  requireAuth,
  requireRole,
  requireShopUser,
  requireTrialActive,
} from "../../middlewares/authenticate.js"

import {
  createServiceHandler,
  deleteServiceHandler,
  getServiceHandler,
  listServicesHandler,
  updateServiceHandler,
} from "./service.controller.js"

/**
 * Service & item catalog.
 *
 * Reads are open to every signed-in user so the invoice builder can populate
 * its picker. Only administrators may change catalog entries or prices.
 */
export const servicesRouter: Router = Router()

servicesRouter.use(requireAuth, requireShopUser, requireTrialActive)

servicesRouter.get("/", listServicesHandler)
servicesRouter.get("/:id", getServiceHandler)
servicesRouter.post("/", requireRole("admin"), createServiceHandler)
servicesRouter.patch("/:id", requireRole("admin"), updateServiceHandler)
servicesRouter.delete("/:id", requireRole("admin"), deleteServiceHandler)
