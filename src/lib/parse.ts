import Papa from 'papaparse'
import type { ParseResult, Play, SourceFormat } from './types'

/** Plays shorter than this are treated as skips and ignored. */
export const MIN_PLAY_MS = 30_000

type Row = Record<string, string>

function pick(row: Row, ...keys: string[]): string {
  for (const k of keys) {
    const v = row[k]
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim()
  }
  return ''
}

function num(v: string): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

export function detectFormat(headers: string[]): SourceFormat {
  const h = new Set(headers)
  if (h.has('Event Start Timestamp') || h.has('Event End Timestamp')) return 'play-activity'
  if (h.has('Date Played') && h.has('Track Description')) return 'daily-tracks'
  return 'unknown'
}

/**
 * Apple writes timestamps in UTC ("2024-03-01T18:22:10.123Z") and gives the
 * listener's offset separately. We shift into the listener's wall-clock time
 * so "listening by hour" reflects when *they* were listening.
 */
function localTime(iso: string, offsetSeconds: string): Date | null {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  const off = num(offsetSeconds)
  if (!off) return d
  // Represent the listener's wall-clock time as if it were in our local zone.
  const shifted = new Date(d.getTime() + off * 1000)
  return new Date(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate(),
    shifted.getUTCHours(),
    shifted.getUTCMinutes(),
    shifted.getUTCSeconds(),
  )
}

/** "Apple Music Play Activity.csv": one row per playback event. */
function fromPlayActivity(rows: Row[]): ParseResult {
  const plays: Play[] = []
  let skipped = 0
  for (const row of rows) {
    const type = pick(row, 'Event Type')
    if (type && type !== 'PLAY_END') {
      skipped++
      continue
    }
    const mediaType = pick(row, 'Media Type')
    if (mediaType && mediaType.toUpperCase() !== 'AUDIO') {
      skipped++
      continue
    }
    const title = pick(row, 'Song Name', 'Content Name')
    const ms = num(pick(row, 'Play Duration Milliseconds'))
    const ts = localTime(
      pick(row, 'Event Start Timestamp', 'Event End Timestamp', 'Event Received Timestamp'),
      pick(row, 'UTC Offset In Seconds'),
    )
    if (!title || !ts || ms < MIN_PLAY_MS) {
      skipped++
      continue
    }
    plays.push({
      ts,
      title,
      artist: pick(row, 'Artist Name', 'Container Artist Name') || 'Unknown artist',
      album: pick(row, 'Album Name', 'Container Album Name') || 'Unknown album',
      genre: pick(row, 'Genre') || 'Unknown',
      ms,
      count: 1,
    })
  }
  return { plays, format: 'play-activity', skipped }
}

/**
 * "Apple Music - Play History Daily Tracks.csv": one row per track per day,
 * with the hours it was played ("8, 21") and "Artist - Song" in one column.
 */
function fromDailyTracks(rows: Row[]): ParseResult {
  const plays: Play[] = []
  let skipped = 0
  for (const row of rows) {
    const desc = pick(row, 'Track Description')
    const date = pick(row, 'Date Played')
    const ms = num(pick(row, 'Play Duration Milliseconds'))
    const count = Math.max(1, num(pick(row, 'Play Count')))
    if (!desc || !/^\d{8}$/.test(date) || ms < MIN_PLAY_MS) {
      skipped++
      continue
    }
    const sep = desc.indexOf(' - ')
    const artist = sep > 0 ? desc.slice(0, sep).trim() : 'Unknown artist'
    const title = sep > 0 ? desc.slice(sep + 3).trim() : desc
    const hours = pick(row, 'Hours')
      .split(/[,\s]+/)
      .map(Number)
      .filter((h) => Number.isInteger(h) && h >= 0 && h < 24)
    const y = +date.slice(0, 4)
    const m = +date.slice(4, 6) - 1
    const d = +date.slice(6, 8)
    // Spread the day's plays across the hours Apple says they happened in.
    const slots = hours.length ? hours : [12]
    const perSlot = Math.floor(count / slots.length)
    let extra = count % slots.length
    slots.forEach((h) => {
      const c = perSlot + (extra-- > 0 ? 1 : 0)
      if (c <= 0) return
      plays.push({
        ts: new Date(y, m, d, h),
        title,
        artist,
        album: 'Unknown album',
        genre: 'Unknown',
        ms: Math.round((ms * c) / count),
        count: c,
      })
    })
  }
  return { plays, format: 'daily-tracks', skipped }
}

export function parseCsv(text: string): ParseResult {
  const { data, meta } = Papa.parse<Row>(text.replace(/^﻿/, ''), {
    header: true,
    skipEmptyLines: true,
  })
  const format = detectFormat(meta.fields ?? [])
  if (format === 'play-activity') return fromPlayActivity(data)
  if (format === 'daily-tracks') return fromDailyTracks(data)
  return { plays: [], format, skipped: data.length }
}

/** Library metadata used to fill in album/genre for formats that lack it. */
export interface LibraryTrack {
  Title?: string
  Artist?: string
  Album?: string
  Genre?: string
}

const key = (title: string, artist: string) => `${title}\u0000${artist}`.toLowerCase()

/** Fill unknown album/genre fields from "Apple Music Library Tracks.json". */
export function enrichWithLibrary(plays: Play[], library: LibraryTrack[]): Play[] {
  const index = new Map<string, LibraryTrack>()
  for (const t of library) {
    if (t.Title && t.Artist) index.set(key(t.Title, t.Artist), t)
  }
  return plays.map((p) => {
    const t = index.get(key(p.title, p.artist))
    if (!t) return p
    return {
      ...p,
      album: p.album === 'Unknown album' && t.Album ? t.Album : p.album,
      genre: p.genre === 'Unknown' && t.Genre ? t.Genre : p.genre,
    }
  })
}
