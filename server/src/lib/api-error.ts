interface ApiErrorOptions {
  code?: string
  details?: unknown
  cause?: unknown
}

/**
 * Application error with an HTTP status. Throw these from services/controllers;
 * the error middleware turns them into a consistent JSON response.
 */
export class ApiError extends Error {
  readonly statusCode: number
  readonly code?: string
  readonly details?: unknown

  constructor(
    message: string,
    statusCode = 500,
    options: ApiErrorOptions = {},
  ) {
    super(message, { cause: options.cause })
    this.name = "ApiError"
    this.statusCode = statusCode
    this.code = options.code
    this.details = options.details
  }

  static badRequest(message = "Bad request", details?: unknown) {
    return new ApiError(message, 400, { code: "BAD_REQUEST", details })
  }

  static unauthorized(message = "Unauthorized") {
    return new ApiError(message, 401, { code: "UNAUTHORIZED" })
  }

  static forbidden(message = "Forbidden") {
    return new ApiError(message, 403, { code: "FORBIDDEN" })
  }

  static notFound(message = "Not found") {
    return new ApiError(message, 404, { code: "NOT_FOUND" })
  }

  static conflict(message = "Conflict") {
    return new ApiError(message, 409, { code: "CONFLICT" })
  }

  static unprocessable(message = "Validation failed", details?: unknown) {
    return new ApiError(message, 422, { code: "UNPROCESSABLE_ENTITY", details })
  }
}
