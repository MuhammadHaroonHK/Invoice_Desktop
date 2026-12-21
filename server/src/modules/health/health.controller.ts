import type { RequestHandler } from "express"

import { getHealthStatus } from "./health.service.js"

export const getHealth: RequestHandler = (_req, res) => {
  const health = getHealthStatus()
  res.status(health.status === "ok" ? 200 : 503).json(health)
}
