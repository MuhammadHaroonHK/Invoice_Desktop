import type { RequestHandler } from "express"

import { ApiError } from "../../lib/api-error.js"

import {
  dashboardQuerySchema,
  reportSummaryQuerySchema,
} from "./report.schemas.js"
import { getDashboardReport, getReportSummary } from "./report.service.js"

function currentShopId(req: { user?: { shopId: string | null } }) {
  if (!req.user?.shopId) {
    throw ApiError.forbidden("This area is only available to shop accounts.")
  }

  return req.user.shopId
}

export const dashboardReportHandler: RequestHandler = async (req, res) => {
  const query = dashboardQuerySchema.parse(req.query)

  res.json(await getDashboardReport(query, currentShopId(req)))
}

export const reportSummaryHandler: RequestHandler = async (req, res) => {
  const query = reportSummaryQuerySchema.parse(req.query)

  res.json(await getReportSummary(query, currentShopId(req)))
}
