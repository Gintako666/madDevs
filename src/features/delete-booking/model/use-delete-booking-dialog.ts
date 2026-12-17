import { toast } from 'sonner'
import { NotFoundError, useDeleteBooking, type Booking } from '@/shared/api'
import { getErrorMessage } from '@/shared/lib/error-message'
import { formatUtcRange } from '@/shared/lib/time'

type Params = {
  booking: Booking
  onClose: () => void
}

/** State and behaviour of the delete confirmation. The component only renders it. */
export function useDeleteBookingDialog({ booking, onClose }: Params) {
  const { mutate, isPending, error } = useDeleteBooking(booking.date)

  function confirm() {
    mutate(booking.id, {
      onSuccess: () => {
        toast.success('Booking deleted')
        onClose()
      },
      onError: (deleteError) => {
        // Already gone (deleted in another tab): the goal is reached.
        if (deleteError instanceof NotFoundError) {
          toast.info('This booking was already deleted')
          onClose()
        }
      },
    })
  }

  // Not found is handled above (toast + close), so it is not shown as an error.
  const errorMessage = error && !(error instanceof NotFoundError) ? getErrorMessage(error) : null

  return {
    isPending,
    errorMessage,
    description: `${formatUtcRange(booking.date, booking.start, booking.end)}${booking.title ? `, ${booking.title}` : ''}. This cannot be undone.`,
    confirm,
    /** Closing is blocked while the request is running. */
    requestClose: () => {
      if (!isPending) onClose()
    },
  }
}
