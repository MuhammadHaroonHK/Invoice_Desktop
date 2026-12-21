import { ApiError, http } from "@/lib/http"

import {
  authResponseSchema,
  type AuthUser,
  type LoginInput,
} from "../model/auth"

export async function loginRequest(input: LoginInput): Promise<AuthUser> {
  const payload = await http.post<unknown>("/auth/login", input, {
    // A failed sign-in is a credential error, not an expired session.
    retryAuth: false,
  })

  return authResponseSchema.parse(payload).user
}

export async function logoutRequest(): Promise<void> {
  try {
    await http.post<void>("/auth/logout", undefined, { retryAuth: false })
  } catch (error) {
    // An already-expired session is effectively a successful sign-out.
    if (error instanceof ApiError && error.status === 401) return
    throw error
  }
}

/**
 * Resolves to null when there is no active session. The HTTP client has already
 * attempted a refresh-on-401, so a null here means both cookies are invalid.
 */
export async function fetchMe(): Promise<AuthUser | null> {
  try {
    const payload = await http.get<unknown>("/auth/me")
    return authResponseSchema.parse(payload).user
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}
