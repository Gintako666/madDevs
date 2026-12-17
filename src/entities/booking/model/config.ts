import { timeToMinutes } from '@/shared/lib/time'

export const WORK_DAY_START = '09:00'
export const WORK_DAY_END = '18:00'

export const WORK_DAY_START_MINUTES = timeToMinutes(WORK_DAY_START)
export const WORK_DAY_END_MINUTES = timeToMinutes(WORK_DAY_END)

export const MIN_DURATION_MINUTES = 30
export const MAX_DURATION_MINUTES = 120

/** Step of the time pickers in the UI. The business rules do not require it. */
export const SLOT_STEP_MINUTES = 30

export const TITLE_MAX_LENGTH = 100
