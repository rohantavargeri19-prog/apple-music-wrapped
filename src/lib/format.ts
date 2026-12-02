export const fmtInt = (n: number) => Math.round(n).toLocaleString()

export function fmtDuration(minutes: number): string {
  const h = minutes / 60
  if (h >= 48) return `${fmtInt(h / 24)} days`
  if (h >= 2) return `${fmtInt(h)} hours`
  return `${fmtInt(minutes)} min`
}

export function fmtDate(key: string): string {
  const d = new Date(key + 'T00:00:00')
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function fmtMonth(key: string): string {
  const d = new Date(key + '-01T00:00:00')
  return d.toLocaleDateString(undefined, { month: 'short' })
}

export function fmtHour(h: number): string {
  if (h === 0) return '12am'
  if (h === 12) return '12pm'
  return h < 12 ? `${h}am` : `${h - 12}pm`
}

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
