import { describe, expect, it } from 'vitest'
import { computeStats, filterYear, listenerType, yearsIn } from './stats'
import type { Play } from './types'

const play = (iso: string, title: string, artist: string, minutes: number, genre = 'Pop'): Play => ({
  ts: new Date(iso),
  title,
  artist,
  album: `${artist} LP`,
  genre,
  ms: minutes * 60000,
  count: 1,
})

const plays = [
  play('2024-01-01T08:00:00', 'A', 'X', 3),
  play('2024-01-02T08:30:00', 'A', 'X', 3),
  play('2024-01-03T22:00:00', 'B', 'Y', 4, 'Rock'),
  play('2024-01-05T22:00:00', 'C', 'Z', 1, 'Unknown'),
  play('2023-12-31T23:00:00', 'A', 'X', 3),
]

describe('computeStats', () => {
  const s = computeStats(filterYear(plays, 2024))
  it('totals minutes, plays and uniques', () => {
    expect(s.totalMinutes).toBe(11)
    expect(s.totalPlays).toBe(4)
    expect(s.uniqueSongs).toBe(3)
    expect(s.uniqueArtists).toBe(3)
    expect(s.daysListened).toBe(4)
  })
  it('ranks by minutes and hides unknowns', () => {
    expect(s.topSongs[0]).toMatchObject({ name: 'A', sub: 'X', plays: 2, minutes: 6 })
    expect(s.topGenres.map((g) => g.name)).toEqual(['Pop', 'Rock'])
  })
  it('finds the longest streak and top day', () => {
    expect(s.longestStreak).toEqual({ days: 3, start: '2024-01-01', end: '2024-01-03' })
    expect(s.topDay).toEqual({ date: '2024-01-03', minutes: 4 })
  })
  it('buckets by hour, weekday (Mon=0) and month', () => {
    expect(s.byHour[8]).toBe(6)
    expect(s.byWeekday[0]).toBe(3) // 2024-01-01 was a Monday
    expect(s.byMonth).toEqual([{ month: '2024-01', minutes: 11 }])
    expect(s.peakHour).toBe(8)
    expect(s.firstSong?.title).toBe('A')
  })
  it('streak crosses month boundaries', () => {
    const t = computeStats([play('2024-01-31T10:00:00', 'A', 'X', 1), play('2024-02-01T10:00:00', 'A', 'X', 1)])
    expect(t.longestStreak.days).toBe(2)
  })
})

describe('helpers', () => {
  it('lists years newest first', () => expect(yearsIn(plays)).toEqual([2024, 2023]))
  it('labels listener type', () => {
    expect(listenerType(2)).toBe('Night Owl')
    expect(listenerType(22)).toBe('Late-Night Lounger')
  })
})
