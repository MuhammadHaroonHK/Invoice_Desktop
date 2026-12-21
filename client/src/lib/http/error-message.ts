import { ApiError } from "./api-error"

/**
 * Human-readable message for a failed request.
 * Falls back to a network-safe sentence when the error is unknown.
 */
export function getErrorMessage(
  error: unknown,
  fallback = "Please check your connection and try again.",
) {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message

  return fallback
}

/**
 * Form-specific variant that prefers the first validation detail returned by
 * the API. Used by create/update dialogs where field errors are actionable.
 */
export function getFormErrorMessage(
  error: unknown,
  fallback = "Please check your connection and try again.",
) {
  if (error instanceof ApiError) {
    if (Array.isArray(error.details)) {
      const first = error.details[0] as { message?: string } | undefined

      if (first?.message) return first.message
    }

    return error.message
  }

  return fallback
}
