// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { configureApi } from '@/shared/api'
import { createMockFetch } from '@/shared/mocks/handler'
import { createBookingStore, type BookingStore, type StorageLike } from '@/shared/mocks/storage'
import { BookingFormDialog } from './BookingFormDialog'

const DATE = '2030-05-10'
let store: BookingStore
const onClose = vi.fn()

beforeAll(() => {
  // jsdom lacks what Radix Select relies on.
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
  onClose.mockClear()
  const data = new Map<string, string>()
  const storage: StorageLike = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  }
  store = createBookingStore(storage, () => [])
  configureApi({
    fetch: createMockFetch({ store, now: () => new Date('2026-12-17T10:00:00Z') }),
  })
})

afterEach(cleanup)

function renderForm(booking?: Parameters<typeof BookingFormDialog>[0]['booking']) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <BookingFormDialog date={DATE} booking={booking} onClose={onClose} />
    </QueryClientProvider>,
  )
}

async function pick(label: string, option: string) {
  const trigger = screen.getByRole('combobox', { name: label })
  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' })
  fireEvent.click(await screen.findByRole('option', { name: option }))
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())
}

describe('BookingFormDialog', () => {
  it('shows validation errors after a failed submit and does not call the API', async () => {
    renderForm()
    fireEvent.click(screen.getByRole('button', { name: 'Create booking' }))

    expect(await screen.findAllByText('Select a time.')).toHaveLength(2)
    expect(await store.getAll()).toEqual([])
    expect(onClose).not.toHaveBeenCalled()
  })

  it('offers only fitting start times after the end is chosen first', async () => {
    renderForm()
    await pick('End', '12:00')

    const trigger = screen.getByRole('combobox', { name: 'Start' })
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' })
    const options = (await screen.findAllByRole('option')).map((option) => option.textContent)
    expect(options).toEqual(['10:00', '10:30', '11:00', '11:30'])
  })

  it('clears a chosen time with the clear button', async () => {
    renderForm()
    await pick('Start', '10:00')
    expect(within(screen.getByRole('combobox', { name: 'Start' })).getByText('10:00')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Clear start time' }))

    expect(within(screen.getByRole('combobox', { name: 'Start' })).queryByText('10:00')).toBeNull()
    expect(within(screen.getByRole('combobox', { name: 'Start' })).getByText('Select')).toBeTruthy()
  })

  it('creates a booking and closes', async () => {
    renderForm()
    await pick('Start', '10:00')
    await pick('End', '11:00')
    fireEvent.change(screen.getByLabelText('Title (optional)'), { target: { value: 'Standup' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create booking' }))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(store.getAll()).toMatchObject([{ date: DATE, start: '10:00', end: '11:00', title: 'Standup' }])
  })

  it('on 409 keeps the dialog and the input, and explains what happened', async () => {
    renderForm()
    await pick('Start', '10:00')
    await pick('End', '11:00')
    fireEvent.change(screen.getByLabelText('Title (optional)'), { target: { value: 'Mine' } })

    // Another tab books the slot after the form loaded its list.
    store.saveAll([{ id: 'other', date: DATE, start: '10:30', end: '11:30', title: 'Theirs' }])

    fireEvent.click(screen.getByRole('button', { name: 'Create booking' }))

    expect(await screen.findByText('This time was just taken')).toBeTruthy()
    expect(onClose).not.toHaveBeenCalled()
    expect(within(screen.getByRole('combobox', { name: 'Start' })).getByText('10:00')).toBeTruthy()
    expect(within(screen.getByRole('combobox', { name: 'End' })).getByText('11:00')).toBeTruthy()
    expect((screen.getByLabelText('Title (optional)') as HTMLInputElement).value).toBe('Mine')
    // The refreshed list now also marks the field.
    expect(await screen.findByText(/overlaps with another booking \(10:30–11:30\)/)).toBeTruthy()
  })

  it('does not report a conflict with the booking being edited', async () => {
    const mine = { id: 'mine', date: DATE, start: '10:00', end: '11:00', title: 'Mine' }
    store.saveAll([mine])
    renderForm(mine)
    await pick('End', '11:30')
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(store.getAll()).toMatchObject([{ id: 'mine', start: '10:00', end: '11:30' }])
  })

  it('moves focus to the first invalid field and links its error', async () => {
    renderForm()
    fireEvent.click(screen.getByRole('button', { name: 'Create booking' }))

    const start = screen.getByRole('combobox', { name: 'Start' })
    await waitFor(() => expect(document.activeElement).toBe(start))
    expect(start.getAttribute('aria-invalid')).toBe('true')
    const errorId = start.getAttribute('aria-describedby')
    expect(errorId).toBeTruthy()
    expect(document.getElementById(errorId!)?.textContent).toBe('Select a time.')
  })

  it('lets the user move a booking to another date', async () => {
    const mine = { id: 'mine', date: DATE, start: '10:00', end: '11:00', title: 'Mine' }
    store.saveAll([mine])
    renderForm(mine)

    fireEvent.click(screen.getByRole('button', { name: 'Next day' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(store.getAll()).toMatchObject([{ id: 'mine', date: '2030-05-11', start: '10:00', end: '11:00' }])
  })

  it('checks overlaps on the newly chosen date', async () => {
    const mine = { id: 'mine', date: DATE, start: '10:00', end: '11:00', title: 'Mine' }
    const other = { id: 'other', date: '2030-05-11', start: '10:30', end: '11:30', title: 'Other' }
    store.saveAll([mine, other])
    renderForm(mine)

    fireEvent.click(screen.getByRole('button', { name: 'Next day' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText(/overlaps with another booking \(10:30–11:30\)/)).toBeTruthy()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('shows times in the user time zone but sends UTC', async () => {
    vi.stubEnv('TZ', 'Europe/Kyiv') // UTC+3 in May (summer time)
    try {
      renderForm()
      await pick('Start', '13:00') // 10:00 UTC
      await pick('End', '14:00') // 11:00 UTC
      fireEvent.click(screen.getByRole('button', { name: 'Create booking' }))

      await waitFor(() => expect(onClose).toHaveBeenCalled())
      expect(store.getAll()).toMatchObject([{ start: '10:00', end: '11:00' }])
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('keeps only one dropdown open at a time', async () => {
    renderForm()
    const open = (name: string) =>
      fireEvent.pointerDown(screen.getByRole('combobox', { name, hidden: true }), {
        button: 0,
        ctrlKey: false,
        pointerType: 'mouse',
      })

    open('Start')
    expect(await screen.findAllByRole('listbox')).toHaveLength(1)
    open('End')
    // Never two at once, and the first one is closed.
    await waitFor(() =>
      expect(
        screen.getByRole('combobox', { name: 'Start', hidden: true }).getAttribute('aria-expanded'),
      ).toBe('false'),
    )
    expect(screen.queryAllByRole('listbox').length).toBeLessThanOrEqual(1)
  })
})
