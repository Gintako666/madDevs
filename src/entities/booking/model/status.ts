import type { Booking } from '@/shared/api'
import { timeToMinutes, utcDateOf, utcMinutesOfDay } from '@/shared/lib/time'

export type BookingStatus = 'past' | 'ongoing' | 'upcoming'

/** Where the booking is relative to `now` (booking times are UTC). */
export function getBookingStatus(booking: Booking, now: Date): BookingStatus {
  const today = utcDateOf(now)
  if (booking.date < today) return 'past'
  if (booking.date > today) return 'upcoming'

  const minutes = utcMinutesOfDay(now)
  if (timeToMinutes(booking.end) <= minutes) return 'past'
  if (timeToMinutes(booking.start) <= minutes) return 'ongoing'
  return 'upcoming'
}
