// @vitest-environment jsdom
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMockFetch } from '@/shared/mocks/handler'
import { createBookingStore, type BookingStore, type StorageLike } from '@/shared/mocks/storage'
import { ConflictError, ValidationError } from '../errors'
import { configureApi } from '../http'
import type { Booking } from './contract'
import { useBookings, useCreateBooking, useDeleteBooking, useUpdateBooking } from './hooks'

const NOW = new Date('2026-12-17T10:10:00Z')
const DATE = '2026-12-18'

const existing: Booking = { id: 'a', date: DATE, start: '10:00', end: '11:00' }

let store: BookingStore

beforeEach(() => {
  const data = new Map<string, string>()
  const storage: StorageLike = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  }
  store = createBookingStore(storage, () => [existing])
  configureApi({ fetch: createMockFetch({ store, now: () => NOW }) })
})

function renderApiHook<T>(hook: () => T) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return renderHook(hook, { wrapper })
}

describe('useBookings', () => {
  it('loads the bookings of the date', async () => {
    const { result } = renderApiHook(() => useBookings(DATE))

    expect(result.current.isPending).toBe(true)
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([existing])
  })

  it('returns an empty list for a free date', async () => {
    const { result } = renderApiHook(() => useBookings('2026-12-25'))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([])
  })
})

describe('mutations refresh the list', () => {
  it('useCreateBooking adds the booking to the list', async () => {
    const { result } = renderApiHook(() => ({
      list: useBookings(DATE),
      create: useCreateBooking(),
    }))
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true))

    await act(() =>
      result.current.create.mutateAsync({ date: DATE, start: '12:00', end: '13:00' }),
    )

    await waitFor(() => expect(result.current.list.data).toHaveLength(2))
  })

  it('useUpdateBooking changes the booking in the list', async () => {
    const { result } = renderApiHook(() => ({
      list: useBookings(DATE),
      update: useUpdateBooking(DATE),
    }))
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true))

    await act(() => result.current.update.mutateAsync({ id: 'a', data: { end: '11:30' } }))

    await waitFor(() => expect(result.current.list.data?.[0].end).toBe('11:30'))
  })

  it('useDeleteBooking removes the booking from the list', async () => {
    const { result } = renderApiHook(() => ({
      list: useBookings(DATE),
      remove: useDeleteBooking(DATE),
    }))
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true))

    await act(() => result.current.remove.mutateAsync('a'))

    await waitFor(() => expect(result.current.list.data).toEqual([]))
  })
})

describe('server conflicts (rule 8)', () => {
  it('exposes ConflictError and refreshes the list with the booking that caused it', async () => {
    const { result } = renderApiHook(() => ({
      list: useBookings(DATE),
      create: useCreateBooking(),
    }))
    await waitFor(() => expect(result.current.list.data).toEqual([existing]))

    // Someone else books 12:00–13:00 after our list was loaded.
    const other: Booking = { id: 'other', date: DATE, start: '12:00', end: '13:00' }
    store.saveAll([existing, other])

    let error: unknown
    await act(async () => {
      error = await result.current.create
        .mutateAsync({ date: DATE, start: '12:00', end: '13:00', title: 'Mine' })
        .catch((e: unknown) => e)
    })

    expect(error).toBeInstanceOf(ConflictError)
    expect((error as ConflictError).conflicts).toEqual([other])
    await waitFor(() => expect(result.current.list.data).toEqual([existing, other]))
    // The mutation keeps what the user sent, so the form can stay filled.
    expect(result.current.create.variables).toMatchObject({ title: 'Mine' })
    expect(result.current.create.error).toBeInstanceOf(ConflictError)
  })

  it('exposes ValidationError for invalid input', async () => {
    const { result } = renderApiHook(() => useCreateBooking())

    let error: unknown
    await act(async () => {
      error = await result.current
        .mutateAsync({ date: DATE, start: '10:00', end: '10:10' })
        .catch((e: unknown) => e)
    })

    expect(error).toBeInstanceOf(ValidationError)
  })
})

describe('targeted refresh', () => {
  it('moving a booking refreshes the date it left and the date it went to, nothing else', async () => {
    const OLD = DATE
    const NEW = '2026-12-19'
    const OTHER = '2026-12-25'
    const { result } = renderApiHook(() => ({
      old: useBookings(OLD),
      next: useBookings(NEW),
      other: useBookings(OTHER),
      update: useUpdateBooking(DATE),
    }))
    await waitFor(() => expect(result.current.other.isSuccess).toBe(true))
    await waitFor(() => expect(result.current.old.data).toHaveLength(1))
    const otherFetchedAt = result.current.other.dataUpdatedAt

    await act(() => result.current.update.mutateAsync({ id: 'a', data: { date: NEW } }))

    await waitFor(() => expect(result.current.old.data).toEqual([]))
    await waitFor(() => expect(result.current.next.data).toHaveLength(1))
    expect(result.current.other.dataUpdatedAt).toBe(otherFetchedAt)
  })

  it('deleting refreshes the list it was deleted from', async () => {
    const { result } = renderApiHook(() => ({ list: useBookings(DATE), remove: useDeleteBooking(DATE) }))
    await waitFor(() => expect(result.current.list.data).toHaveLength(1))

    await act(() => result.current.remove.mutateAsync('a'))

    await waitFor(() => expect(result.current.list.data).toEqual([]))
  })
})
