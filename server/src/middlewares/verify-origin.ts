import type { RequestHandler } from "express"

import { env } from "../config/env.js"
import { ApiError } from "../lib/api-error.js"

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"])

/**
 * Defence-in-depth against CSRF on top of SameSite cookies: browsers send an
 * Origin header on cross-site state-changing requests, so reject unknown ones.
 * Server-to-server calls without an Origin header are allowed.
 */
export const verifyOrigin: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) {
    next()
    return
  }

  const origin = req.get("origin")

  if (!origin || env.corsOrigins.includes(origin)) {
    next()
    return
  }

  next(ApiError.forbidden("Request origin is not allowed."))
}
