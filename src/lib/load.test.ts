import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { loadFiles } from './load'

const daily = 'Date Played,Hours,Play Duration Milliseconds,Play Count,Track Description\n20240105,8,600000,2,Juniper Vale - Cedar Smoke'
const activity =
  'Artist Name,Song Name,Genre,Event Type,Event Start Timestamp,Play Duration Milliseconds\nJuniper Vale,Kindling,Indie Folk,PLAY_END,2024-01-05T08:00:00Z,200000'
const library = JSON.stringify([{ Title: 'Cedar Smoke', Artist: 'Juniper Vale', Album: 'Paper Lanterns', Genre: 'Indie Folk' }])

describe('loadFiles', () => {
  it('reads Apple’s nested zip and prefers Play Activity', async () => {
    const inner = zipSync({
      'Apple Music Activity/Apple Music Play Activity.csv': strToU8(activity),
      'Apple Music Activity/Apple Music - Play History Daily Tracks.csv': strToU8(daily),
      'Apple Music Activity/Readme.txt': strToU8('ignore me'),
    })
    const outer = zipSync({ 'Apple Media Services information/Apple_Media_Services.zip': inner })
    const r = await loadFiles([new File([outer], 'export.zip')])
    expect(r.format).toBe('play-activity')
    expect(r.plays.map((p) => p.title)).toEqual(['Kindling'])
    expect(r.sources).toEqual(['Apple Music Play Activity.csv'])
  })
  it('falls back to Daily Tracks and enriches it with the library', async () => {
    const r = await loadFiles([
      new File([daily], 'Apple Music - Play History Daily Tracks.csv'),
      new File([library], 'Apple Music Library Tracks.json'),
    ])
    expect(r.format).toBe('daily-tracks')
    expect(r.plays[0]).toMatchObject({ album: 'Paper Lanterns', genre: 'Indie Folk', count: 2 })
  })
})
