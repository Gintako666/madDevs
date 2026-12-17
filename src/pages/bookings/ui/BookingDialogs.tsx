import { BookingFormDialog } from '@/features/booking-form'
import { DeleteBookingDialog } from '@/features/delete-booking'
import { useBookingDialogs } from '../model/use-booking-dialogs'

/** The create / edit / delete dialogs, driven by the URL. */
export function BookingDialogs({ date }: { date: string }) {
  const { dialog, booking, close } = useBookingDialogs(date)

  if (dialog?.type === 'new') return <BookingFormDialog date={date} onClose={close} />
  if (!booking) return null
  if (dialog?.type === 'edit') return <BookingFormDialog date={date} booking={booking} onClose={close} />
  if (dialog?.type === 'delete') return <DeleteBookingDialog booking={booking} onClose={close} />
  return null
}
