/**
 * Date/time helpers. The whole app works in UTC: dates are `YYYY-MM-DD`,
 * times are `HH:mm`, and "now" is always read through the UTC getters.
 */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/

/** `HH:mm`, 00:00–23:59. */
export function isValidTime(value: string): boolean {
  return TIME_RE.test(value)
}

/** `YYYY-MM-DD` that is a real calendar date (rejects 2026-02-30). */
export function isValidDate(value: string): boolean {
  const match = DATE_RE.exec(value)
  if (!match) return false

  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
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

/** `YYYY-MM-DD` of the given instant, in UTC. */
export function toUtcDateString(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/** Minutes elapsed since 00:00 UTC on the given instant's date. */
export function utcMinutesOfDay(date: Date): number {
  return date.getUTCHours() * 60 + date.getUTCMinutes()
}
