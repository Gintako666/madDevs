export type Booking = {
  id: string
  /** YYYY-MM-DD, UTC */
  date: string
  /** HH:mm, UTC */
  start: string
  /** HH:mm, UTC */
  end: string
  title?: string
}

/** Data the user provides when creating or editing a booking. */
export type BookingInput = Omit<Booking, 'id'>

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
