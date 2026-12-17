import type { Booking } from '@/shared/api'
import { Alert, AlertDescription } from '@/shared/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog'
import { Spinner } from '@/shared/ui/spinner'
import { useDeleteBookingDialog } from '../model/use-delete-booking-dialog'

type Props = {
  booking: Booking
  onClose: () => void
}

/** Confirmation before deleting. Mount it to open it, unmount to close it. */
export function DeleteBookingDialog({ booking, onClose }: Props) {
  const dialog = useDeleteBookingDialog({ booking, onClose })

  return (
    <AlertDialog open onOpenChange={(open) => !open && dialog.requestClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete booking?</AlertDialogTitle>
          <AlertDialogDescription>{dialog.description}</AlertDialogDescription>
        </AlertDialogHeader>

        {dialog.errorMessage && (
          <Alert variant="destructive">
            <AlertDescription>{dialog.errorMessage}</AlertDescription>
          </Alert>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={dialog.isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={dialog.isPending}
            onClick={(event) => {
              event.preventDefault() // stay open until the server answers
              dialog.confirm()
            }}
          >
            {dialog.isPending && <Spinner />}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
