import { ApiError, NetworkError } from '@/shared/api'

type ErrorKind = 'NETWORK' | 'CONFLICT' | 'NOT_FOUND' | 'VALIDATION_FAILED' | 'SERVER' | 'UNKNOWN'

const ERROR_MESSAGES: Record<ErrorKind, string> = {
  NETWORK: 'Could not reach the server. Check your connection and try again.',
  CONFLICT: 'This time slot is already taken. The bookings list has been refreshed.',
  NOT_FOUND: 'Booking not found: it may have been deleted already. The list has been refreshed.',
  VALIDATION_FAILED: 'The booking data did not pass validation.',
  SERVER: 'Server error. Please try again in a moment.',
  UNKNOWN: 'Something went wrong. Please try again.',
}

function getErrorKind(error: unknown): ErrorKind {
  if (error instanceof NetworkError) return 'NETWORK'
  if (!(error instanceof ApiError)) return 'UNKNOWN'
  if (error.status >= 500) return 'SERVER'
  return error.code in ERROR_MESSAGES ? (error.code as ErrorKind) : 'UNKNOWN'
}

/** Human-readable text for a failed request, shown to the user. */
export function getErrorMessage(error: unknown): string {
  return ERROR_MESSAGES[getErrorKind(error)]
}
