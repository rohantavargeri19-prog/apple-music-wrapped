/** One normalized listening event, whatever export file it came from. */
export interface Play {
  /** When the play started, in the listener's local time. */
  ts: Date
  title: string
  artist: string
  album: string
  genre: string
  /** How long the track actually played, in milliseconds. */
  ms: number
  /** Number of plays this row represents (daily summary rows can be > 1). */
  count: number
}

export type SourceFormat = 'play-activity' | 'daily-tracks' | 'unknown'

export interface ParseResult {
  plays: Play[]
  format: SourceFormat
  /** Rows that were dropped (non-play events, missing data, too short). */
  skipped: number
}
