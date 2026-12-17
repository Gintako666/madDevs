import type { Booking } from '@/shared/api'
import { addDays, utcDateOf } from '@/shared/lib/time'

/** Demo data relative to "today", so the app is never empty on first run. */
export function createSeed(now: Date = new Date()): Booking[] {
  const today = utcDateOf(now)
  const tomorrow = addDays(today, 1)

  return [
    { id: crypto.randomUUID(), date: today, start: '10:00', end: '11:00', title: 'Sprint planning' },
    { id: crypto.randomUUID(), date: today, start: '15:00', end: '16:30', title: 'Client demo' },
    { id: crypto.randomUUID(), date: tomorrow, start: '09:30', end: '10:30', title: 'Team sync' },
    { id: crypto.randomUUID(), date: tomorrow, start: '13:00', end: '14:00', title: 'Retrospective' },
  ]
}
