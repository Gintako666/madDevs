import { useState } from 'react'
import type { Booking } from '@/shared/api'

/**
 * The booking a dialog works on, remembered from the moment it was found in
 * the list. If the list refreshes and the booking is gone (deleted in another
 * tab), the dialog keeps its data and can show the server's answer instead of
 * vanishing.
 */
export function useDialogBooking(bookingId: string | undefined, found: Booking | undefined) {
  const [snapshot, setSnapshot] = useState<Booking>()

  if (bookingId === undefined) {
    if (snapshot) setSnapshot(undefined)
  } else if (found && snapshot?.id !== bookingId) {
    setSnapshot(found)
  }

  return snapshot?.id === bookingId ? snapshot : undefined
}
