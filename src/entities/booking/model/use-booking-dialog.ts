import { useCallback, useEffect, useRef } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'

/**
 * Which dialog is open lives in the URL, so a reload keeps it:
 *   /?date=2030-05-10#new-booking
 *   /?date=2030-05-10&bookingId=<id>#edit-booking
 *   /?date=2030-05-10&bookingId=<id>#delete-booking
 */
export type DialogState =
  | { type: 'new' }
  | { type: 'edit' | 'delete'; bookingId: string }

type DialogType = DialogState['type']

const HASH: Record<DialogType, string> = {
  new: '#new-booking',
  edit: '#edit-booking',
  delete: '#delete-booking',
}

const BOOKING_ID_PARAM = 'bookingId'

/** Marks history entries that opened a dialog, so closing can step back. */
const OPENED_BY_APP = { openedDialog: true }

function parseDialog(hash: string, bookingId: string | null): DialogState | null {
  if (hash === HASH.new) return { type: 'new' }
  if (bookingId === null) return null
  if (hash === HASH.edit) return { type: 'edit', bookingId }
  if (hash === HASH.delete) return { type: 'delete', bookingId }
  return null
}

export function useBookingDialog() {
  const { hash, state } = useLocation()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const dialog = parseDialog(hash, searchParams.get(BOOKING_ID_PARAM))

  // `open` and `close` read the current URL through a ref, so their identity
  // never changes. Memoized children that receive them are not re-rendered
  // every time the URL does.
  const latest = useRef({ navigate, searchParams, state })
  useEffect(() => {
    latest.current = { navigate, searchParams, state }
  })

  const open = useCallback((type: DialogType, bookingId?: string) => {
    const { navigate, searchParams } = latest.current
    const params = new URLSearchParams(searchParams)
    if (bookingId === undefined) params.delete(BOOKING_ID_PARAM)
    else params.set(BOOKING_ID_PARAM, bookingId)
    navigate({ search: `?${params}`, hash: HASH[type] }, { state: OPENED_BY_APP })
  }, [])

  const close = useCallback(() => {
    const { navigate, searchParams, state } = latest.current
    // Opened from the list: step back, so Back/Forward behave naturally.
    if ((state as typeof OPENED_BY_APP | null)?.openedDialog) {
      navigate(-1)
      return
    }
    // Opened by a direct link or a reload of a closed state: just clean the URL.
    const params = new URLSearchParams(searchParams)
    params.delete(BOOKING_ID_PARAM)
    navigate({ search: `?${params}`, hash: '' }, { replace: true })
  }, [])

  return { dialog, open, close }
}
