import { getCurrentUser } from "../modules/auth/auth.service.js"
import type { UserRole } from "../modules/auth/auth.types.js"
import { verifyAccessToken } from "../lib/token.js"
import { ApiError } from "../lib/api-error.js"

import type { RequestHandler } from "express"

import { ACCESS_COOKIE } from "../modules/auth/auth.cookies.js"

function readAccessToken(headers: {
  authorization?: string
  cookies?: Record<string, string>
}) {
  const bearer = headers.authorization

  if (bearer?.startsWith("Bearer ")) {
    return bearer.slice("Bearer ".length).trim()
  }

  return headers.cookies?.[ACCESS_COOKIE]
}

/**
 * Public endpoints that become account-aware when a session exists.
 *
 * Missing credentials mean "guest". Invalid credentials return 401 so the
 * client can refresh its HttpOnly session once and retry, instead of silently
 * downgrading a signed-in user to a guest conversation.
 */
export const optionalAuth: RequestHandler = async (req, _res, next) => {
  const token = readAccessToken({
    authorization: req.get("authorization"),
    cookies: req.cookies as Record<string, string> | undefined,
  })

  if (!token) {
    next()
    return
  }

  try {
    const claims = verifyAccessToken(token)
    req.user = await getCurrentUser(claims.sub)
    next()
  } catch {
    next(
      ApiError.unauthorized(
        "Your session has expired. Please sign in again.",
      ),
    )
  }
}

export const requireAuth: RequestHandler = async (req, _res, next) => {
  try {
    const token = readAccessToken({
      authorization: req.get("authorization"),
      cookies: req.cookies as Record<string, string> | undefined,
    })

    if (!token) {
      throw ApiError.unauthorized("Authentication required.")
    }

    let claims

    try {
      claims = verifyAccessToken(token)
    } catch {
      throw ApiError.unauthorized(
        "Your session has expired. Please sign in again.",
      )
    }

    req.user = await getCurrentUser(claims.sub)
    next()
  } catch (error) {
    next(error)
  }
}

/** Role gate for shop admin-only billing endpoints. */
export function requireRole(...roles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(ApiError.unauthorized("Authentication required."))
      return
    }

    if (!roles.includes(req.user.role)) {
      next(ApiError.forbidden("You do not have permission to do that."))
      return
    }

    next()
  }
}

/** Billing endpoints are tenant-scoped and must never run for platform admins. */
export const requireShopUser: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    next(ApiError.unauthorized("Authentication required."))
    return
  }

  if (!req.user.shopId) {
    next(
      ApiError.forbidden(
        "This area is only available to shop accounts. Use the platform console to manage shops.",
      ),
    )
    return
  }

  next()
}

/**
 * Self-serve shops may sign in after their trial ends so the client can show
 * the upgrade prompt, but every billing screen and API stays locked.
 */
export const requireTrialActive: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    next(ApiError.unauthorized("Authentication required."))
    return
  }

  if (req.user.trialExpired) {
    next(
      new ApiError(
        "Your free trial has ended. Choose a plan to keep using PrintFix.",
        403,
        { code: "TRIAL_EXPIRED" },
      ),
    )
    return
  }

  next()
}

/** The platform console is restricted to admins that do not belong to a shop. */
export const requirePlatformAdmin: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    next(ApiError.unauthorized("Authentication required."))
    return
  }

  if (req.user.role !== "admin" || req.user.shopId) {
    next(ApiError.forbidden("Platform administrators only."))
    return
  }

  next()
}
