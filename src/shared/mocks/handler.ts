import {
  BOOKINGS_PATH,
  ERROR_STATUS,
  type ApiErrorBody,
  type Booking,
  type BookingInput,
  type ValidationIssue,
} from '@/shared/api'
import { validateBooking } from '@/shared/lib/booking'
import { isValidDate } from '@/shared/lib/time'
import type { BookingStore } from './storage'

type MockFetchOptions = {
  store: BookingStore
  /** Simulated network latency. */
  latencyMs?: number
  now?: () => Date
}

class HttpError extends Error {
  readonly body: ApiErrorBody

  constructor(body: ApiErrorBody) {
    super(body.error.message)
    this.body = body
  }
}

const fail = (code: 'BAD_REQUEST' | 'NOT_FOUND', message: string) =>
  new HttpError({ error: { code, message } })

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function errorResponse(body: ApiErrorBody): Response {
  return json(body, ERROR_STATUS[body.error.code])
}

function delay(ms: number, signal?: AbortSignal | null): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'))

    const timer = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(new DOMException('Aborted', 'AbortError'))
      },
      { once: true },
    )
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    throw fail('BAD_REQUEST', 'Request body must be valid JSON')
  }
  if (!isRecord(body)) throw fail('BAD_REQUEST', 'Request body must be a JSON object')

  for (const key of ['date', 'start', 'end', 'title']) {
    if (body[key] !== undefined && typeof body[key] !== 'string') {
      throw fail('BAD_REQUEST', `"${key}" must be a string`)
    }
  }
  return body
}

/** Trims the title; an empty one means "no title". */
function normalizeTitle(title: unknown): string | undefined {
  if (typeof title !== 'string') return undefined
  const trimmed = title.trim()
  return trimmed === '' ? undefined : trimmed
}

function byStart(a: Booking, b: Booking) {
  return a.start.localeCompare(b.start)
}

/**
 * A `fetch`-compatible function that behaves like the booking server: it
 * routes `/api/bookings`, validates the business rules and answers with the
 * same status codes and bodies a real API would (200/201/204/400/404/409/422).
 * The client gets it as its fetch implementation and cannot tell the difference.
 */
export function createMockFetch({
  store,
  latencyMs = 0,
  now = () => new Date(),
}: MockFetchOptions): typeof fetch {
  function check(input: BookingInput, existing: Booking[], excludeId?: string) {
    const issues = validateBooking({ input, existing, now: now(), excludeId })
    if (issues.length === 0) return

    const conflicts = issues.flatMap((issue: ValidationIssue) =>
      issue.code === 'OVERLAP' ? issue.conflicts : [],
    )
    const hasOtherIssues = issues.some((issue) => issue.code !== 'OVERLAP')

    // Overlap alone is a state conflict (409); anything else is invalid input (422).
    if (!hasOtherIssues) {
      throw new HttpError({
        error: {
          code: 'CONFLICT',
          message: 'The room is already booked for this time',
          conflicts,
        },
      })
    }
    throw new HttpError({
      error: { code: 'VALIDATION_FAILED', message: 'Booking is not valid', issues },
    })
  }

  async function list(url: URL): Promise<Response> {
    const date = url.searchParams.get('date') ?? ''
    if (!isValidDate(date)) {
      throw fail('BAD_REQUEST', 'Query parameter "date" must be YYYY-MM-DD')
    }
    const bookings = store
      .getAll()
      .filter((booking) => booking.date === date)
      .sort(byStart)
    return json(bookings, 200)
  }

  async function create(request: Request): Promise<Response> {
    const body = await readBody(request)
    const input: BookingInput = {
      date: String(body.date ?? ''),
      start: String(body.start ?? ''),
      end: String(body.end ?? ''),
      title: normalizeTitle(body.title),
    }

    // Read, validate and write happen with no await in between: atomic.
    const all = store.getAll()
    check(input, all)

    const created: Booking = { id: crypto.randomUUID(), ...input }
    store.saveAll([...all, created])
    return json(created, 201)
  }

  async function update(request: Request, id: string): Promise<Response> {
    const body = await readBody(request)
    const all = store.getAll()
    const current = all.find((booking) => booking.id === id)
    if (!current) throw fail('NOT_FOUND', `Booking "${id}" does not exist`)

    const input: BookingInput = {
      date: typeof body.date === 'string' ? body.date : current.date,
      start: typeof body.start === 'string' ? body.start : current.start,
      end: typeof body.end === 'string' ? body.end : current.end,
      title: 'title' in body ? normalizeTitle(body.title) : current.title,
    }
    check(input, all, id)

    const updated: Booking = { id, ...input }
    store.saveAll(all.map((booking) => (booking.id === id ? updated : booking)))
    return json(updated, 200)
  }

  async function remove(id: string): Promise<Response> {
    const all = store.getAll()
    if (!all.some((booking) => booking.id === id)) {
      throw fail('NOT_FOUND', `Booking "${id}" does not exist`)
    }
    store.saveAll(all.filter((booking) => booking.id !== id))
    return new Response(null, { status: 204 })
  }

  async function route(request: Request): Promise<Response> {
    const url = new URL(request.url)
    const { pathname } = url
    const method = request.method.toUpperCase()

    if (pathname === BOOKINGS_PATH) {
      if (method === 'GET') return list(url)
      if (method === 'POST') return create(request)
    } else if (pathname.startsWith(`${BOOKINGS_PATH}/`)) {
      const id = decodeURIComponent(pathname.slice(BOOKINGS_PATH.length + 1))
      if (method === 'PATCH') return update(request, id)
      if (method === 'DELETE') return remove(id)
    }
    throw fail('NOT_FOUND', `No route for ${method} ${pathname}`)
  }

  return async (input, init) => {
    const request = new Request(
      input instanceof Request ? input : new URL(String(input), 'http://mock.local'),
      init,
    )

    // Aborting (e.g. the user switched the date) rejects like a real fetch.
    await delay(latencyMs, request.signal)

    try {
      return await route(request)
    } catch (error) {
      if (error instanceof HttpError) return errorResponse(error.body)
      console.error('[mock api]', error)
      return errorResponse({ error: { code: 'INTERNAL', message: 'Unexpected server error' } })
    }
  }
}
