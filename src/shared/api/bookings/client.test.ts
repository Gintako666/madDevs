import { beforeEach, describe, expect, it } from 'vitest'
import { createMockFetch } from '@/shared/mocks/handler'
import { createBookingStore, type StorageLike } from '@/shared/mocks/storage'
import {
  ApiError,
  ConflictError,
  NetworkError,
  NotFoundError,
  ValidationError,
} from '../errors'
import { configureApi } from '../http'
import { bookingsApi } from './client'
import type { Booking } from './contract'

const NOW = new Date('2026-12-17T10:10:00Z')
const DATE = '2026-12-18'

const existing: Booking = { id: 'a', date: DATE, start: '10:00', end: '11:00' }

function setup(seed: Booking[]) {
  const data = new Map<string, string>()
  const storage: StorageLike = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  }
  const store = createBookingStore(storage, () => seed)
  configureApi({ fetch: createMockFetch({ store, now: () => NOW }) })
  return store
}

describe('bookingsApi against the mock server', () => {
  beforeEach(() => {
    setup([existing])
  })

  it('lists, creates, updates and deletes', async () => {
    const created = await bookingsApi.create({ date: DATE, start: '12:00', end: '13:00' })
    expect(await bookingsApi.list(DATE)).toHaveLength(2)

    const updated = await bookingsApi.update(created.id, { end: '13:30' })
    expect(updated.end).toBe('13:30')

    await expect(bookingsApi.remove(created.id)).resolves.toBeUndefined()
    expect(await bookingsApi.list(DATE)).toEqual([existing])
  })

  it('throws ConflictError with the conflicting bookings', async () => {
    const error = await bookingsApi
      .create({ date: DATE, start: '10:30', end: '11:30' })
      .catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ConflictError)
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ConflictError).conflicts).toEqual([existing])
    expect((error as ConflictError).status).toBe(409)
  })

  it('throws ValidationError with the issues', async () => {
    const error = await bookingsApi
      .create({ date: DATE, start: '08:00', end: '08:10' })
      .catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ValidationError)
    const codes = (error as ValidationError).issues.map((issue) => issue.code)
    expect(codes).toContain('OUT_OF_WORKING_HOURS')
    expect(codes).toContain('TOO_SHORT')
  })

  it('throws NotFoundError for an unknown booking', async () => {
    await expect(bookingsApi.update('nope', { end: '11:30' })).rejects.toBeInstanceOf(NotFoundError)
    await expect(bookingsApi.remove('nope')).rejects.toBeInstanceOf(NotFoundError)
  })

  it('encodes the id in the path', async () => {
    await expect(bookingsApi.remove('a/b')).rejects.toBeInstanceOf(NotFoundError)
  })
})

describe('bookingsApi error mapping', () => {
  it('throws NetworkError when fetch itself fails', async () => {
    configureApi({ fetch: () => Promise.reject(new TypeError('Failed to fetch')) })

    const error = await bookingsApi.list(DATE).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(NetworkError)
    expect(error).not.toBeInstanceOf(ApiError)
  })

  it('throws a generic ApiError when the error body is not ours', async () => {
    configureApi({ fetch: () => Promise.resolve(new Response('<html>Bad gateway</html>', { status: 502 })) })

    const error = await bookingsApi.list(DATE).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 502, code: 'UNKNOWN' })
  })

  it('rethrows AbortError as is', async () => {
    const store = setup([])
    configureApi({
      fetch: createMockFetch({ store, latencyMs: 50, now: () => NOW }),
    })
    const controller = new AbortController()

    const pending = bookingsApi.list(DATE, controller.signal)
    controller.abort()

    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  })
})
