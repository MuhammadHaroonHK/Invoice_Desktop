import type { RequestHandler } from "express"

import { ApiError } from "../../lib/api-error.js"
import {
  clearAuthCookies,
  getRefreshToken,
  setAuthCookies,
} from "./auth.cookies.js"
import {
  changePasswordSchema,
  loginSchema,
  updateProfileSchema,
} from "./auth.schemas.js"
import {
  changePassword,
  login,
  logout,
  refresh,
  updateProfile,
} from "./auth.service.js"

export const loginHandler: RequestHandler = async (req, res) => {
  const input = loginSchema.parse(req.body)

  const result = await login({
    ...input,
    userAgent: req.get("user-agent"),
    ip: req.ip,
  })

  setAuthCookies(res, result.accessToken, result.refreshToken)
  res.json({ user: result.user })
}

export const refreshHandler: RequestHandler = async (req, res) => {
  const token = getRefreshToken(req.cookies as Record<string, string> | undefined)

  try {
    const result = await refresh(token ?? "")
    setAuthCookies(res, result.accessToken, result.refreshToken)
    res.json({ user: result.user })
  } catch (error) {
    // Do not keep replaying an invalid refresh cookie.
    clearAuthCookies(res)
    throw error
  }
}

export const logoutHandler: RequestHandler = async (req, res) => {
  const token = getRefreshToken(req.cookies as Record<string, string> | undefined)

  await logout(token)
  clearAuthCookies(res)
  res.status(204).end()
}

export const meHandler: RequestHandler = (req, res) => {
  if (!req.user) {
    throw ApiError.unauthorized("Authentication required.")
  }

  res.json({ user: req.user })
}

export const updateProfileHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw ApiError.unauthorized("Authentication required.")
  }

  const input = updateProfileSchema.parse(req.body)

  res.json({ user: await updateProfile(req.user.id, input) })
}

export const changePasswordHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw ApiError.unauthorized("Authentication required.")
  }

  const input = changePasswordSchema.parse(req.body)

  await changePassword(req.user.id, input)

  // Every session was revoked, so the browser cookies are no longer useful.
  clearAuthCookies(res)
  res.status(204).end()
}
