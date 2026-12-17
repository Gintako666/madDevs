import { describe, expect, it } from 'vitest'
import { getBookingStatus } from './status'

const booking = { id: '1', date: '2030-05-10', start: '10:00', end: '11:00' }
const at = (iso: string) => new Date(iso)

describe('getBookingStatus', () => {
  it('is upcoming before the start', () => {
    expect(getBookingStatus(booking, at('2030-05-10T09:59:00Z'))).toBe('upcoming')
  })
  it('is ongoing from the start until the end (end exclusive)', () => {
    expect(getBookingStatus(booking, at('2030-05-10T10:00:00Z'))).toBe('ongoing')
    expect(getBookingStatus(booking, at('2030-05-10T10:59:00Z'))).toBe('ongoing')
    expect(getBookingStatus(booking, at('2030-05-10T11:00:00Z'))).toBe('past')
  })
  it('handles other days', () => {
    expect(getBookingStatus(booking, at('2030-05-11T00:00:00Z'))).toBe('past')
    expect(getBookingStatus(booking, at('2030-05-09T23:59:00Z'))).toBe('upcoming')
  })
})
