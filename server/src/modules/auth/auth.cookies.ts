import type { CookieOptions, Response } from "express"

import { env } from "../../config/env.js"

export const ACCESS_COOKIE = "pf_access"
export const REFRESH_COOKIE = "pf_refresh"

// The refresh cookie is only sent to /api/auth/*, limiting its exposure.
export const REFRESH_COOKIE_PATH = "/api/auth"

function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
  }
}

export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
) {
  res.cookie(ACCESS_COOKIE, accessToken, {
    ...cookieOptions(),
    path: "/",
    maxAge: env.accessTokenTtlSeconds * 1000,
  })

  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...cookieOptions(),
    path: REFRESH_COOKIE_PATH,
    maxAge: env.refreshTokenTtlSeconds * 1000,
  })
}

export function clearAuthCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, { ...cookieOptions(), path: "/" })
  res.clearCookie(REFRESH_COOKIE, {
    ...cookieOptions(),
    path: REFRESH_COOKIE_PATH,
  })
}

export function getRefreshToken(cookies: Record<string, string> | undefined) {
  return cookies?.[REFRESH_COOKIE]
}
