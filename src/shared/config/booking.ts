import { isValidTime, timeToMinutes } from '@/shared/lib/time'

/**
 * Booking rules. Values come from `.env` (see VITE_* variables) and are
 * validated once on startup, so a typo fails loudly instead of silently
 * breaking the rules. This is the single place the rest of the app imports from.
 */

function readTime(name: keyof ImportMetaEnv): string {
  const value = import.meta.env[name]
  if (!isValidTime(value ?? '')) {
    throw new Error(`${name} must be HH:mm, got "${value}"`)
  }
  return value
}

function readPositiveInt(name: keyof ImportMetaEnv): number {
  const raw = import.meta.env[name]
  const value = Number(raw)
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer, got "${raw}"`)
  }
  return value
}

/** Working day, HH:mm in UTC. The UI converts it to the user's time zone. */
export const WORK_DAY_START = readTime('VITE_WORK_DAY_START')
export const WORK_DAY_END = readTime('VITE_WORK_DAY_END')

export const WORK_DAY_START_MINUTES = timeToMinutes(WORK_DAY_START)
export const WORK_DAY_END_MINUTES = timeToMinutes(WORK_DAY_END)

export const MIN_DURATION_MINUTES = readPositiveInt('VITE_MIN_DURATION_MINUTES')
export const MAX_DURATION_MINUTES = readPositiveInt('VITE_MAX_DURATION_MINUTES')

/** Step of the time pickers in the UI. The business rules do not require it. */
export const SLOT_STEP_MINUTES = readPositiveInt('VITE_SLOT_STEP_MINUTES')

if (WORK_DAY_START_MINUTES >= WORK_DAY_END_MINUTES) {
  throw new Error('VITE_WORK_DAY_START must be earlier than VITE_WORK_DAY_END')
}
if (MIN_DURATION_MINUTES > MAX_DURATION_MINUTES) {
  throw new Error('VITE_MIN_DURATION_MINUTES must not exceed VITE_MAX_DURATION_MINUTES')
}

/** Not configurable: a data constraint rather than a business rule. */
export const TITLE_MAX_LENGTH = 100
