import { createMockFetch } from './handler'
import { createSeed } from './seed'
import { createBookingStore } from './storage'

const MOCK_LATENCY_MS = 400

/**
 * The app's mock server: bookings live in localStorage, so they survive a
 * reload and are shared between browser tabs of the same origin.
 */
export const mockFetch = createMockFetch({
  store: createBookingStore(window.localStorage, createSeed),
  latencyMs: MOCK_LATENCY_MS,
})

export { createMockFetch } from './handler'
export { createBookingStore } from './storage'
