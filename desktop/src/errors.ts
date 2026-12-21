export class ApiError extends Error {
  readonly status: number
  readonly code?: string

  constructor(status: number, message: string, code?: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
  }

  static badRequest(message: string, code = "BAD_REQUEST") {
    return new ApiError(400, message, code)
  }

  static unauthorized(message: string, code = "UNAUTHORIZED") {
    return new ApiError(401, message, code)
  }

  static forbidden(message: string, code = "FORBIDDEN") {
    return new ApiError(403, message, code)
  }

  static notFound(message: string, code = "NOT_FOUND") {
    return new ApiError(404, message, code)
  }

  static conflict(message: string, code = "CONFLICT") {
    return new ApiError(409, message, code)
  }

  static unprocessable(message: string, code = "UNPROCESSABLE_ENTITY") {
    return new ApiError(422, message, code)
  }
}
