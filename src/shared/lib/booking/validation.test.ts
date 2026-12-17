import { describe, expect, it } from 'vitest'
import type { Booking, BookingInput, ValidationIssueCode } from '@/shared/api'
import { validateBooking } from './validation'

// Thursday, 10:10 UTC. "Now" is always read in UTC.
const NOW = new Date('2026-12-17T10:10:00Z')
const TODAY = '2026-12-17'
const TOMORROW = '2026-12-18'
const YESTERDAY = '2026-12-16'

const booking = (id: string, start: string, end: string, date = TOMORROW): Booking => ({
  id,
  date,
  start,
  end,
})

function codes(input: BookingInput, existing: Booking[] = [], excludeId?: string) {
  return validateBooking({ input, existing, now: NOW, excludeId }).map(
    (issue): ValidationIssueCode => issue.code,
  )
}

const input = (start: string, end: string, date = TOMORROW): BookingInput => ({
  date,
  start,
  end,
})

describe('validateBooking', () => {
  it('accepts a valid booking', () => {
    expect(codes(input('10:00', '11:00'))).toEqual([])
  })

  describe('format', () => {
    it('rejects malformed date and times and skips dependent rules', () => {
      expect(codes({ date: '2026-02-30', start: '9:00', end: '25:00' })).toEqual([
        'INVALID_DATE',
        'INVALID_TIME',
        'INVALID_TIME',
      ])
    })
  })

  describe('working hours (rule 1)', () => {
    it('allows exactly 09:00–18:00 edges', () => {
      expect(codes(input('09:00', '10:00'))).toEqual([])
      expect(codes(input('17:00', '18:00'))).toEqual([])
    })

    it('rejects start before 09:00', () => {
      expect(codes(input('08:30', '09:30'))).toEqual(['OUT_OF_WORKING_HOURS'])
    })

    it('rejects end after 18:00', () => {
      expect(codes(input('17:30', '18:30'))).toEqual(['OUT_OF_WORKING_HOURS'])
    })
  })

  describe('order (rule 2)', () => {
    it('rejects start equal to end', () => {
      expect(codes(input('10:00', '10:00'))).toEqual(['END_NOT_AFTER_START'])
    })

    it('rejects start after end', () => {
      expect(codes(input('11:00', '10:00'))).toEqual(['END_NOT_AFTER_START'])
    })
  })

  describe('duration (rules 3 and 4)', () => {
    it('accepts exactly 30 minutes and exactly 2 hours', () => {
      expect(codes(input('10:00', '10:30'))).toEqual([])
      expect(codes(input('10:00', '12:00'))).toEqual([])
    })

    it('rejects less than 30 minutes', () => {
      expect(codes(input('10:00', '10:29'))).toEqual(['TOO_SHORT'])
    })

    it('rejects more than 2 hours', () => {
      expect(codes(input('10:00', '12:01'))).toEqual(['TOO_LONG'])
    })
  })

  describe('past time (rule 6)', () => {
    it('rejects past dates', () => {
      expect(codes(input('10:00', '11:00', YESTERDAY))).toEqual(['IN_THE_PAST'])
    })

    it('rejects a start earlier than now on today', () => {
      expect(codes(input('10:00', '11:00', TODAY))).toEqual(['IN_THE_PAST'])
    })

    it('accepts a start later than now on today', () => {
      expect(codes(input('10:30', '11:00', TODAY))).toEqual([])
    })

    it('accepts a start equal to now', () => {
      expect(codes(input('10:10', '10:40', TODAY))).toEqual([])
    })

    it('does not restrict future dates by the current time of day', () => {
      expect(codes(input('09:00', '10:00', TOMORROW))).toEqual([])
    })

    it('reads "now" in UTC', () => {
      const addHour = (time: string) => `${String(Number(time.slice(0, 2)) + 1).padStart(2, '0')}${time.slice(2)}`
      const run = (start: string) =>
        validateBooking({ input: input(start, addHour(start), TODAY), existing: [], now: NOW }).map(
          (i) => i.code,
        )
      expect(run('10:00')).toEqual(['IN_THE_PAST'])
      expect(run('10:30')).toEqual([])
    })

    it('uses the UTC date, even when the local date is already the next one', () => {
      // 22:30 UTC on the 17th is already 00:30 on the 18th in Kyiv.
      const issues = validateBooking({
        input: input('09:00', '10:00', TODAY),
        existing: [],
        now: new Date('2026-12-17T22:30:00Z'),
      })
      expect(issues.map((i) => i.code)).toEqual(['IN_THE_PAST'])
    })
  })

  describe('overlaps (rules 5 and 7)', () => {
    const existing = [booking('a', '10:00', '11:00')]

    it('rejects an interval inside, around, or crossing an existing one', () => {
      expect(codes(input('10:00', '11:00'), existing)).toEqual(['OVERLAP'])
      expect(codes(input('10:15', '10:45'), existing)).toEqual(['OVERLAP'])
      expect(codes(input('09:30', '11:30'), existing)).toEqual(['OVERLAP'])
      expect(codes(input('10:30', '11:30'), existing)).toEqual(['OVERLAP'])
      expect(codes(input('09:30', '10:30'), existing)).toEqual(['OVERLAP'])
    })

    it('treats touching boundaries as free', () => {
      expect(codes(input('11:00', '12:00'), existing)).toEqual([])
      expect(codes(input('09:00', '10:00'), existing)).toEqual([])
    })

    it('ignores bookings on other dates', () => {
      const other = [booking('b', '10:00', '11:00', '2026-12-19')]
      expect(codes(input('10:00', '11:00'), other)).toEqual([])
    })

    it('returns the conflicting bookings', () => {
      const issues = validateBooking({
        input: input('10:30', '11:30'),
        existing,
        now: NOW,
      })
      expect(issues).toEqual([
        { code: 'OVERLAP', field: 'start', conflicts: [existing[0]] }, // start 10:30 is inside
      ])
    })

    it('points at the field that falls inside the other booking', () => {
      const field = (start: string, end: string) =>
        validateBooking({ input: input(start, end), existing, now: NOW }).map(
          (issue) => issue.field,
        )
      expect(field('10:30', '11:30')).toEqual(['start']) // start is inside
      expect(field('09:30', '10:30')).toEqual(['end']) // end is inside
      expect(field('09:30', '11:30')).toEqual(['end']) // wraps the other booking
      expect(field('10:15', '10:45')).toEqual(['start']) // fully inside
    })

    it('does not conflict with itself when editing', () => {
      expect(codes(input('10:00', '11:30'), existing, 'a')).toEqual([])
    })

    it('still conflicts with other bookings when editing', () => {
      const both = [...existing, booking('c', '11:00', '12:00')]
      expect(codes(input('10:00', '11:30'), both, 'a')).toEqual(['OVERLAP'])
    })
  })

  describe('title', () => {
    it('is optional', () => {
      expect(codes({ ...input('10:00', '11:00'), title: undefined })).toEqual([])
    })

    it('rejects titles longer than 100 characters', () => {
      expect(codes({ ...input('10:00', '11:00'), title: 'x'.repeat(101) })).toEqual([
        'TITLE_TOO_LONG',
      ])
    })
  })

  it('reports several problems at once', () => {
    expect(codes(input('08:00', '07:00', YESTERDAY))).toEqual([
      'OUT_OF_WORKING_HOURS',
      'OUT_OF_WORKING_HOURS',
      'END_NOT_AFTER_START',
      'IN_THE_PAST',
    ])
  })
})
