import type { ReactNode } from 'react'
import type { Booking } from '@/shared/api'
import { Badge } from '@/shared/ui/badge'
import { formatUtcTime, utcToLocal } from '@/shared/lib/time'
import { cn } from '@/shared/lib/utils'
import type { BookingStatus } from '../model/status'

const STATUS_LABEL: Record<BookingStatus, string> = {
  past: 'Past',
  ongoing: 'In progress',
  upcoming: 'Upcoming',
}

type Props = {
  booking: Booking
  status: BookingStatus
  /** Slot for actions (edit / delete), supplied by the feature layer. */
  actions?: ReactNode
}

export function BookingCard({ booking, status, actions }: Props) {
  // In the user's time zone a booking can fall on the neighbouring calendar day.
  const localDate = utcToLocal(booking.date, booking.start).date
  return (
    <article
      className={cn(
        'flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl border bg-card p-4 sm:flex-nowrap',
        status === 'past' && 'text-muted-foreground',
      )}
    >
      <div className="min-w-40 flex-1 space-y-1">
        <p className="text-base font-medium tabular-nums">
          <time dateTime={`${booking.date}T${booking.start}Z`}>
            {formatUtcTime(booking.date, booking.start)}
          </time>
          {' – '}
          <time dateTime={`${booking.date}T${booking.end}Z`}>
            {formatUtcTime(booking.date, booking.end)}
          </time>
          {localDate !== booking.date && (
            <span className="ml-2 text-xs font-normal text-muted-foreground">{localDate}</span>
          )}
        </p>
        <p className="truncate text-sm" title={booking.title}>{booking.title || 'Untitled'}</p>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <Badge variant={status === 'ongoing' ? 'default' : status === 'past' ? 'secondary' : 'outline'}>
          {STATUS_LABEL[status]}
        </Badge>
        {actions}
      </div>
    </article>
  )
}
