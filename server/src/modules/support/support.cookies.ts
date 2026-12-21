import type { CookieOptions, Response } from "express"

import { env } from "../../config/env.js"

export const SUPPORT_COOKIE = "pf_chat"
export const SUPPORT_COOKIE_PATH = "/api/support"
const SUPPORT_COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000

function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
  }
}

export function setSupportCookie(res: Response, token: string) {
  res.cookie(SUPPORT_COOKIE, token, {
    ...cookieOptions(),
    path: SUPPORT_COOKIE_PATH,
    maxAge: SUPPORT_COOKIE_MAX_AGE_MS,
  })
}

export function clearSupportCookie(res: Response) {
  res.clearCookie(SUPPORT_COOKIE, {
    ...cookieOptions(),
    path: SUPPORT_COOKIE_PATH,
  })
}

export function getSupportCookie(
  cookies: Record<string, string> | undefined,
) {
  return cookies?.[SUPPORT_COOKIE]
}
