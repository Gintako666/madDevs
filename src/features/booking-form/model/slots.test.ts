import { describe, expect, it } from 'vitest'
import {
  getEndOptions,
  getStartOptions,
  hasFreeSlot,
  isDurationAllowed,
  isStartInPast,
  TIME_SLOTS,
} from './slots'

const FUTURE = '2030-05-10'
const NOW = new Date('2030-05-10T10:00:00Z')
const booking = (id: string, start: string, end: string, date = FUTURE) => ({ id, date, start, end })

describe('TIME_SLOTS', () => {
  it('covers the working day in steps', () => {
    expect(TIME_SLOTS[0]).toBe('09:00')
    expect(TIME_SLOTS[1]).toBe('09:30')
    expect(TIME_SLOTS.at(-1)).toBe('18:00')
    expect(TIME_SLOTS).toHaveLength(19)
  })
})

describe('isDurationAllowed', () => {
  it('accepts 30 minutes to 2 hours, in order', () => {
    expect(isDurationAllowed('10:00', '10:00')).toBe(false)
    expect(isDurationAllowed('10:00', '10:30')).toBe(true)
    expect(isDurationAllowed('10:00', '12:00')).toBe(true)
    expect(isDurationAllowed('10:00', '12:30')).toBe(false)
    expect(isDurationAllowed('10:00', '09:30')).toBe(false)
  })
})

describe('isStartInPast', () => {
  it('flags earlier times today only', () => {
    expect(isStartInPast(FUTURE, '09:30', NOW)).toBe(true)
    expect(isStartInPast(FUTURE, '10:00', NOW)).toBe(false)
    expect(isStartInPast('2030-05-11', '09:00', NOW)).toBe(false)
    expect(isStartInPast('2030-05-09', '17:00', NOW)).toBe(true)
  })
})

describe('options narrow down by what is already chosen', () => {
  const tomorrow = '2030-05-11'

  it('start options, when the end is chosen first', () => {
    const options = getStartOptions({ date: tomorrow, now: NOW, start: '', end: '12:00' })
    expect(options).toEqual(['10:00', '10:30', '11:00', '11:30'])
  })

  it('end options, when the start is chosen first', () => {
    const options = getEndOptions({ date: tomorrow, now: NOW, start: '10:00', end: '' })
    expect(options).toEqual(['10:30', '11:00', '11:30', '12:00'])
  })

  it('start options skip the past today', () => {
    const options = getStartOptions({ date: FUTURE, now: NOW, start: '', end: '' })
    expect(options[0]).toBe('10:00')
  })

  it('keeps the current value even if it is no longer allowed', () => {
    const options = getStartOptions({ date: FUTURE, now: NOW, start: '09:00', end: '' })
    expect(options[0]).toBe('09:00')
  })

  it('offers everything when nothing is chosen', () => {
    expect(getEndOptions({ date: tomorrow, now: NOW, start: '', end: '' })).toHaveLength(18)
  })
})

describe('hasFreeSlot', () => {
  it('is true on a free future day', () => {
    expect(hasFreeSlot('2030-05-11', [], NOW)).toBe(true)
  })

  it('is false when the day is over', () => {
    const evening = new Date('2030-05-10T18:00:00Z')
    expect(hasFreeSlot(FUTURE, [], evening)).toBe(false)
  })

  it('is true while the last half hour is still ahead', () => {
    const late = new Date('2030-05-10T17:29:00Z')
    expect(hasFreeSlot(FUTURE, [], late)).toBe(true)
  })

  it('is false when the day is fully booked', () => {
    const all = [booking('a', '09:00', '11:00', '2030-05-11'), booking('b', '11:00', '13:00', '2030-05-11'),
      booking('c', '13:00', '15:00', '2030-05-11'), booking('d', '15:00', '17:00', '2030-05-11'),
      booking('e', '17:00', '18:00', '2030-05-11')]
    expect(hasFreeSlot('2030-05-11', all, NOW)).toBe(false)
  })
})
