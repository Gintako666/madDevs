import { TriangleAlert } from 'lucide-react'
import type { Booking, BookingField } from '@/shared/api'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel, FieldSet } from '@/shared/ui/field'
import { DatePicker } from '@/shared/ui/date-picker'
import { Input } from '@/shared/ui/input'
import { Spinner } from '@/shared/ui/spinner'
import { FIELD_ID, useBookingForm } from '../model/use-booking-form'
import { TimeSelect } from './TimeSelect'

const errorId = (field: BookingField) => `${FIELD_ID[field]}-error`

type Props = {
  /** Initial date of a new booking. Ignored when editing: the booking starts with its own date. */
  date: string
  /** Booking to edit. Omit to create a new one. */
  booking?: Booking
  onClose: () => void
}

/**
 * Create / edit form. Mount it to open it, unmount to close it: that resets
 * the state. The user's input lives in the hook, so it survives any server error.
 */
export function BookingFormDialog({ date, booking, onClose }: Props) {
  const form = useBookingForm({ date, booking, onClose })
  const { values, fieldMessages, isPending } = form

  return (
    <Dialog open onOpenChange={(open) => !open && !isPending && onClose()}>
      <DialogContent>
        <form onSubmit={form.submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{form.heading}</DialogTitle>
            <DialogDescription>Times are shown in your time zone ({form.timeZone}).</DialogDescription>
          </DialogHeader>

          {form.errorAlert && (
            <Alert variant="destructive">
              <TriangleAlert />
              <AlertTitle>{form.errorAlert.title}</AlertTitle>
              <AlertDescription>{form.errorAlert.description}</AlertDescription>
            </Alert>
          )}

          <FieldSet disabled={isPending} className="border-0 p-0">
            <FieldGroup>
              <Field data-invalid={fieldMessages.date !== undefined}>
                <FieldLabel htmlFor={FIELD_ID.date}>Date</FieldLabel>
                <DatePicker
                  id={FIELD_ID.date}
                  value={values.date}
                  today={form.today}
                  describedBy={fieldMessages.date ? errorId('date') : undefined}
                  onChange={form.changeDate}
                />
                {fieldMessages.date && <FieldError id={errorId('date')}>{fieldMessages.date}</FieldError>}
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field data-invalid={fieldMessages.start !== undefined}>
                  <FieldLabel htmlFor={FIELD_ID.start}>Start</FieldLabel>
                  <TimeSelect
                    id={FIELD_ID.start}
                    date={values.date}
                    name="start"
                    value={values.start}
                    invalid={fieldMessages.start !== undefined}
                    describedBy={fieldMessages.start ? errorId('start') : undefined}
                    {...form.startSelect}
                  />
                </Field>

                <Field data-invalid={fieldMessages.end !== undefined}>
                  <FieldLabel htmlFor={FIELD_ID.end}>End</FieldLabel>
                  <TimeSelect
                    id={FIELD_ID.end}
                    date={values.date}
                    name="end"
                    value={values.end}
                    invalid={fieldMessages.end !== undefined}
                    describedBy={fieldMessages.end ? errorId('end') : undefined}
                    {...form.endSelect}
                  />
                </Field>
              </div>
              {fieldMessages.start && <FieldError id={errorId('start')}>{fieldMessages.start}</FieldError>}
              {fieldMessages.end && <FieldError id={errorId('end')}>{fieldMessages.end}</FieldError>}

              <Field data-invalid={fieldMessages.title !== undefined}>
                <FieldLabel htmlFor={FIELD_ID.title}>Title (optional)</FieldLabel>
                <Input
                  id={FIELD_ID.title}
                  value={values.title}
                  onChange={(event) => form.change({ title: event.target.value })}
                  placeholder="e.g. Sprint planning"
                  aria-invalid={fieldMessages.title !== undefined}
                  aria-describedby={fieldMessages.title ? errorId('title') : undefined}
                />
                {fieldMessages.title && <FieldError id={errorId('title')}>{fieldMessages.title}</FieldError>}
              </Field>
            </FieldGroup>
          </FieldSet>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Spinner />}
              {form.submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
