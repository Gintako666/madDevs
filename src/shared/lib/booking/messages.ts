import type { ValidationIssue, ValidationIssueCode } from '@/shared/api'
import {
  MAX_DURATION_MINUTES,
  MIN_DURATION_MINUTES,
  TITLE_MAX_LENGTH,
  WORK_DAY_END,
  WORK_DAY_START,
} from '@/shared/config'
import { formatUtcRange } from '@/shared/lib/time'

const ISSUE_MESSAGES: Record<ValidationIssueCode, (issue: ValidationIssue) => string> = {
  INVALID_DATE: () => 'Select a valid date.',
  INVALID_TIME: () => 'Select a time.',
  OUT_OF_WORKING_HOURS: () => `Choose a time within working hours (${WORK_DAY_START}–${WORK_DAY_END} UTC).`,
  END_NOT_AFTER_START: () => 'End time must be after the start time.',
  TOO_SHORT: () => `Minimum duration is ${MIN_DURATION_MINUTES} minutes.`,
  TOO_LONG: () => `Maximum duration is ${MAX_DURATION_MINUTES} minutes.`,
  IN_THE_PAST: () => 'This time is in the past.',
  TITLE_TOO_LONG: () => `Title must be at most ${TITLE_MAX_LENGTH} characters.`,
  OVERLAP: (issue) =>
    issue.code === 'OVERLAP'
      ? `This time overlaps with another booking (${issue.conflicts
          .map((booking) => formatUtcRange(booking.date, booking.start, booking.end))
          .join(', ')}).`
      : '',
}

/** Text shown next to the form field a validation issue belongs to. */
export function getIssueMessage(issue: ValidationIssue): string {
  return ISSUE_MESSAGES[issue.code](issue)
}
