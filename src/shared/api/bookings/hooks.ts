import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { bookingsApi } from './client'
import type { Booking, CreateBookingPayload, UpdateBookingPayload } from './contract'

export const bookingKeys = {
  all: ['bookings'] as const,
  list: (date: string) => [...bookingKeys.all, 'list', date] as const,
}

/** Bookings of one date, sorted by start. */
export function useBookings(date: string) {
  return useQuery({
    queryKey: bookingKeys.list(date),
    queryFn: ({ signal }) => bookingsApi.list(date, signal),
  })
}

/**
 * After any mutation, successful or not, only the lists it touches are
 * refetched: the date being worked on and, when a booking is moved, the date
 * it moved to. Other dates are left alone. This is what keeps the UI honest
 * after a 409: the booking that caused it shows up. Not awaited, so the
 * caller is not blocked by the refetch.
 */
function useRefreshBookings() {
  const queryClient = useQueryClient()
  return (...dates: readonly (string | undefined)[]) => {
    for (const date of new Set(dates)) {
      if (date) void queryClient.invalidateQueries({ queryKey: bookingKeys.list(date), exact: true })
    }
  }
}

export function useCreateBooking() {
  const refresh = useRefreshBookings()
  return useMutation({
    mutationFn: (payload: CreateBookingPayload) => bookingsApi.create(payload),
    onSettled: (_data, _error, payload) => refresh(payload.date),
  })
}

export type UpdateBookingVariables = { id: string; data: UpdateBookingPayload }

/** @param date The date whose list the booking is on now (the page being worked on). */
export function useUpdateBooking(date: string) {
  const refresh = useRefreshBookings()
  return useMutation({
    mutationFn: ({ id, data }: UpdateBookingVariables) => bookingsApi.update(id, data),
    onSettled: (_data, _error, { data }) => refresh(date, data.date),
  })
}

/**
 * Variable is the booking id.
 * @param date The date whose list the booking is on (the page being worked on).
 */
export function useDeleteBooking(date: string) {
  const refresh = useRefreshBookings()
  return useMutation({
    mutationFn: (id: Booking['id']) => bookingsApi.remove(id),
    onSettled: () => refresh(date),
  })
}
