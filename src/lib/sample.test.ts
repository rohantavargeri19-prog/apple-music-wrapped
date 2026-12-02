import { describe, expect, it } from 'vitest'
import { parseCsv } from './parse'
import { generateSampleCsv } from './sample'
import { computeStats } from './stats'

describe('sample data', () => {
  it('round-trips through the real parser', () => {
    const r = parseCsv(generateSampleCsv(2025))
    expect(r.format).toBe('play-activity')
    expect(r.plays.length).toBeGreaterThan(3000)
    expect(r.skipped).toBeGreaterThan(0)
    const s = computeStats(r.plays)
    expect(s.topArtists[0].name).toBe('Neon Harbor')
    expect(s.longestStreak.days).toBeGreaterThan(5)
  })
  it('is deterministic', () => {
    expect(generateSampleCsv(2025)).toBe(generateSampleCsv(2025))
  })
})
