/**
 * Date/time helpers.
 *
 * Dates are `YYYY-MM-DD` and times are `HH:mm`. In the API and in all business
 * rules they are UTC: the working day, "today" and "now" are UTC too. Only
 * what the user reads is converted to their own time zone (`formatUtc*`),
 * with dayjs (timezone plugin, backed by `Intl`), so DST is handled by the platform.
 */

import dayjs from 'dayjs'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import timezone from 'dayjs/plugin/timezone'
import utc from 'dayjs/plugin/utc'

dayjs.extend(customParseFormat)
dayjs.extend(utc)
dayjs.extend(timezone)

const DATE_FORMAT = 'YYYY-MM-DD'

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/

/** `HH:mm`, 00:00–23:59. */
export function isValidTime(value: string): boolean {
  return TIME_RE.test(value)
}

/** `YYYY-MM-DD` that is a real calendar date (rejects 2026-02-30). */
export function isValidDate(value: string): boolean {
  return dayjs(value, DATE_FORMAT, true).isValid()
}

/** `HH:mm` -> minutes since 00:00. Throws on malformed input. */
export function timeToMinutes(value: string): number {
  const match = TIME_RE.exec(value)
  if (!match) throw new Error(`Invalid time: "${value}"`)
  return Number(match[1]) * 60 + Number(match[2])
}

/** Minutes since 00:00 -> `HH:mm`. */
export function minutesToTime(minutes: number): string {
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0')
  const mm = String(minutes % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

/** Shifts a `YYYY-MM-DD` date by whole days. */
export function addDays(date: string, days: number): string {
  return dayjs.utc(date, DATE_FORMAT).add(days, 'day').format(DATE_FORMAT)
}

/** `YYYY-MM-DD` of the instant in UTC ("today" for the business rules). */
export function utcDateOf(instant: Date): string {
  return dayjs.utc(instant).format(DATE_FORMAT)
}

/** Minutes since 00:00 UTC of the instant. */
export function utcMinutesOfDay(instant: Date): number {
  const utcTime = dayjs.utc(instant)
  return utcTime.hour() * 60 + utcTime.minute()
}

/** The user's own IANA time zone, e.g. `Europe/Kyiv`. */
export function getUserTimeZone(): string {
  return dayjs.tz.guess()
}

/** A UTC date + time as the user sees it. */
export function utcToLocal(
  date: string,
  time: string,
  timeZone: string = getUserTimeZone(),
): { date: string; time: string } {
  const local = dayjs.utc(`${date} ${time}`, `${DATE_FORMAT} HH:mm`).tz(timeZone)
  return { date: local.format(DATE_FORMAT), time: local.format('HH:mm') }
}

/** `HH:mm` UTC on a UTC date -> `HH:mm` in the user's time zone. */
export function formatUtcTime(date: string, time: string, timeZone?: string): string {
  return utcToLocal(date, time, timeZone).time
}

/** `HH:mm–HH:mm` in the user's time zone. */
export function formatUtcRange(date: string, start: string, end: string, timeZone?: string): string {
  return `${formatUtcTime(date, start, timeZone)}–${formatUtcTime(date, end, timeZone)}`
}

/** Local calendar date of a `Date` -> `YYYY-MM-DD` (what a date picker returns). */
export function dateToString(date: Date): string {
  return dayjs(date).format(DATE_FORMAT)
}

/** `YYYY-MM-DD` -> local `Date` at noon (safe from DST shifts), for date pickers. */
export function stringToDate(date: string): Date {
  return dayjs(date, DATE_FORMAT).hour(12).toDate()
}
