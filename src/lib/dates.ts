/**
 * Local calendar dates. A DateKey is YYYY-MM-DD built from local date parts.
 * toISOString() is never used here: it converts to UTC and shifts the day.
 */
export type DateKey = string

const pad = (n: number, width = 2) => String(n).padStart(width, '0')

export function toDateKey(date: Date): DateKey {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Noon, so that a daylight saving change can never push the result into another day. */
export function fromDateKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number]
  return new Date(y, m - 1, d, 12)
}

export function isDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && toDateKey(fromDateKey(value)) === value
}

export function addDays(key: DateKey, days: number): DateKey {
  const date = fromDateKey(key)
  date.setDate(date.getDate() + days)
  return toDateKey(date)
}

/** Monday of the week that contains the date. */
export function startOfWeek(key: DateKey): DateKey {
  return addDays(key, -((fromDateKey(key).getDay() + 6) % 7))
}

export function daysInYear(year: number): number {
  return new Date(year, 1, 29).getMonth() === 1 ? 366 : 365
}

export function dayOfYear(key: DateKey): number {
  const date = fromDateKey(key)
  // UTC is used only as a calendar without daylight saving, to count whole days.
  const utc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  return (utc - Date.UTC(date.getFullYear(), 0, 1)) / 86_400_000 + 1
}

/** Wall clock time as HH:MM, comparable as a string. */
export function toTimeKey(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function isTimeKey(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

export type DayPart = 'morning' | 'afternoon' | 'evening'
export const DAY_PARTS: readonly DayPart[] = ['morning', 'afternoon', 'evening']

export function dayPartOf(time: string): DayPart {
  if (time < '12:00') return 'morning'
  return time < '17:00' ? 'afternoon' : 'evening'
}

/** Formats HH:MM the way the browser's locale writes times. */
export function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number) as [number, number]
  return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export function formatDate(key: DateKey, options: Intl.DateTimeFormatOptions): string {
  return fromDateKey(key).toLocaleDateString('en-US', options)
}

export function formatLongDate(key: DateKey): string {
  return formatDate(key, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
}
