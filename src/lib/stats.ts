import type { Play } from './types'

export interface Ranked {
  name: string
  /** Secondary label, e.g. the artist for a song. */
  sub?: string
  plays: number
  minutes: number
}

export interface Stats {
  totalMinutes: number
  totalPlays: number
  uniqueSongs: number
  uniqueArtists: number
  uniqueAlbums: number
  daysListened: number
  firstPlay: Date | null
  lastPlay: Date | null
  topSongs: Ranked[]
  topArtists: Ranked[]
  topAlbums: Ranked[]
  topGenres: Ranked[]
  /** Minutes per hour of day, index 0–23. */
  byHour: number[]
  /** Minutes per weekday, index 0 = Monday. */
  byWeekday: number[]
  /** Minutes per month, label "YYYY-MM", chronological. */
  byMonth: { month: string; minutes: number }[]
  longestStreak: { days: number; start: string; end: string }
  topDay: { date: string; minutes: number } | null
  firstSong: Play | null
  /** The hour with the most listening, 0–23. */
  peakHour: number
}

const UNKNOWN = new Set(['Unknown', 'Unknown artist', 'Unknown album', ''])

export function dayKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

function rank(map: Map<string, Ranked>, limit: number): Ranked[] {
  return [...map.values()]
    .filter((r) => !UNKNOWN.has(r.name))
    .sort((a, b) => b.minutes - a.minutes || b.plays - a.plays || a.name.localeCompare(b.name))
    .slice(0, limit)
}

function bump(map: Map<string, Ranked>, k: string, name: string, sub: string | undefined, p: Play) {
  const r = map.get(k) ?? { name, sub, plays: 0, minutes: 0 }
  r.plays += p.count
  r.minutes += p.ms / 60000
  map.set(k, r)
}

/** Distinct years present in the data, newest first. */
export function yearsIn(plays: Play[]): number[] {
  return [...new Set(plays.map((p) => p.ts.getFullYear()))].sort((a, b) => b - a)
}

export function filterYear(plays: Play[], year: number | 'all'): Play[] {
  return year === 'all' ? plays : plays.filter((p) => p.ts.getFullYear() === year)
}

function streak(days: string[]): Stats['longestStreak'] {
  const sorted = [...days].sort()
  let best = { days: 0, start: '', end: '' }
  let runStart = 0
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0) {
      const prev = new Date(sorted[i - 1] + 'T00:00:00')
      prev.setDate(prev.getDate() + 1)
      if (dayKey(prev) !== sorted[i]) runStart = i
    }
    const len = i - runStart + 1
    if (len > best.days) best = { days: len, start: sorted[runStart], end: sorted[i] }
  }
  return best
}

export function computeStats(plays: Play[], limit = 10): Stats {
  const songs = new Map<string, Ranked>()
  const artists = new Map<string, Ranked>()
  const albums = new Map<string, Ranked>()
  const genres = new Map<string, Ranked>()
  const days = new Map<string, number>()
  const months = new Map<string, number>()
  const byHour = Array<number>(24).fill(0)
  const byWeekday = Array<number>(7).fill(0)
  let totalMs = 0
  let totalPlays = 0
  let first: Play | null = null
  let last: Play | null = null

  for (const p of plays) {
    const min = p.ms / 60000
    totalMs += p.ms
    totalPlays += p.count
    bump(songs, `${p.title}\u0000${p.artist}`, p.title, p.artist, p)
    bump(artists, p.artist, p.artist, undefined, p)
    bump(albums, `${p.album}\u0000${p.artist}`, p.album, p.artist, p)
    bump(genres, p.genre, p.genre, undefined, p)
    const dk = dayKey(p.ts)
    days.set(dk, (days.get(dk) ?? 0) + min)
    const mk = dk.slice(0, 7)
    months.set(mk, (months.get(mk) ?? 0) + min)
    byHour[p.ts.getHours()] += min
    byWeekday[(p.ts.getDay() + 6) % 7] += min
    if (!first || p.ts < first.ts) first = p
    if (!last || p.ts > last.ts) last = p
  }

  let topDay: Stats['topDay'] = null
  for (const [date, minutes] of days) {
    if (!topDay || minutes > topDay.minutes) topDay = { date, minutes }
  }

  return {
    totalMinutes: totalMs / 60000,
    totalPlays,
    uniqueSongs: songs.size,
    uniqueArtists: [...artists.keys()].filter((a) => !UNKNOWN.has(a)).length,
    uniqueAlbums: [...albums.values()].filter((a) => !UNKNOWN.has(a.name)).length,
    daysListened: days.size,
    firstPlay: first?.ts ?? null,
    lastPlay: last?.ts ?? null,
    topSongs: rank(songs, limit),
    topArtists: rank(artists, limit),
    topAlbums: rank(albums, limit),
    topGenres: rank(genres, limit),
    byHour,
    byWeekday,
    byMonth: [...months.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, minutes]) => ({ month, minutes })),
    longestStreak: streak([...days.keys()]),
    topDay,
    firstSong: first,
    peakHour: byHour.indexOf(Math.max(...byHour)),
  }
}

/** A light-hearted label for when someone listens most. */
export function listenerType(peakHour: number): string {
  if (peakHour < 5) return 'Night Owl'
  if (peakHour < 9) return 'Early Riser'
  if (peakHour < 12) return 'Morning Groover'
  if (peakHour < 17) return 'Daytime Drifter'
  if (peakHour < 21) return 'Golden Hour Listener'
  return 'Late-Night Lounger'
}
