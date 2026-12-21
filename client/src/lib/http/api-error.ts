interface ApiErrorOptions {
  code?: string
  details?: unknown
  cause?: unknown
}

/**
 * Normalised error thrown by the HTTP client and by feature API modules.
 * `status === 0` means the request never reached the server.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly details?: unknown

  constructor(message: string, status = 0, options: ApiErrorOptions = {}) {
    super(message, { cause: options.cause })
    this.name = "ApiError"
    this.status = status
    this.code = options.code
    this.details = options.details
  }

  get isNetworkError() {
    return this.status === 0
  }

  get isUnauthorized() {
    return this.status === 401
  }

  get isForbidden() {
    return this.status === 403
  }

  get isNotFound() {
    return this.status === 404
  }

  get isValidationError() {
    return this.status === 400 || this.status === 422
  }

  get isServerError() {
    return this.status >= 500
  }
}
