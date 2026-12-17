// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useNow } from './use-now'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2030-05-10T10:00:20Z'))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useNow', () => {
  it('is rounded down to the minute', () => {
    const { result } = renderHook(() => useNow())
    expect(result.current.toISOString()).toBe('2030-05-10T10:00:00.000Z')
  })

  it('changes only when the minute changes, and is shared between components', () => {
    let renders = 0
    const { result } = renderHook(() => {
      renders += 1
      return useNow()
    })
    const second = renderHook(() => useNow())
    const first = result.current
    const rendersBefore = renders

    act(() => void vi.advanceTimersByTime(30_000)) // 10:00:50, same minute
    expect(result.current).toBe(first)
    expect(renders).toBe(rendersBefore)

    act(() => void vi.advanceTimersByTime(30_000)) // 10:01:20
    expect(result.current.toISOString()).toBe('2030-05-10T10:01:00.000Z')
    expect(second.result.current.getTime()).toBe(result.current.getTime())
  })
})
