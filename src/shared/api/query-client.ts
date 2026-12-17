import { QueryClient } from '@tanstack/react-query'
import { ApiError, type ApiRequestError } from './errors'

declare module '@tanstack/react-query' {
  interface Register {
    /** Every query and mutation fails with one of our typed errors. */
    defaultError: ApiRequestError
  }
}

const MAX_RETRIES = 2

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // The server's answer (4xx/5xx) will not change on retry. Only retry
        // when there was no answer at all.
        retry: (failureCount, error) =>
          !(error instanceof ApiError) && failureCount < MAX_RETRIES,
      },
      mutations: { retry: false },
    },
  })
}
