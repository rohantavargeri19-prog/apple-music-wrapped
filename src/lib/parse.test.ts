import { describe, expect, it } from 'vitest'
import { detectFormat, enrichWithLibrary, parseCsv } from './parse'

const playActivity = [
  'Album Name,Artist Name,Song Name,Genre,Event Type,Media Type,Event Start Timestamp,Play Duration Milliseconds,UTC Offset In Seconds',
  'Blue Hours,The Lanterns,Night Swim,Indie,PLAY_END,AUDIO,2024-03-01T18:00:00.000Z,200000,3600',
  'Blue Hours,The Lanterns,Night Swim,Indie,PLAY_START,AUDIO,2024-03-01T18:00:00.000Z,0,3600',
  'Blue Hours,The Lanterns,Short Skip,Indie,PLAY_END,AUDIO,2024-03-01T18:05:00.000Z,4000,3600',
  'Some Show,Host,Episode 1,Podcast,PLAY_END,VIDEO,2024-03-01T18:10:00.000Z,900000,3600',
].join('\n')

const dailyTracks = [
  'Country,Track Identifier,Date Played,Hours,Play Duration Milliseconds,Play Count,Skip Count,Track Description',
  'US,1,20240105,"8, 21",600000,3,0,The Lanterns - Night Swim',
  'US,2,20240105,9,1000,1,1,The Lanterns - Skipped',
].join('\n')

describe('detectFormat', () => {
  it('recognises both Apple export formats', () => {
    expect(detectFormat(['Event Start Timestamp', 'Song Name'])).toBe('play-activity')
    expect(detectFormat(['Date Played', 'Track Description'])).toBe('daily-tracks')
    expect(detectFormat(['foo'])).toBe('unknown')
  })
})

describe('parseCsv: Play Activity', () => {
  const r = parseCsv(playActivity)
  it('keeps only finished audio plays over 30s', () => {
    expect(r.format).toBe('play-activity')
    expect(r.plays).toHaveLength(1)
    expect(r.skipped).toBe(3)
  })
  it('maps fields and applies the UTC offset', () => {
    const p = r.plays[0]
    expect(p).toMatchObject({ title: 'Night Swim', artist: 'The Lanterns', album: 'Blue Hours', genre: 'Indie', ms: 200000 })
    expect(p.ts.getHours()).toBe(19)
  })
})

describe('parseCsv: Daily Tracks', () => {
  const r = parseCsv(dailyTracks)
  it('splits artist and title and spreads plays over listed hours', () => {
    expect(r.format).toBe('daily-tracks')
    expect(r.plays.map((p) => [p.ts.getHours(), p.count])).toEqual([[8, 2], [21, 1]])
    expect(r.plays[0]).toMatchObject({ artist: 'The Lanterns', title: 'Night Swim', ms: 400000 })
    expect(r.skipped).toBe(1)
  })
  it('fills album and genre from the library export', () => {
    const [p] = enrichWithLibrary(r.plays, [{ Title: 'night swim', Artist: 'the lanterns', Album: 'Blue Hours', Genre: 'Indie' }])
    expect(p).toMatchObject({ album: 'Blue Hours', genre: 'Indie' })
  })
})
