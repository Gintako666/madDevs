import type { Booking } from '@/shared/api'
import {
  MAX_DURATION_MINUTES,
  MIN_DURATION_MINUTES,
  SLOT_STEP_MINUTES,
  WORK_DAY_END_MINUTES,
  WORK_DAY_START_MINUTES,
} from '@/shared/config'
import { validateBooking } from '@/shared/lib/booking'
import { minutesToTime, timeToMinutes, utcDateOf, utcMinutesOfDay } from '@/shared/lib/time'

/** Every selectable time of the working day: 09:00, 09:30, ... 18:00. */
export const TIME_SLOTS: string[] = Array.from(
  { length: Math.floor((WORK_DAY_END_MINUTES - WORK_DAY_START_MINUTES) / SLOT_STEP_MINUTES) + 1 },
  (_, index) => minutesToTime(WORK_DAY_START_MINUTES + index * SLOT_STEP_MINUTES),
)

/** A start time that has already passed (UTC) cannot be booked. */
export function isStartInPast(date: string, start: string, now: Date): boolean {
  const today = utcDateOf(now)
  if (date < today) return true
  if (date > today) return false
  return timeToMinutes(start) < utcMinutesOfDay(now)
}

/** Whether `start`–`end` is in order and within the min/max duration. */
export function isDurationAllowed(start: string, end: string): boolean {
  const duration = timeToMinutes(end) - timeToMinutes(start)
  return duration >= MIN_DURATION_MINUTES && duration <= MAX_DURATION_MINUTES
}

type OptionsParams = {
  date: string
  now: Date
  /** The other end of the interval, if already chosen. */
  start: string
  end: string
}

/**
 * Times the user can pick, given what is already chosen. Unavailable times are
 * left out, not just greyed. The current value is always kept so the field
 * never goes blank.
 */
export function getStartOptions({ date, now, start, end }: OptionsParams): string[] {
  return TIME_SLOTS.slice(0, -1).filter(
    (time) =>
      time === start ||
      (!isStartInPast(date, time, now) && (!end || isDurationAllowed(time, end))),
  )
}

export function getEndOptions({ start, end }: OptionsParams): string[] {
  return TIME_SLOTS.slice(1).filter(
    (time) => time === end || !start || isDurationAllowed(start, time),
  )
}

/** Whether a booking of the minimum length still fits on the date. */
export function hasFreeSlot(date: string, existing: readonly Booking[], now: Date): boolean {
  return TIME_SLOTS.slice(0, -1).some((start) => {
    const end = minutesToTime(timeToMinutes(start) + MIN_DURATION_MINUTES)
    return (
      validateBooking({ input: { date, start, end }, existing, now }).length === 0
    )
  })
}
