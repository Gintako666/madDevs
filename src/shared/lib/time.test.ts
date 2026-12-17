import { describe, expect, it, vi } from 'vitest'
import {
  addDays,
  isValidDate,
  isValidTime,
  minutesToTime,
  timeToMinutes,
  utcDateOf,
  utcMinutesOfDay,
  utcToLocal,
  formatUtcRange,
} from './time'

describe('isValidTime', () => {
  it.each(['00:00', '09:30', '23:59'])('accepts %s', (value) => {
    expect(isValidTime(value)).toBe(true)
  })

  it.each(['24:00', '9:30', '12:60', '12:5', '', 'ab:cd', '12:30:00'])(
    'rejects "%s"',
    (value) => {
      expect(isValidTime(value)).toBe(false)
    },
  )
})

describe('isValidDate', () => {
  it('accepts real dates, including leap day', () => {
    expect(isValidDate('2026-12-17')).toBe(true)
    expect(isValidDate('2028-02-29')).toBe(true)
  })

  it.each(['2026-02-30', '2027-02-29', '2026-13-01', '2026-00-10', '2026-1-1', '', 'tomorrow'])(
    'rejects "%s"',
    (value) => {
      expect(isValidDate(value)).toBe(false)
    },
  )
})

describe('timeToMinutes / minutesToTime', () => {
  it('converts both ways', () => {
    expect(timeToMinutes('00:00')).toBe(0)
    expect(timeToMinutes('09:30')).toBe(570)
    expect(minutesToTime(570)).toBe('09:30')
    expect(minutesToTime(1080)).toBe('18:00')
  })

  it('throws on malformed time', () => {
    expect(() => timeToMinutes('25:00')).toThrow()
  })
})

describe('addDays', () => {
  it('crosses month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(addDays('2026-12-17', 0)).toBe('2026-12-17')
  })
})

describe('UTC date and minutes', () => {
  it('reads the instant in UTC', () => {
    const instant = new Date('2026-12-17T22:30:00Z')
    expect(utcDateOf(instant)).toBe('2026-12-17')
    expect(utcMinutesOfDay(instant)).toBe(22 * 60 + 30)
  })

  it('returns 0 minutes at midnight, not 24:00', () => {
    expect(utcMinutesOfDay(new Date('2026-12-17T00:00:00Z'))).toBe(0)
  })
})

describe('utcToLocal', () => {
  it('converts a UTC date and time to the given zone (winter, UTC+2)', () => {
    expect(utcToLocal('2026-12-17', '09:00', 'Europe/Kyiv')).toEqual({ date: '2026-12-17', time: '11:00' })
  })

  it('accounts for DST (summer, UTC+3)', () => {
    expect(utcToLocal('2026-07-01', '09:00', 'Europe/Kyiv')).toEqual({ date: '2026-07-01', time: '12:00' })
  })

  it('can move to the next day', () => {
    expect(utcToLocal('2026-12-17', '17:00', 'Asia/Tokyo')).toEqual({ date: '2026-12-18', time: '02:00' })
  })

  it('handles a zone with a 45 minute offset', () => {
    expect(utcToLocal('2026-12-17', '09:00', 'Asia/Kathmandu').time).toBe('14:45')
  })

  it('defaults to the machine zone', () => {
    vi.stubEnv('TZ', 'Europe/Kyiv')
    try {
      expect(utcToLocal('2026-12-17', '09:00').time).toBe('11:00')
    } finally {
      vi.unstubAllEnvs()
    }
  })
})

describe('formatUtcRange', () => {
  it('formats both ends in the given zone', () => {
    expect(formatUtcRange('2026-12-17', '09:00', '10:30', 'Europe/Kyiv')).toBe('11:00–12:30')
  })
})

describe('dateToString / stringToDate', () => {
  it('round-trips a date', async () => {
    const { dateToString, stringToDate } = await import('./time')
    expect(dateToString(stringToDate('2030-03-09'))).toBe('2030-03-09')
    expect(dateToString(new Date(2030, 0, 5, 23, 59))).toBe('2030-01-05')
  })
})
