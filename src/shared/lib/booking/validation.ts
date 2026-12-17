import {
  isValidDate,
  isValidTime,
  timeToMinutes,
  utcDateOf,
  utcMinutesOfDay,
} from '@/shared/lib/time'
import {
  MAX_DURATION_MINUTES,
  MIN_DURATION_MINUTES,
  TITLE_MAX_LENGTH,
  WORK_DAY_END_MINUTES,
  WORK_DAY_START_MINUTES,
} from '@/shared/config'
import type { Booking, BookingInput, ValidationIssue } from '@/shared/api'

type ValidateBookingParams = {
  input: BookingInput
  /** Bookings known to the caller. Other dates are ignored. */
  existing: readonly Booking[]
  /** Injected so the function stays pure and testable. */
  now: Date
  /** Booking being edited: it must not conflict with itself. */
  excludeId?: string
  /** Zone in which "today" and "now" are read. Defaults to the room's. */
  timeZone?: string
}

/** Half-open intervals: 10:00–11:00 and 11:00–12:00 do not overlap. */
function intervalsOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && bStart < aEnd
}

/**
 * Checks every business rule. Returns all problems found (empty = valid),
 * so the UI can show them next to the right fields. The server runs the
 * same function and is the source of truth.
 */
export function validateBooking({
  input,
  existing,
  now,
  excludeId,
}: ValidateBookingParams): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const { date, start, end, title } = input

  if (title !== undefined && title.trim().length > TITLE_MAX_LENGTH) {
    issues.push({ code: 'TITLE_TOO_LONG', field: 'title' })
  }

  const dateOk = isValidDate(date)
  const startOk = isValidTime(start)
  const endOk = isValidTime(end)

  if (!dateOk) issues.push({ code: 'INVALID_DATE', field: 'date' })
  if (!startOk) issues.push({ code: 'INVALID_TIME', field: 'start' })
  if (!endOk) issues.push({ code: 'INVALID_TIME', field: 'end' })

  // The rules below need well-formed values.
  if (!dateOk || !startOk || !endOk) return issues

  const startMin = timeToMinutes(start)
  const endMin = timeToMinutes(end)

  // 1. Inside the working day.
  if (startMin < WORK_DAY_START_MINUTES || startMin > WORK_DAY_END_MINUTES) {
    issues.push({ code: 'OUT_OF_WORKING_HOURS', field: 'start' })
  }
  if (endMin < WORK_DAY_START_MINUTES || endMin > WORK_DAY_END_MINUTES) {
    issues.push({ code: 'OUT_OF_WORKING_HOURS', field: 'end' })
  }

  // 2–4. Order and duration.
  if (startMin >= endMin) {
    issues.push({ code: 'END_NOT_AFTER_START', field: 'end' })
  } else {
    const duration = endMin - startMin
    if (duration < MIN_DURATION_MINUTES) issues.push({ code: 'TOO_SHORT', field: 'end' })
    if (duration > MAX_DURATION_MINUTES) issues.push({ code: 'TOO_LONG', field: 'end' })
  }

  // 6. Not in the past (UTC). Lexicographic compare
  // is valid for YYYY-MM-DD.
  const today = utcDateOf(now)
  if (date < today) {
    issues.push({ code: 'IN_THE_PAST', field: 'date' })
  } else if (date === today && startMin < utcMinutesOfDay(now)) {
    issues.push({ code: 'IN_THE_PAST', field: 'start' })
  }

  // 5 + 7. No overlaps, ignoring the booking being edited.
  const conflicts = existing.filter(
    (booking) =>
      booking.id !== excludeId &&
      booking.date === date &&
      intervalsOverlap(
        startMin,
        endMin,
        timeToMinutes(booking.start),
        timeToMinutes(booking.end),
      ),
  )
  // Point at the field that lands inside the other booking: the start if it
  // does, otherwise the end (also when the new interval wraps the other one).
  const byField: Record<'start' | 'end', Booking[]> = { start: [], end: [] }
  for (const conflict of conflicts) {
    const conflictStart = timeToMinutes(conflict.start)
    const startInside = conflictStart <= startMin && startMin < timeToMinutes(conflict.end)
    byField[startInside ? 'start' : 'end'].push(conflict)
  }
  for (const field of ['start', 'end'] as const) {
    if (byField[field].length > 0) {
      issues.push({ code: 'OVERLAP', field, conflicts: byField[field] })
    }
  }

  return issues
}
