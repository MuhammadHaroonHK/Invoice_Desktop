import { env } from "@/config/env"
import { isDesktopRuntime } from "@/lib/desktop"

import { ApiError } from "./api-error"
import { getAccessToken } from "./auth-token"

const DEFAULT_TIMEOUT_MS = 15_000
const REFRESH_TIMEOUT_MS = 10_000

type QueryValue = string | number | boolean | null | undefined

export interface RequestOptions extends Omit<RequestInit, "body"> {
  /** JSON-serialisable payload, or FormData for uploads. */
  body?: unknown
  query?: Record<string, QueryValue>
  timeoutMs?: number
  /** Decode the success response as JSON (default), text or a binary blob. */
  responseType?: "json" | "text" | "blob"
  /** Skip the Authorization header (e.g. public endpoints). */
  skipAuth?: boolean
  /**
   * Retry once after renewing the HttpOnly session cookies on a 401.
   * Defaults to true; sign-in/sign-out opt out.
   */
  retryAuth?: boolean
}

function buildUrl(path: string, query?: Record<string, QueryValue>) {
  const isAbsolute = /^https?:\/\//i.test(path)
  const base = isAbsolute
    ? path
    : `${env.apiBaseUrl}${path.startsWith("/") ? path : `/${path}`}`

  if (!query) return base

  const params = new URLSearchParams()

  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue
    params.set(key, String(value))
  }

  return `${base}${base.includes("?") ? "&" : "?"}${params.toString()}`
}

function isAuthMutation(path: string) {
  const cleanPath = path.split("?")[0] ?? path

  return ["/auth/login", "/auth/refresh", "/auth/logout"].some((suffix) =>
    cleanPath.endsWith(suffix),
  )
}

async function toApiError(response: Response): Promise<ApiError> {
  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    payload = undefined
  }

  const body = payload as
    | { message?: string; error?: string; code?: string; errors?: unknown }
    | undefined

  return new ApiError(
    body?.message ?? body?.error ?? response.statusText ?? "Something went wrong",
    response.status,
    { code: body?.code, details: body?.errors ?? payload },
  )
}

async function fetchOnce(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController()
  const timeoutId = globalThis.setTimeout(() => controller.abort(), timeoutMs)

  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } finally {
    globalThis.clearTimeout(timeoutId)
  }
}

/**
 * One shared refresh request for all concurrent 401s, so a rotated refresh
 * cookie is never consumed twice.
 */
let refreshPromise: Promise<boolean> | null = null

function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetchOnce(
          buildUrl("/auth/refresh"),
          {
            method: "POST",
            credentials: "include",
            headers: { Accept: "application/json" },
          },
          REFRESH_TIMEOUT_MS,
        )

        return response.ok
      } catch {
        return false
      } finally {
        refreshPromise = null
      }
    })()
  }

  return refreshPromise
}

/**
 * Low-level JSON fetch wrapper: base URL, cookie auth, timeout, error
 * normalisation and one transparent session refresh on 401.
 * Feature API modules should use `http` rather than calling fetch directly.
 */
export async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    body,
    query,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    responseType = "json",
    skipAuth = false,
    retryAuth = true,
    headers,
    ...init
  } = options

  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData
  const token = skipAuth ? null : getAccessToken()
  const url = buildUrl(path, query)

  const execute = async (): Promise<T> => {
    const response = await fetchOnce(
      url,
      {
        ...init,
        // Browser auth lives in HttpOnly cookies.
        credentials: "include",
        headers: {
          Accept:
            responseType === "blob"
              ? "application/pdf, application/json"
              : "application/json",
          ...(body !== undefined && !isFormData
            ? { "Content-Type": "application/json" }
            : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...headers,
        },
        body:
          body === undefined
            ? undefined
            : isFormData
              ? body
              : JSON.stringify(body),
      },
      timeoutMs,
    )

    if (!response.ok) {
      const error = await toApiError(response)

      const canRefresh =
        error.status === 401 &&
        retryAuth &&
        !skipAuth &&
        !isFormData &&
        !isAuthMutation(path) &&
        !isDesktopRuntime()

      if (canRefresh && (await refreshSession())) {
        // The refresh endpoint set new cookies; replay the original request.
        return request<T>(path, { ...options, retryAuth: false })
      }

      throw error
    }

    // 204 No Content / 205 Reset Content
    if (response.status === 204 || response.status === 205) {
      return undefined as T
    }

    const contentType = response.headers.get("content-type") ?? ""

    if (responseType === "blob") {
      return (await response.blob()) as T
    }

    if (responseType === "text") {
      return (await response.text()) as T
    }

    if (contentType.includes("application/json")) {
      return (await response.json()) as T
    }

    return (await response.text()) as T
  }

  try {
    return await execute()
  } catch (error) {
    if (error instanceof ApiError) throw error

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("The request timed out. Please try again.", 408, {
        cause: error,
      })
    }

    throw new ApiError(
      isDesktopRuntime()
        ? "Something went wrong in the local app. Please try again."
        : "We could not reach the server. Check your connection and try again.",
      0,
      { cause: error },
    )
  }
}

type ReadOptions = Omit<RequestOptions, "method" | "body">
type WriteOptions = Omit<RequestOptions, "method" | "body">

/** Typed helpers used by feature API modules. */
export const http = {
  get: <T>(path: string, options: ReadOptions = {}) =>
    request<T>(path, { ...options, method: "GET" }),

  delete: <T>(path: string, options: ReadOptions = {}) =>
    request<T>(path, { ...options, method: "DELETE" }),

  post: <T>(path: string, body?: unknown, options: WriteOptions = {}) =>
    request<T>(path, { ...options, method: "POST", body }),

  put: <T>(path: string, body?: unknown, options: WriteOptions = {}) =>
    request<T>(path, { ...options, method: "PUT", body }),

  patch: <T>(path: string, body?: unknown, options: WriteOptions = {}) =>
    request<T>(path, { ...options, method: "PATCH", body }),
}
