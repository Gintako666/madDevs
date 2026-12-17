import { useCallback } from 'react'
import { useSearchParams } from 'react-router'
import { hasFreeSlot } from '@/features/booking-form'
import { useBookings } from '@/shared/api'
import { isValidDate, utcDateOf } from '@/shared/lib/time'
import { useNow } from '@/shared/lib/use-now'

/** The selected date (kept in the URL) and whether a new booking can still be made on it. */
export function useBookingsPage() {
  const now = useNow()
  const today = utcDateOf(now)

  // The selected date lives in the URL (?date=YYYY-MM-DD), so it survives a
  // reload and can be shared. A missing or malformed value falls back to today.
  const [searchParams, setSearchParams] = useSearchParams()
  const dateParam = searchParams.get('date')
  const date = dateParam !== null && isValidDate(dateParam) ? dateParam : today

  // Stable, so the memoized DatePicker is not re-rendered together with the page.
  const setDate = useCallback(
    (next: string) => {
      setSearchParams((prev) => {
        const params = new URLSearchParams(prev)
        params.set('date', next)
        return params
      })
    },
    [setSearchParams],
  )

  const bookings = useBookings(date)

  return {
    date,
    today,
    setDate,
    canBook: date >= today && hasFreeSlot(date, bookings.data ?? [], now),
  }
}
