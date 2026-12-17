import { useCallback, useMemo, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import {
  ConflictError,
  useBookings,
  useCreateBooking,
  useUpdateBooking,
  ValidationError,
  type Booking,
  type BookingField,
  type BookingInput,
  type ValidationIssue,
} from '@/shared/api'
import { getIssueMessage, validateBooking } from '@/shared/lib/booking'
import { getErrorMessage } from '@/shared/lib/error-message'
import { formatUtcRange, getUserTimeZone, utcDateOf } from '@/shared/lib/time'
import { useNow } from '@/shared/lib/use-now'
import { getEndOptions, getStartOptions } from './slots'

type Params = {
  /** Initial date of a new booking. Ignored when editing: the booking starts with its own date. */
  date: string
  /** Booking to edit. Omit to create a new one. */
  booking?: Booking
  onClose: () => void
}

export type FormValues = { date: string; start: string; end: string; title: string }

/** DOM ids of the controls, so errors can be linked to them and focused. */
export const FIELD_ID: Record<BookingField, string> = {
  date: 'booking-date',
  start: 'booking-start',
  end: 'booking-end',
  title: 'booking-title',
}

/** Visual order of the fields: the first invalid one gets the focus. */
const FIELD_ORDER: BookingField[] = ['date', 'start', 'end', 'title']

function firstMessageByField(issues: ValidationIssue[]): Partial<Record<BookingField, string>> {
  const messages: Partial<Record<BookingField, string>> = {}
  for (const issue of issues) {
    messages[issue.field] ??= getIssueMessage(issue)
  }
  return messages
}

/** State and behaviour of the create / edit form. The component only renders it. */
export function useBookingForm({ date, booking, onClose }: Params) {
  const isEdit = booking !== undefined

  const [values, setValues] = useState<FormValues>({
    date: booking?.date ?? date,
    start: booking?.start ?? '',
    end: booking?.end ?? '',
    title: booking?.title ?? '',
  })
  // Only one dropdown may be open at a time.
  const [openSelect, setOpenSelect] = useState<'start' | 'end' | null>(null)
  // Errors appear after the first submit, then stay live.
  const [attempted, setAttempted] = useState(false)

  const { data: existing = [] } = useBookings(values.date)
  const create = useCreateBooking()
  const update = useUpdateBooking(booking?.date ?? date)
  const { error, isPending, reset } = isEdit ? update : create

  const now = useNow() // minute precision and stable between ticks
  const input: BookingInput = {
    date: values.date,
    start: values.start,
    end: values.end,
    title: values.title,
  }
  const clientIssues = validateBooking({ input, existing, now, excludeId: booking?.id })
  const serverIssues = error instanceof ValidationError ? error.issues : []
  const fieldMessages = firstMessageByField([
    ...(attempted ? clientIssues : []),
    ...serverIssues,
  ])

  // Recomputed only when what they depend on changes, not on every keystroke
  // in the title, so the selects below get the same array and skip rendering.
  const { start, end } = values
  const startOptions = useMemo(
    () => getStartOptions({ date: values.date, now, start, end }),
    [values.date, now, start, end],
  )
  const endOptions = useMemo(
    () => getEndOptions({ date: values.date, now, start, end }),
    [values.date, now, start, end],
  )

  // Stable callbacks, so memoized fields are not re-rendered by unrelated changes.
  const change = useCallback(
    (patch: Partial<FormValues>) => {
      setValues((current) => ({ ...current, ...patch }))
      reset() // the previous server answer no longer describes this input
    },
    [reset],
  )
  const changeDate = useCallback((date: string) => change({ date }), [change])
  const changeStart = useCallback((start: string) => change({ start }), [change])
  const changeEnd = useCallback((end: string) => change({ end }), [change])
  const setStartOpen = useCallback((open: boolean) => setOpenSelect(open ? 'start' : null), [])
  const setEndOpen = useCallback((open: boolean) => setOpenSelect(open ? 'end' : null), [])

  function submit(event: FormEvent) {
    event.preventDefault()
    setAttempted(true)
    if (clientIssues.length > 0) {
      const first = FIELD_ORDER.find((field) => clientIssues.some((issue) => issue.field === field))
      if (first) document.getElementById(FIELD_ID[first])?.focus()
      return
    }

    const onSuccess = () => {
      const moved = booking !== undefined && booking.date !== values.date
      toast.success(
        moved ? `Booking moved to ${values.date}` : isEdit ? 'Booking updated' : 'Booking created',
      )
      onClose()
    }
    if (booking) update.mutate({ id: booking.id, data: input }, { onSuccess })
    else create.mutate(input, { onSuccess })
  }

  // Server errors that belong to a field are shown there; the rest on top.
  const formError =
    error && !(error instanceof ValidationError && serverIssues.length > 0) ? error : null
  const errorAlert = formError && {
    title: formError instanceof ConflictError ? 'This time was just taken' : 'Could not save',
    description:
      getErrorMessage(formError) +
      (formError instanceof ConflictError
        ? ` Taken: ${formError.conflicts.map((c) => formatUtcRange(c.date, c.start, c.end)).join(', ')}. Your input is kept: pick another time.`
        : ''),
  }

  return {
    isEdit,
    isPending,
    heading: isEdit ? 'Edit booking' : 'New booking',
    submitLabel: isEdit ? 'Save changes' : 'Create booking',
    today: utcDateOf(now),
    timeZone: getUserTimeZone(),
    values,
    fieldMessages,
    // Props of the two time selects: only one can be open at a time.
    startSelect: {
      options: startOptions,
      open: openSelect === 'start',
      onOpenChange: setStartOpen,
      onChange: changeStart,
    },
    endSelect: {
      options: endOptions,
      open: openSelect === 'end',
      onOpenChange: setEndOpen,
      onChange: changeEnd,
    },
    errorAlert,
    change,
    changeDate,
    submit,
  }
}
