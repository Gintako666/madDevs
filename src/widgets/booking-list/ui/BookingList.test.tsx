// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { configureApi } from '@/shared/api'
import { BookingList } from './BookingList'

const DATE = '2030-05-10'

function renderList(fetchImpl: typeof fetch) {
  configureApi({ fetch: fetchImpl })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter>
      <QueryClientProvider client={client}>
        <BookingList date={DATE} />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

afterEach(cleanup)

describe('BookingList', () => {
  it('shows a loading state, then the bookings', async () => {
    const data = [{ id: '1', date: DATE, start: '10:00', end: '11:00', title: 'Standup' }]
    renderList((async () => Response.json(data)) as unknown as typeof fetch)

    expect(screen.getByRole('status', { name: 'Loading bookings' })).toBeTruthy()
    expect(await screen.findByText('Standup')).toBeTruthy()
    expect(screen.getByText('Upcoming')).toBeTruthy()
    // Announced to screen readers when the list changes.
    expect(screen.getByRole('status').textContent).toBe('1 booking on 2030-05-10')
  })

  it('shows an empty state', async () => {
    renderList((async () => Response.json([])) as unknown as typeof fetch)
    expect(await screen.findByText('No bookings')).toBeTruthy()
  })

  it('shows an error with a retry button that works', async () => {
    let fail = true
    renderList((async () =>
      fail ? Response.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 }) : Response.json([])) as unknown as typeof fetch)

    expect(await screen.findByText('Could not load bookings')).toBeTruthy()
    expect(screen.getByText(/Server error/)).toBeTruthy()

    fail = false
    screen.getByRole('button', { name: 'Retry' }).click()
    await waitFor(() => expect(screen.getByText('No bookings')).toBeTruthy())
  })

  it('reports a network failure', async () => {
    renderList((async () => {
      throw new TypeError('Failed to fetch')
    }) as unknown as typeof fetch)
    expect(await screen.findByText(/Could not reach the server/)).toBeTruthy()
  })
})
