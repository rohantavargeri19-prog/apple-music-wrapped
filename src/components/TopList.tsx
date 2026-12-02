import { useState } from 'react'
import { fmtInt } from '../lib/format'
import type { Stats } from '../lib/stats'

const TABS = [
  ['topSongs', 'Songs'],
  ['topArtists', 'Artists'],
  ['topAlbums', 'Albums'],
  ['topGenres', 'Genres'],
] as const

export function TopList({ stats }: { stats: Stats }) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('topSongs')
  const items = stats[tab]
  const max = items[0]?.minutes ?? 1
  return (
    <section className="card toplist">
      <div className="card-head">
        <h2>Top 10</h2>
        <div className="tabs" role="tablist">
          {TABS.map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {items.length === 0 ? (
        <p className="muted">Your export doesn’t include this detail.</p>
      ) : (
        <ol>
          {items.map((r, i) => (
            <li key={r.name + (r.sub ?? '')}>
              <span className="rank">{i + 1}</span>
              <div className="name">
                <strong>{r.name}</strong>
                {r.sub && <span>{r.sub}</span>}
                <div className="meter" aria-hidden>
                  <div style={{ width: `${(r.minutes / max) * 100}%` }} />
                </div>
              </div>
              <div className="nums">
                <strong>{fmtInt(r.minutes)} min</strong>
                <span>{fmtInt(r.plays)} plays</span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
