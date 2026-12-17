import type { ApiErrorBody, Booking, ValidationIssue } from './bookings/contract'

/** The server answered with an error status. */
export class ApiError extends Error {
  readonly status: number
  readonly code: ApiErrorBody['error']['code'] | 'UNKNOWN'

  constructor(message: string, status: number, code: ApiError['code']) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

/** 422: the input breaks a business rule. */
export class ValidationError extends ApiError {
  readonly issues: ValidationIssue[]

  constructor(message: string, issues: ValidationIssue[]) {
    super(message, 422, 'VALIDATION_FAILED')
    this.name = 'ValidationError'
    this.issues = issues
  }
}

/** 409: the interval is taken, e.g. someone booked it after the UI loaded. */
export class ConflictError extends ApiError {
  readonly conflicts: Booking[]

  constructor(message: string, conflicts: Booking[]) {
    super(message, 409, 'CONFLICT')
    this.name = 'ConflictError'
    this.conflicts = conflicts
  }
}

/** 404: the booking does not exist (e.g. deleted in another tab). */
export class NotFoundError extends ApiError {
  constructor(message: string) {
    super(message, 404, 'NOT_FOUND')
    this.name = 'NotFoundError'
  }
}

/** No response at all: offline, DNS, CORS, server down. */
export class NetworkError extends Error {
  constructor(options?: ErrorOptions) {
    super('Network request failed', options)
    this.name = 'NetworkError'
  }
}

export type ApiRequestError = ApiError | NetworkError

function isErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null || !('error' in value)) return false
  const { error } = value as { error: unknown }
  return (
    typeof error === 'object' &&
    error !== null &&
    typeof (error as { code?: unknown }).code === 'string' &&
    typeof (error as { message?: unknown }).message === 'string'
  )
}

/** Maps an error response to the most specific error class. */
export function toApiError(status: number, body: unknown): ApiError {
  if (!isErrorBody(body)) {
    return new ApiError(`Request failed with status ${status}`, status, 'UNKNOWN')
  }

  const { error } = body
  switch (error.code) {
    case 'VALIDATION_FAILED':
      return new ValidationError(error.message, error.issues)
    case 'CONFLICT':
      return new ConflictError(error.message, error.conflicts)
    case 'NOT_FOUND':
      return new NotFoundError(error.message)
    default:
      return new ApiError(error.message, status, error.code)
  }
}
