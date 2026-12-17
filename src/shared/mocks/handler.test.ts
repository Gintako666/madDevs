import { beforeEach, describe, expect, it } from 'vitest'
import type { ApiErrorBody, Booking } from '@/shared/api'
import { createMockFetch } from './handler'
import { createBookingStore, STORAGE_KEY, type StorageLike } from './storage'

// Thursday, 10:10 UTC. The mock reads "now" in UTC here.
const NOW = new Date('2026-12-17T10:10:00Z')
const TOMORROW = '2026-12-18'

function memoryStorage(initial?: string): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>()
  if (initial !== undefined) data.set(STORAGE_KEY, initial)
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  }
}

function setup(seed: Booking[] = []) {
  const storage = memoryStorage(JSON.stringify(seed))
  const store = createBookingStore(storage)
  const api = createMockFetch({ store, now: () => NOW })

  const call = (method: string, path: string, body?: unknown) =>
    api(path, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' },
    })

  return { store, storage, call }
}

const existing: Booking = {
  id: 'a',
  date: TOMORROW,
  start: '10:00',
  end: '11:00',
  title: 'Standup',
}

describe('mock API', () => {
  let ctx: ReturnType<typeof setup>
  beforeEach(() => {
    ctx = setup([existing])
  })

  describe('GET /api/bookings', () => {
    it('returns bookings of the date sorted by start', async () => {
      ctx.store.saveAll([
        { id: 'late', date: TOMORROW, start: '15:00', end: '16:00' },
        existing,
        { id: 'other', date: '2026-12-19', start: '09:00', end: '10:00' },
      ])

      const res = await ctx.call('GET', `/api/bookings?date=${TOMORROW}`)

      expect(res.status).toBe(200)
      const ids = ((await res.json()) as Booking[]).map((b) => b.id)
      expect(ids).toEqual(['a', 'late'])
    })

    it('returns an empty list for a free date', async () => {
      const res = await ctx.call('GET', '/api/bookings?date=2026-12-25')
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual([])
    })

    it.each(['', '?date=tomorrow', '?date=2026-02-30'])('400 for bad query "%s"', async (query) => {
      const res = await ctx.call('GET', `/api/bookings${query}`)
      expect(res.status).toBe(400)
    })
  })

  describe('POST /api/bookings', () => {
    it('creates a booking and persists it', async () => {
      const res = await ctx.call('POST', '/api/bookings', {
        date: TOMORROW,
        start: '11:00',
        end: '12:00',
        title: '  Retro  ',
      })

      expect(res.status).toBe(201)
      const created = (await res.json()) as Booking
      expect(created).toMatchObject({ date: TOMORROW, start: '11:00', end: '12:00', title: 'Retro' })
      expect(created.id).toBeTruthy()
      expect(ctx.store.getAll()).toHaveLength(2)
    })

    it('409 with the conflicting bookings on overlap', async () => {
      const res = await ctx.call('POST', '/api/bookings', {
        date: TOMORROW,
        start: '10:30',
        end: '11:30',
      })

      expect(res.status).toBe(409)
      const body = (await res.json()) as ApiErrorBody
      expect(body.error).toMatchObject({ code: 'CONFLICT', conflicts: [existing] })
      expect(ctx.store.getAll()).toHaveLength(1)
    })

    it('allows touching boundaries', async () => {
      const res = await ctx.call('POST', '/api/bookings', {
        date: TOMORROW,
        start: '11:00',
        end: '11:30',
      })
      expect(res.status).toBe(201)
    })

    it('422 with issues for rule violations', async () => {
      const res = await ctx.call('POST', '/api/bookings', {
        date: TOMORROW,
        start: '10:00',
        end: '13:00',
      })

      expect(res.status).toBe(422)
      const body = (await res.json()) as ApiErrorBody
      expect(body.error.code).toBe('VALIDATION_FAILED')
      // Both rules fail: too long and overlapping. Invalid input wins over conflict.
      expect(JSON.stringify(body)).toContain('TOO_LONG')
    })

    it('422 for a booking in the past', async () => {
      const res = await ctx.call('POST', '/api/bookings', {
        date: '2026-12-17',
        start: '10:00',
        end: '11:00',
      })
      expect(res.status).toBe(422)
    })

    it('400 for broken JSON and wrong field types', async () => {
      const broken = await ctx.call('POST', '/api/bookings', undefined)
      expect(broken.status).toBe(400)

      const wrongType = await ctx.call('POST', '/api/bookings', { date: 1, start: '10:00', end: '11:00' })
      expect(wrongType.status).toBe(400)
    })

    it('422 when required fields are missing', async () => {
      const res = await ctx.call('POST', '/api/bookings', { date: TOMORROW })
      expect(res.status).toBe(422)
    })
  })

  describe('PATCH /api/bookings/:id', () => {
    it('updates only the given fields', async () => {
      const res = await ctx.call('PATCH', '/api/bookings/a', { end: '11:30' })

      expect(res.status).toBe(200)
      expect(await res.json()).toEqual({ ...existing, end: '11:30' })
    })

    it('does not conflict with itself', async () => {
      const res = await ctx.call('PATCH', '/api/bookings/a', { start: '10:00', end: '10:30' })
      expect(res.status).toBe(200)
    })

    it('409 when moved onto another booking', async () => {
      ctx.store.saveAll([existing, { id: 'b', date: TOMORROW, start: '12:00', end: '13:00' }])

      const res = await ctx.call('PATCH', '/api/bookings/a', { start: '11:30', end: '12:30' })

      expect(res.status).toBe(409)
      const body = (await res.json()) as ApiErrorBody
      expect(body.error).toMatchObject({ code: 'CONFLICT' })
    })

    it('clears the title with an empty string', async () => {
      const res = await ctx.call('PATCH', '/api/bookings/a', { title: '' })
      expect(((await res.json()) as Booking).title).toBeUndefined()
    })

    it('404 for an unknown id', async () => {
      const res = await ctx.call('PATCH', '/api/bookings/nope', { end: '11:30' })
      expect(res.status).toBe(404)
    })
  })

  describe('DELETE /api/bookings/:id', () => {
    it('removes the booking', async () => {
      const res = await ctx.call('DELETE', '/api/bookings/a')

      expect(res.status).toBe(204)
      expect(ctx.store.getAll()).toEqual([])
    })

    it('404 when it is already gone', async () => {
      await ctx.call('DELETE', '/api/bookings/a')
      const res = await ctx.call('DELETE', '/api/bookings/a')
      expect(res.status).toBe(404)
    })
  })

  describe('routing', () => {
    it('404 for unknown routes and methods', async () => {
      expect((await ctx.call('GET', '/api/rooms')).status).toBe(404)
      expect((await ctx.call('PUT', '/api/bookings')).status).toBe(404)
    })
  })

  describe('latency and aborting', () => {
    it('rejects with AbortError when the request is aborted', async () => {
      const store = createBookingStore(memoryStorage('[]'))
      const api = createMockFetch({ store, latencyMs: 50, now: () => NOW })
      const controller = new AbortController()

      const pending = api(`/api/bookings?date=${TOMORROW}`, { signal: controller.signal })
      controller.abort()

      await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
    })
  })
})

describe('booking store', () => {
  it('seeds an empty storage and persists the seed', () => {
    const storage = memoryStorage()
    const seed: Booking[] = [{ id: 's', date: TOMORROW, start: '09:00', end: '10:00' }]

    const store = createBookingStore(storage, () => seed)

    expect(store.getAll()).toEqual(seed)
    expect(storage.data.get(STORAGE_KEY)).toBe(JSON.stringify(seed))
  })

  it.each(['not json', '{"a":1}', '[{"id":1}]'])('recovers from corrupted data: %s', (raw) => {
    const store = createBookingStore(memoryStorage(raw), () => [])
    expect(store.getAll()).toEqual([])
  })
})
