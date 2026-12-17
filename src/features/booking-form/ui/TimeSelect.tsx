import { memo } from 'react'
import { X } from 'lucide-react'
import { formatUtcTime } from '@/shared/lib/time'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'

type Props = {
  id: string
  /** UTC date the times belong to; the labels are shown in the user's time zone. */
  date: string
  /** Shown as the accessible name of the clear button, e.g. "start". */
  name: string
  value: string
  options: readonly string[]
  invalid: boolean
  describedBy?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onChange: (value: string) => void
}

/** Time dropdown with a button that clears the choice. */
export const TimeSelect = memo(function TimeSelect({ id, date, name, value, options, invalid, describedBy, open, onOpenChange, onChange }: Props) {
  return (
    <div className="relative">
      <Select value={value} onValueChange={onChange} open={open} onOpenChange={onOpenChange}>
        <SelectTrigger id={id} className="w-full" aria-invalid={invalid} aria-describedby={describedBy}>
          <SelectValue placeholder="Select" />
        </SelectTrigger>
        <SelectContent>
          {options.map((time) => (
            <SelectItem key={time} value={time}>
              {formatUtcTime(date, time)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <button
        type="button"
        aria-label={`Clear ${name} time`}
        // Hidden, not unmounted, so the layout and focus order stay the same.
        className="absolute top-1/2 right-7 flex size-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none data-[empty=true]:invisible"
        data-empty={value === ''}
        tabIndex={value === '' ? -1 : 0}
        onClick={() => onChange('')}
      >
        <X className="size-3.5" />
      </button>
    </div>
  )
})
