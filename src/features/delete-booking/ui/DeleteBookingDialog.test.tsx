// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { configureApi } from '@/shared/api'
import { createMockFetch } from '@/shared/mocks/handler'
import { createBookingStore, type BookingStore, type StorageLike } from '@/shared/mocks/storage'
import { DeleteBookingDialog } from './DeleteBookingDialog'

const booking = { id: 'a', date: '2030-05-10', start: '10:00', end: '11:00', title: 'Standup' }
const onClose = vi.fn()
let store: BookingStore

function renderDialog() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DeleteBookingDialog booking={booking} onClose={onClose} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  onClose.mockClear()
  const data = new Map<string, string>()
  const storage: StorageLike = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  }
  store = createBookingStore(storage, () => [booking])
  configureApi({ fetch: createMockFetch({ store, now: () => new Date('2026-12-17T10:00:00Z') }) })
})

afterEach(cleanup)

describe('DeleteBookingDialog', () => {
  it('deletes after confirmation and closes', async () => {
    renderDialog()
    expect(screen.getByText(/10:00–11:00, Standup/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(store.getAll()).toEqual([])
  })

  it('treats an already deleted booking as done', async () => {
    store.saveAll([])
    renderDialog()
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
  })

  it('does not delete on cancel', () => {
    renderDialog()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(store.getAll()).toHaveLength(1)
  })
})
