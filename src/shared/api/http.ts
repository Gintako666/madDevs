import { NetworkError, toApiError } from './errors'

let fetchImpl: typeof fetch = (input, init) => globalThis.fetch(input, init)
let baseUrl = ''

type ApiConfig = {
  /** Replaces `fetch`, e.g. with the in-browser mock server. */
  fetch?: typeof fetch
  /** Origin prepended to every path, e.g. `https://api.example.com`. Empty = same origin. */
  baseUrl?: string
}

/**
 * Configures the API layer. Requests always go to the same paths
 * (`/api/bookings`...); only where they end up changes:
 *  - mock: pass the mock server as `fetch`;
 *  - real backend: leave `fetch` alone and set `baseUrl`.
 */
export function configureApi(options: ApiConfig) {
  if (options.fetch) fetchImpl = options.fetch
  if (options.baseUrl !== undefined) baseUrl = options.baseUrl.replace(/\/+$/, '')
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  query?: Record<string, string>
  body?: unknown
  signal?: AbortSignal
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return null
  }
}

/**
 * Sends a JSON request and returns the parsed body. Failures are thrown as
 * typed errors: `NetworkError` (no response) or an `ApiError` subclass.
 * Aborting rethrows the original `AbortError`.
 */
export async function request<T>(
  path: string,
  { method = 'GET', query, body, signal }: RequestOptions = {},
): Promise<T> {
  const search = query ? `?${new URLSearchParams(query)}` : ''

  let response: Response
  try {
    response = await fetchImpl(`${baseUrl}${path}${search}`, {
      method,
      signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new NetworkError({ cause: error })
  }

  if (!response.ok) throw toApiError(response.status, await readJson(response))
  if (response.status === 204) return undefined as T

  return (await response.json()) as T
}
