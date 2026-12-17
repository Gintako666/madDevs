// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { configureApi } from '@/shared/api'
import { createMockFetch } from '@/shared/mocks/handler'
import { createBookingStore, type BookingStore, type StorageLike } from '@/shared/mocks/storage'
import { BookingsPage } from './BookingsPage'

const DATE = '2030-05-10'
const mine = { id: 'a', date: DATE, start: '10:00', end: '11:00', title: 'Standup' }
let store: BookingStore

function Location() {
  const { search, hash } = useLocation()
  return <output data-testid="location">{search + hash}</output>
}

function renderAt(url: string) {
  configureApi({ fetch: createMockFetch({ store, now: () => new Date('2026-12-17T10:00:00Z') }) })
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: (
          <>
            <BookingsPage />
            <Location />
          </>
        ),
      },
    ],
    { initialEntries: [url] },
  )
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

const location = () => screen.getByTestId('location').textContent

beforeAll(() => {
  // jsdom lacks what Radix relies on.
  Element.prototype.hasPointerCapture = () => false
  Element.prototype.setPointerCapture = () => {}
  Element.prototype.releasePointerCapture = () => {}
  Element.prototype.scrollIntoView = () => {}
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
})

beforeEach(() => {
  const data = new Map<string, string>()
  const storage: StorageLike = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  }
  store = createBookingStore(storage, () => [mine])
})

afterEach(cleanup)

describe('date in the URL', () => {
  it('shows the date from ?date', async () => {
    renderAt(`/?date=${DATE}`)
    expect(screen.getByText('Fri, May 10, 2030')).toBeTruthy()
    expect(await screen.findByText('Standup')).toBeTruthy()
  })

  it('writes the date to the URL when navigating', () => {
    renderAt(`/?date=${DATE}`)
    fireEvent.click(screen.getByRole('button', { name: 'Next day' }))
    expect(location()).toBe('?date=2030-05-11')
    expect(screen.getByText('Sat, May 11, 2030')).toBeTruthy()
  })

  it('falls back to today on a malformed date', () => {
    renderAt('/?date=nonsense')
    expect(screen.queryByText('Invalid Date')).toBeNull()
    expect(screen.getByRole('button', { name: 'Next day' })).toBeTruthy()
  })
})

describe('dialogs live in the URL', () => {
  it('opens the edit form from a link and keeps it after a "reload"', async () => {
    renderAt(`/?date=${DATE}&bookingId=a#edit-booking`)
    expect(await screen.findByRole('heading', { name: 'Edit booking' })).toBeTruthy()
    expect((screen.getByLabelText('Title (optional)') as HTMLInputElement).value).toBe('Standup')
  })

  it('opens the create form from #new-booking', async () => {
    renderAt(`/?date=${DATE}#new-booking`)
    expect(await screen.findByRole('heading', { name: 'New booking' })).toBeTruthy()
  })

  it('writes the booking id and hash when editing, and clears them on close', async () => {
    renderAt(`/?date=${DATE}`)
    fireEvent.click(await screen.findByRole('button', { name: 'Edit booking 10:00–11:00' }))

    expect(await screen.findByRole('heading', { name: 'Edit booking' })).toBeTruthy()
    expect(location()).toBe(`?date=${DATE}&bookingId=a#edit-booking`)

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Edit booking' })).toBeNull())
    expect(location()).toBe(`?date=${DATE}`)
  })

  it('opens the delete confirmation from the list', async () => {
    renderAt(`/?date=${DATE}`)
    fireEvent.click(await screen.findByRole('button', { name: 'Delete booking 10:00–11:00' }))
    expect(await screen.findByText('Delete booking?')).toBeTruthy()
    expect(location()).toBe(`?date=${DATE}&bookingId=a#delete-booking`)
  })

  it('drops a link to a booking that does not exist', async () => {
    renderAt(`/?date=${DATE}&bookingId=ghost#edit-booking`)
    await waitFor(() => expect(location()).toBe(`?date=${DATE}`))
    expect(screen.queryByRole('heading', { name: 'Edit booking' })).toBeNull()
  })
})

describe('booking deleted elsewhere while the form is open', () => {
  it('keeps the form open and explains, instead of closing it', async () => {
    renderAt(`/?date=${DATE}&bookingId=a#edit-booking`)
    await screen.findByRole('heading', { name: 'Edit booking' })

    store.saveAll([]) // deleted in another tab
    fireEvent.change(screen.getByLabelText('Title (optional)'), { target: { value: 'Renamed' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText(/Booking not found/)).toBeTruthy()
    // The list refreshed to empty, and the form is still there with the input.
    expect(await screen.findByText('No bookings')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Edit booking' })).toBeTruthy()
    expect((screen.getByLabelText('Title (optional)') as HTMLInputElement).value).toBe('Renamed')
  })
})

describe('new booking button', () => {
  it('is disabled on a past date', () => {
    renderAt('/?date=2020-01-01')
    expect((screen.getByRole('button', { name: 'New booking' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('is enabled on a free future date', () => {
    renderAt('/?date=2031-01-01')
    expect((screen.getByRole('button', { name: 'New booking' }) as HTMLButtonElement).disabled).toBe(false)
  })
})

describe('finished bookings', () => {
  it('cannot be edited or deleted', async () => {
    store.saveAll([{ id: 'old', date: '2020-01-01', start: '10:00', end: '11:00' }])
    renderAt('/?date=2020-01-01')
    const edit = await screen.findByRole('button', { name: 'Edit booking 10:00–11:00' })
    const remove = screen.getByRole('button', { name: 'Delete booking 10:00–11:00' })
    expect((edit as HTMLButtonElement).disabled).toBe(true)
    expect((remove as HTMLButtonElement).disabled).toBe(true)
  })
})
