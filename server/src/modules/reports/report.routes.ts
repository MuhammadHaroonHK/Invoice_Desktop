import { Router } from "express"

import {
  requireAuth,
  requireShopUser,
  requireTrialActive,
} from "../../middlewares/authenticate.js"

import {
  dashboardReportHandler,
  reportSummaryHandler,
} from "./report.controller.js"

/** Read-only aggregates used by the dashboard and the reports screen. */
export const reportsRouter: Router = Router()

reportsRouter.use(requireAuth, requireShopUser, requireTrialActive)

reportsRouter.get("/dashboard", dashboardReportHandler)
reportsRouter.get("/summary", reportSummaryHandler)
