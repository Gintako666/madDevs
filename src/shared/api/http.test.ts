import { afterEach, describe, expect, it, vi } from 'vitest'
import { configureApi, request } from './http'

describe('request', () => {
  afterEach(() => configureApi({ baseUrl: '' }))

  it('sends the same path to the configured base URL', async () => {
    const fetchMock = vi.fn(async () => Response.json([]))
    configureApi({ fetch: fetchMock as unknown as typeof fetch, baseUrl: 'https://api.example.com/' })

    await request('/api/bookings', { query: { date: '2030-01-01' } })

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/api/bookings?date=2030-01-01',
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('uses a relative path when there is no base URL', async () => {
    const fetchMock = vi.fn(async () => Response.json([]))
    configureApi({ fetch: fetchMock as unknown as typeof fetch, baseUrl: '' })

    await request('/api/bookings')

    expect(fetchMock).toHaveBeenCalledWith('/api/bookings', expect.anything())
  })
})
