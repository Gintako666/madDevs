import { memo, useCallback } from 'react'
import { CalendarX2, Pencil, Trash2, TriangleAlert } from 'lucide-react'
import { BookingCard, useBookingDialog, type BookingStatus } from '@/entities/booking'
import type { Booking } from '@/shared/api'
import { getErrorMessage } from '@/shared/lib/error-message'
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/shared/ui/empty'
import { Skeleton } from '@/shared/ui/skeleton'
import { useBookingList } from '../model/use-booking-list'

function BookingListSkeleton() {
  return (
    <div className="space-y-2" aria-busy="true" role="status" aria-label="Loading bookings">
      <Skeleton className="h-[76px] w-full" />
      <Skeleton className="h-[76px] w-full" />
      <Skeleton className="h-[76px] w-full" />
    </div>
  )
}

type BookingListErrorProps = { error: unknown; onRetry: () => void; retrying: boolean }

function BookingListError({ error, onRetry, retrying }: BookingListErrorProps) {
  return (
    <Alert variant="destructive">
      <TriangleAlert />
      <AlertTitle>Could not load bookings</AlertTitle>
      <AlertDescription>{getErrorMessage(error)}</AlertDescription>
      <AlertAction>
        <Button variant="outline" size="sm" onClick={onRetry} disabled={retrying}>
          Retry
        </Button>
      </AlertAction>
    </Alert>
  )
}

function BookingListEmpty() {
  return (
    <Empty role="status" className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CalendarX2 />
        </EmptyMedia>
        <EmptyTitle>No bookings</EmptyTitle>
        <EmptyDescription>The room is free on this date.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

type ItemProps = {
  booking: Booking
  status: BookingStatus
  /** Time range as the user reads it, e.g. "11:00–12:00". */
  label: string
  isFinished: boolean
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}

/**
 * One row. Memoized with plain props only, so a row re-renders when its own
 * booking or status changes, not on every refresh of the list or the URL.
 */
const BookingListItem = memo(function BookingListItem({
  booking,
  status,
  label,
  isFinished,
  onEdit,
  onDelete,
}: ItemProps) {
  return (
    <li>
      <BookingCard
        booking={booking}
        status={status}
        actions={
          <>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Edit booking ${label}`}
              disabled={isFinished}
              onClick={() => onEdit(booking.id)}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete booking ${label}`}
              disabled={isFinished}
              onClick={() => onDelete(booking.id)}
            >
              <Trash2 />
            </Button>
          </>
        }
      />
    </li>
  )
})

type Props = {
  /** YYYY-MM-DD */
  date: string
}

export const BookingList = memo(function BookingList({ date }: Props) {
  const list = useBookingList(date)
  const { open } = useBookingDialog()
  const edit = useCallback((id: string) => open('edit', id), [open])
  const remove = useCallback((id: string) => open('delete', id), [open])
  const { data, isPending, isError, isFetching } = list

  if (isPending) return <BookingListSkeleton />
  if (isError) {
    return <BookingListError error={list.error} onRetry={list.retry} retrying={isFetching} />
  }
  if (data.length === 0) return <BookingListEmpty />

  return (
    <>
      <p role="status" className="sr-only">
        {data.length === 1 ? '1 booking' : `${data.length} bookings`} on {date}
      </p>
      <ul className="space-y-2" aria-busy={isFetching}>
        {data.map((booking) => (
          <BookingListItem
            key={booking.id}
            booking={booking}
            {...list.describe(booking)}
            onEdit={edit}
            onDelete={remove}
          />
        ))}
      </ul>
    </>
  )
})
