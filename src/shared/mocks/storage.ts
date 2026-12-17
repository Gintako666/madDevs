import type { Booking } from '@/shared/api'

/** The subset of `Storage` we use, so tests can pass an in-memory one. */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

export type BookingStore = {
  getAll(): Booking[]
  saveAll(bookings: Booking[]): void
}

export const STORAGE_KEY = 'maddevs:bookings'

function isBooking(value: unknown): value is Booking {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.id === 'string' &&
    typeof v.date === 'string' &&
    typeof v.start === 'string' &&
    typeof v.end === 'string' &&
    (v.title === undefined || typeof v.title === 'string')
  )
}

function parse(raw: string | null): Booking[] | null {
  if (raw === null) return null
  try {
    const data: unknown = JSON.parse(raw)
    return Array.isArray(data) && data.every(isBooking) ? data : null
  } catch {
    return null
  }
}

/**
 * Bookings persisted as JSON in a Storage. Missing or corrupted data is
 * replaced with the seed, so a broken localStorage never bricks the app.
 */
export function createBookingStore(
  storage: StorageLike,
  seed: () => Booking[] = () => [],
): BookingStore {
  function saveAll(bookings: Booking[]) {
    storage.setItem(STORAGE_KEY, JSON.stringify(bookings))
  }

  function getAll() {
    const stored = parse(storage.getItem(STORAGE_KEY))
    if (stored) return stored

    const initial = seed()
    saveAll(initial)
    return initial
  }

  return { getAll, saveAll }
}
