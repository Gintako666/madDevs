import { useEffect } from 'react'
import { toast } from 'sonner'
import { useBookingDialog } from '@/entities/booking'
import { useBookings } from '@/shared/api'
import { useDialogBooking } from './use-dialog-booking'

/** Resolves the booking behind the open dialog (edit/delete) for the given date. */
export function useBookingDialogs(date: string) {
  const { dialog, close } = useBookingDialog()
  const bookings = useBookings(date)

  const bookingId = dialog?.type === 'new' ? undefined : dialog?.bookingId
  const booking = useDialogBooking(
    bookingId,
    bookings.data?.find((item) => item.id === bookingId),
  )

  // A link to a booking that does not exist (any more): say so and close.
  const missing = bookingId !== undefined && bookings.isSuccess && booking === undefined
  useEffect(() => {
    if (!missing) return
    toast.error('This booking no longer exists.')
    close()
  }, [missing, close])

  return { dialog, booking, close }
}
