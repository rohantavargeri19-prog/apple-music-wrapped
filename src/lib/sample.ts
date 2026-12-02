/**
 * Generates a realistic-looking but entirely fictional listening history in
 * the same CSV layout as Apple's "Apple Music Play Activity.csv", so the app
 * can be tried before a real export arrives (Apple takes a few days).
 */

const CATALOG: { artist: string; genre: string; album: string; songs: string[] }[] = [
  { artist: 'Neon Harbor', genre: 'Synthpop', album: 'Afterglow City', songs: ['Afterglow City', 'Static Hearts', 'Midnight Transit', 'Chrome Summer', 'Lightwave'] },
  { artist: 'Juniper Vale', genre: 'Indie Folk', album: 'Paper Lanterns', songs: ['Paper Lanterns', 'Cedar Smoke', 'River Letters', 'Northbound', 'Kindling'] },
  { artist: 'Kofi Marlowe', genre: 'R&B/Soul', album: 'Velvet Hours', songs: ['Velvet Hours', 'Slow Burn', 'Honey & Rain', 'Late Checkout'] },
  { artist: 'The Paper Moons', genre: 'Alternative', album: 'Satellite Season', songs: ['Satellite Season', 'Overpass', 'Fever Dream', 'Weightless', 'Carousel'] },
  { artist: 'Lila Ortega', genre: 'Pop', album: 'Technicolor', songs: ['Technicolor', 'Sugar Rush', 'Say It Twice', 'Golden Hour Girl', 'Pulse'] },
  { artist: 'DJ Halcyon', genre: 'Electronic', album: 'Low Tide', songs: ['Low Tide', 'Tessellate', 'Arcadia', 'Sub Zero'] },
  { artist: 'Marcus Reed Trio', genre: 'Jazz', album: 'Blue Hour Sessions', songs: ['Blue Hour', 'Second Avenue', 'Smoke Rings'] },
  { artist: 'Ashfall', genre: 'Rock', album: 'Ember & Iron', songs: ['Ember', 'Iron Lungs', 'Wildfire Season', 'Black Glass'] },
  { artist: 'Sora Kim', genre: 'K-Pop', album: 'Prism', songs: ['Prism', 'Starlight Run', 'Bloom'] },
  { artist: 'Yung Atlas', genre: 'Hip-Hop/Rap', album: 'Map Edges', songs: ['Map Edges', 'Overtime', 'Compass', 'No Signal', 'Cold Brew'] },
  { artist: 'Elise Moreau', genre: 'Classical', album: 'Nocturnes for Rain', songs: ['Nocturne No. 1', 'Nocturne No. 2', 'Étude in Grey'] },
  { artist: 'Cassette Kids', genre: 'Alternative', album: 'Rewind', songs: ['Rewind', 'Mixtape', 'Side B'] },
]

/** Small deterministic PRNG so the sample looks the same on every load. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Pick an index with a Zipf-like bias so a few favourites dominate. */
function zipf(rand: () => number, n: number, s = 1.1): number {
  const weights = Array.from({ length: n }, (_, i) => 1 / Math.pow(i + 1, s))
  let r = rand() * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < n; i++) {
    r -= weights[i]
    if (r <= 0) return i
  }
  return n - 1
}

// Listening is heavier at commute times and in the evening.
const HOUR_WEIGHTS = [2, 1, 0.5, 0.2, 0.2, 0.5, 2, 5, 7, 4, 3, 3, 4, 3, 3, 3, 4, 7, 6, 5, 6, 7, 6, 4]

function pickHour(rand: () => number): number {
  let r = rand() * HOUR_WEIGHTS.reduce((a, b) => a + b, 0)
  for (let h = 0; h < 24; h++) {
    r -= HOUR_WEIGHTS[h]
    if (r <= 0) return h
  }
  return 23
}

const HEADER = [
  'Album Name',
  'Artist Name',
  'Song Name',
  'Genre',
  'Event Type',
  'Media Type',
  'Event Start Timestamp',
  'Play Duration Milliseconds',
  'Media Duration In Milliseconds',
  'UTC Offset In Seconds',
]

const csvCell = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))

export function generateSampleCsv(year = new Date().getFullYear() - 1, seed = 2024): string {
  const rand = mulberry32(seed)
  const lines = [HEADER.join(',')]
  const start = new Date(Date.UTC(year, 0, 1))
  for (let day = 0; day < 365; day++) {
    // Occasional quiet days break streaks, and summer is a bit busier.
    if (rand() < 0.08) continue
    const month = new Date(start.getTime() + day * 86400000).getUTCMonth()
    const seasonal = month >= 5 && month <= 7 ? 1.3 : 1
    const playsToday = Math.round((8 + rand() * 22) * seasonal)
    for (let i = 0; i < playsToday; i++) {
      const a = CATALOG[zipf(rand, CATALOG.length, 0.9)]
      const song = a.songs[zipf(rand, a.songs.length, 1.2)]
      const duration = 150000 + Math.floor(rand() * 120000)
      const skipped = rand() < 0.12
      const played = skipped ? Math.floor(rand() * 25000) : duration - Math.floor(rand() * 5000)
      const ts = new Date(start.getTime() + day * 86400000 + pickHour(rand) * 3600000 + Math.floor(rand() * 3600000))
      lines.push(
        [a.album, a.artist, song, a.genre, 'PLAY_END', 'AUDIO', ts.toISOString(), played, duration, 0].map(csvCell).join(','),
      )
    }
  }
  return lines.join('\n')
}
