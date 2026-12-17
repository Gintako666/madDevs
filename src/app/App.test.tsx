// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { NotFoundPage } from '@/pages/not-found'

afterEach(cleanup)

describe('unknown routes', () => {
  it('show the 404 page with a way back', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/123123?date=2026-12-18']}>
          <Routes>
            <Route path="/" element={<p>home</p>} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(screen.getByText('Page not found')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to bookings' }).getAttribute('href')).toBe('/')
  })
})
