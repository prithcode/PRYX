import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  addDays,
  dayOfYear,
  dayPartOf,
  daysInYear,
  isDateKey,
  startOfWeek,
  toDateKey,
  toTimeKey,
} from '../../src/lib/dates'

afterEach(() => vi.useRealTimers())

describe('date keys', () => {
  it('uses the local date where UTC is already on the next day', () => {
    const late = new Date(2027, 0, 4, 23, 30)
    expect(late.getUTCDate()).toBe(5)
    expect(toDateKey(late)).toBe('2027-01-04')
  })

  it.each([
    ['midnight', [2027, 0, 4, 23, 59, 59], '2027-01-04', '2027-01-05'],
    ['month end', [2027, 3, 30, 23, 59, 59], '2027-04-30', '2027-05-01'],
    ['New Year', [2026, 11, 31, 23, 59, 59], '2026-12-31', '2027-01-01'],
    ['into Feb 29', [2028, 1, 28, 23, 59, 59], '2028-02-28', '2028-02-29'],
    ['out of Feb 29', [2028, 1, 29, 23, 59, 59], '2028-02-29', '2028-03-01'],
    ['Feb 28 in a common year', [2027, 1, 28, 23, 59, 59], '2027-02-28', '2027-03-01'],
    ['the end of a 23 hour day', [2027, 2, 14, 23, 59, 59], '2027-03-14', '2027-03-15'],
    ['the end of a 25 hour day', [2027, 10, 7, 23, 59, 59], '2027-11-07', '2027-11-08'],
  ] as const)('rolls over at %s', (_name, parts, before, after) => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(...(parts as unknown as [number, number])))
    expect(toDateKey(new Date())).toBe(before)
    vi.advanceTimersByTime(1000)
    expect(toDateKey(new Date())).toBe(after)
    expect(addDays(before, 1)).toBe(after)
    expect(addDays(after, -1)).toBe(before)
  })

  it('rejects dates that do not exist', () => {
    expect(isDateKey('2028-02-29')).toBe(true)
    expect(isDateKey('2027-02-29')).toBe(false)
    expect(isDateKey('2027-13-01')).toBe(false)
    expect(isDateKey('2027-1-1')).toBe(false)
  })
})

describe('daylight saving', () => {
  it('runs in a zone that has it', () => {
    const hours = (d: number, m: number) =>
      (+new Date(2027, m, d + 1) - +new Date(2027, m, d)) / 3_600_000
    expect(hours(14, 2)).toBe(23)
    expect(hours(7, 10)).toBe(25)
  })

  it('visits every day of the year exactly once', () => {
    let key = '2027-01-01'
    for (let day = 1; day <= 365; day++) {
      expect(dayOfYear(key)).toBe(day)
      key = addDays(key, 1)
    }
    expect(key).toBe('2028-01-01')
  })
})

describe('years, weeks and day parts', () => {
  it('counts 365 or 366 days', () => {
    expect([2027, 2028, 2000, 2100].map(daysInYear)).toEqual([365, 366, 366, 365])
    expect(dayOfYear('2028-12-31')).toBe(366)
    expect(dayOfYear('2027-12-31')).toBe(365)
  })

  it('starts weeks on Monday', () => {
    expect(startOfWeek('2027-01-04')).toBe('2027-01-04')
    expect(startOfWeek('2027-01-10')).toBe('2027-01-04')
    expect(startOfWeek('2027-01-01')).toBe('2026-12-28')
  })

  it('splits the day at 12:00 and 17:00', () => {
    expect(['00:00', '11:59', '12:00', '16:59', '17:00', '23:59'].map(dayPartOf)).toEqual([
      'morning', 'morning', 'afternoon', 'afternoon', 'evening', 'evening',
    ])
    expect(toTimeKey(new Date(2027, 0, 1, 7, 5))).toBe('07:05')
  })
})
