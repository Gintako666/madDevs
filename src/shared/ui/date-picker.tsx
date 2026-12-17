import { memo, useState } from 'react'
import dayjs from 'dayjs'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, dateToString, stringToDate } from '@/shared/lib/time'
import { Button } from './button'
import { Calendar } from './calendar'
import { Popover, PopoverContent, PopoverTrigger } from './popover'

type DatePickerProps = {
  /** Id of the button that opens the calendar, so a label can point at it. */
  id?: string
  describedBy?: string
  /** YYYY-MM-DD */
  value: string
  onChange: (date: string) => void
  /** YYYY-MM-DD of "today" for the "Today" button. */
  today: string
}

/** Day-by-day navigation plus a calendar popover. Works with `YYYY-MM-DD` strings. */
export const DatePicker = memo(function DatePicker({
  id,
  describedBy,
  value,
  onChange,
  today,
}: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const selected = stringToDate(value)

  return (
    // The size never depends on the chosen date: the date button has a fixed
    // width (fluid on phones), the calendar always shows six weeks, and the
    // "Today" button is disabled rather than hidden. Never wraps; on phones
    // the day arrows are dropped to leave room for the date.
    <div className="flex items-center gap-2" role="group" aria-label="Select date">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="hidden sm:inline-flex"
        aria-label="Previous day"
        onClick={() => onChange(addDays(value, -1))}
      >
        <ChevronLeft />
      </Button>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            id={id}
            aria-describedby={describedBy}
            variant="outline"
            className="min-w-0 flex-1 justify-start sm:w-44 sm:flex-none"
          >
            <CalendarDays />
            <span className="truncate">{dayjs(selected).format('ddd, MMM D, YYYY')}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            required
            fixedWeeks
            selected={selected}
            defaultMonth={selected}
            onSelect={(date) => {
              onChange(dateToString(date))
              setOpen(false)
            }}
          />
        </PopoverContent>
      </Popover>

      <Button
        type="button"
        variant="outline"
        size="icon"
        className="hidden sm:inline-flex"
        aria-label="Next day"
        onClick={() => onChange(addDays(value, 1))}
      >
        <ChevronRight />
      </Button>

      <Button
        type="button"
        variant="ghost"
        className="shrink-0"
        disabled={value === today}
        onClick={() => onChange(today)}
      >
        Today
      </Button>
    </div>
  )
})
