/**
 * Talk to the in-browser mock server (localStorage) instead of a real backend.
 * On by default; set VITE_USE_MOCK_API=false to call the real `/api`.
 */
export const USE_MOCK_API = import.meta.env.VITE_USE_MOCK_API !== 'false'

/**
 * Origin of the real backend, used when the mock is off. Requests keep their
 * `/api/bookings` paths; empty means the same origin as the app.
 */
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? ''
