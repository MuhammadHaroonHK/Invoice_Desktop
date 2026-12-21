import type { ErrorRequestHandler } from "express"
import { ZodError } from "zod"

import { env } from "../config/env.js"
import { ApiError } from "../lib/api-error.js"

/**
 * Single place that shapes every error response:
 *   { message, code?, errors? }
 */
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(422).json({
      message: "Validation failed",
      code: "VALIDATION_ERROR",
      errors: error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    })
    return
  }

  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      message: error.message,
      code: error.code,
      ...(error.details !== undefined ? { errors: error.details } : {}),
    })
    return
  }

  console.error("[unhandled error]", error)

  res.status(500).json({
    message: "Internal server error",
    code: "INTERNAL_SERVER_ERROR",
    ...(env.isProduction || !(error instanceof Error)
      ? {}
      : { stack: error.stack }),
  })
}
