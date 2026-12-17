/**
 * Contract of the bookings API: types and constants only, no logic.
 * Plays the role of a generated Swagger/OpenAPI schema.
 *
 *   GET    /api/bookings?date=YYYY-MM-DD  -> 200 Booking[]
 *   POST   /api/bookings                  -> 201 Booking
 *   PATCH  /api/bookings/:id              -> 200 Booking
 *   DELETE /api/bookings/:id              -> 204
 *
 * Dates and times are UTC.
 */

export type Booking = {
  id: string
  /** YYYY-MM-DD */
  date: string
  /** HH:mm */
  start: string
  /** HH:mm */
  end: string
  title?: string
}

/** Data the user provides when creating or editing a booking. */
export type BookingInput = Omit<Booking, 'id'>

export type CreateBookingPayload = BookingInput
export type UpdateBookingPayload = Partial<BookingInput>

export type BookingField = keyof BookingInput

export type ValidationIssue =
  | {
      code:
        | 'INVALID_DATE'
        | 'INVALID_TIME'
        | 'OUT_OF_WORKING_HOURS'
        | 'END_NOT_AFTER_START'
        | 'TOO_SHORT'
        | 'TOO_LONG'
        | 'IN_THE_PAST'
        | 'TITLE_TOO_LONG'
      field: BookingField
    }
  | {
      code: 'OVERLAP'
      field: 'start' | 'end'
      /** Existing bookings the requested interval intersects. */
      conflicts: Booking[]
    }

export type ValidationIssueCode = ValidationIssue['code']

export const BOOKINGS_PATH = '/api/bookings'

export type ApiErrorBody = {
  error:
    | { code: 'BAD_REQUEST' | 'NOT_FOUND' | 'INTERNAL'; message: string }
    | { code: 'VALIDATION_FAILED'; message: string; issues: ValidationIssue[] }
    | { code: 'CONFLICT'; message: string; conflicts: Booking[] }
}

export type ApiErrorCode = ApiErrorBody['error']['code']

export const ERROR_STATUS = {
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  CONFLICT: 409,
  VALIDATION_FAILED: 422,
  INTERNAL: 500,
} as const satisfies Record<ApiErrorCode, number>
