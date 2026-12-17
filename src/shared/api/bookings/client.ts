import { request } from '../http'
import {
  BOOKINGS_PATH,
  type Booking,
  type CreateBookingPayload,
  type UpdateBookingPayload,
} from './contract'

/** Plain functions over the bookings endpoints. Hooks wrap these. */
export const bookingsApi = {
  list: (date: string, signal?: AbortSignal) =>
    request<Booking[]>(BOOKINGS_PATH, { query: { date }, signal }),

  create: (payload: CreateBookingPayload) =>
    request<Booking>(BOOKINGS_PATH, { method: 'POST', body: payload }),

  update: (id: string, payload: UpdateBookingPayload) =>
    request<Booking>(`${BOOKINGS_PATH}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    }),

  remove: (id: string) =>
    request<void>(`${BOOKINGS_PATH}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}
