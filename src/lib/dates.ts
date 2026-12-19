const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })

export function formatDayMonth(date: Date | null): string {
  return date ? dayMonth.format(date) : ''
}

/** Monday 00:00 of the current week. */
export function startOfWeek(now = new Date()): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const offset = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - offset)
  return d
}
