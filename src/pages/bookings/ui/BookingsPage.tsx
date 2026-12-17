import { Plus } from 'lucide-react'
import { useBookingDialog } from '@/entities/booking'
import { WORK_DAY_END, WORK_DAY_START } from '@/shared/config'
import { formatUtcTime, getUserTimeZone } from '@/shared/lib/time'
import { Button } from '@/shared/ui/button'
import { DatePicker } from '@/shared/ui/date-picker'
import { BookingList } from '@/widgets/booking-list'
import { useBookingsPage } from '../model/use-bookings-page'
import { BookingDialogs } from './BookingDialogs'

export function BookingsPage() {
  const { date, today, setDate, canBook } = useBookingsPage()
  const { open } = useBookingDialog()

  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 p-4 sm:p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Meeting room booking</h1>
        <p className="text-sm text-muted-foreground">
          Working hours are {WORK_DAY_START}–{WORK_DAY_END} UTC, which is{' '}
          {formatUtcTime(date, WORK_DAY_START)}–{formatUtcTime(date, WORK_DAY_END)} in your time zone (
          {getUserTimeZone()}). Dates are UTC days.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <DatePicker value={date} onChange={setDate} today={today} />
        <Button disabled={!canBook} onClick={() => open('new')}>
          <Plus />
          New booking
        </Button>
      </div>

      <section aria-label="Bookings for the selected date">
        <BookingList date={date} />
      </section>

      <BookingDialogs date={date} />
    </main>
  )
}
