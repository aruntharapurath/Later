const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const longDay = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
const monthYear = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })
const monthOnly = new Intl.DateTimeFormat('en-GB', { month: 'long' })
const monthShort = new Intl.DateTimeFormat('en-GB', { month: 'short' })

const pad = (n: number) => String(n).padStart(2, '0')

export function formatDayMonth(date: Date | null): string {
  return date ? dayMonth.format(date) : ''
}
export const formatLongDay = (date: Date) => longDay.format(date)
export const formatMonthYear = (date: Date) => monthYear.format(date)
export const formatMonth = (date: Date) => monthOnly.format(date)
export const formatShortMonth = (date: Date) => monthShort.format(date)

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

/** Monday 00:00 of the current week. */
export function startOfWeek(now = new Date()): Date {
  const d = startOfDay(now)
  return addDays(d, -((d.getDay() + 6) % 7))
}

/** Local calendar day as YYYY-MM-DD. */
export const dayKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

/** Local month as YYYY-MM. */
export const monthKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`

/** First day of the month named by YYYY-MM, or null if it isn't one. */
export function parseMonthKey(value: string | null): Date | null {
  const match = value?.match(/^(\d{4})-(\d{2})$/)
  if (!match) return null
  const month = Number(match[2])
  return month >= 1 && month <= 12 ? new Date(Number(match[1]), month - 1, 1) : null
}

export function addMonths(monthStart: Date, months: number): Date {
  return new Date(monthStart.getFullYear(), monthStart.getMonth() + months, 1)
}

export function sameMonth(date: Date, monthStart: Date): boolean {
  return date.getFullYear() === monthStart.getFullYear() && date.getMonth() === monthStart.getMonth()
}

export function daysInMonth(monthStart: Date): number {
  return new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0).getDate()
}

/** Number of empty cells before day 1 in a Monday-first grid. */
export function leadingBlanks(monthStart: Date): number {
  return (monthStart.getDay() + 6) % 7
}
