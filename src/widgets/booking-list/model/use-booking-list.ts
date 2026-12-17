import { getBookingStatus } from '@/entities/booking'
import { useBookings, type Booking } from '@/shared/api'
import { formatUtcRange } from '@/shared/lib/time'
import { useNow } from '@/shared/lib/use-now'

/** Loads the bookings of a date and describes how each one should be shown. */
export function useBookingList(date: string) {
  const query = useBookings(date)
  const now = useNow()

  return {
    // Spread, not picked field by field: keeps `data` typed as defined once
    // `isPending` / `isError` have been ruled out.
    ...query,
    retry: () => void query.refetch(),
    /** Finished bookings cannot be edited or deleted. */
    describe: (booking: Booking) => {
      const status = getBookingStatus(booking, now)
      return {
        status,
        isFinished: status === 'past',
        label: formatUtcRange(booking.date, booking.start, booking.end),
      }
    },
  }
}
