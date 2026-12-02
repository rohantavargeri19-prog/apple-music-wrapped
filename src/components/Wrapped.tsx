import { toPng } from 'html-to-image'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { fmtDate, fmtDuration, fmtHour, fmtInt } from '../lib/format'
import { listenerType, type Ranked, type Stats } from '../lib/stats'

const SLIDE_MS = 6500

interface Props {
  stats: Stats
  label: string
  onClose: () => void
}

function Top5({ items, sub = true }: { items: Ranked[]; sub?: boolean }) {
  return (
    <ol className="w-list">
      {items.slice(0, 5).map((r, i) => (
        <li key={r.name + (r.sub ?? '')} style={{ animationDelay: `${0.3 + i * 0.12}s` }}>
          <span className="w-rank">{i + 1}</span>
          <span className="w-item">
            <strong>{r.name}</strong>
            {sub && r.sub && <em>{r.sub}</em>}
          </span>
        </li>
      ))}
    </ol>
  )
}

function SummaryCard({ s, label }: { s: Stats; label: string }) {
  return (
    <div className="w-summary">
      <p className="w-kicker">My {label} on Apple Music</p>
      <div className="w-cols">
        <div>
          <h3>Top artists</h3>
          <ol>
            {s.topArtists.slice(0, 5).map((a, n) => (
              <li key={a.name}>
                <b>{n + 1}</b> {a.name}
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h3>Top songs</h3>
          <ol>
            {s.topSongs.slice(0, 5).map((a, n) => (
              <li key={a.name + a.sub}>
                <b>{n + 1}</b> {a.name}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="w-cols">
        <div>
          <h3>Minutes listened</h3>
          <p className="w-num">{fmtInt(s.totalMinutes)}</p>
        </div>
        <div>
          <h3>{s.topGenres.length ? 'Top genre' : 'Longest streak'}</h3>
          <p className="w-num">{s.topGenres[0]?.name ?? `${s.longestStreak.days} days`}</p>
        </div>
      </div>
    </div>
  )
}

export function Wrapped({ stats: s, label, onClose }: Props) {
  const slides: { bg: string; body: ReactNode }[] = [
    {
      bg: 'g1',
      body: (
        <>
          <p className="w-kicker">Apple Music</p>
          <h2 className="w-huge">Your {label}<br />Wrapped</h2>
          <p className="w-sub">Let’s see what you’ve been playing.</p>
        </>
      ),
    },
    {
      bg: 'g2',
      body: (
        <>
          <p className="w-kicker">You listened for</p>
          <h2 className="w-huge">{fmtInt(s.totalMinutes)}</h2>
          <p className="w-sub">minutes. That’s about {fmtDuration(s.totalMinutes)} of music across {fmtInt(s.totalPlays)} plays.</p>
        </>
      ),
    },
  ]
  if (s.firstSong) {
    slides.push({
      bg: 'g3',
      body: (
        <>
          <p className="w-kicker">It all started on {s.firstSong.ts.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })} with</p>
          <h2 className="w-big">{s.firstSong.title}</h2>
          <p className="w-sub">by {s.firstSong.artist}</p>
        </>
      ),
    })
  }
  if (s.topGenres.length) {
    slides.push({
      bg: 'g4',
      body: (
        <>
          <p className="w-kicker">Your sound was</p>
          <h2 className="w-big">{s.topGenres[0].name}</h2>
          <Top5 items={s.topGenres} sub={false} />
        </>
      ),
    })
  }
  if (s.topArtists.length) {
    slides.push({
      bg: 'g5',
      body: (
        <>
          <p className="w-kicker">Your top artist</p>
          <h2 className="w-big">{s.topArtists[0].name}</h2>
          <p className="w-sub">{fmtInt(s.topArtists[0].minutes)} minutes together. Here’s who else was on repeat:</p>
          <Top5 items={s.topArtists} />
        </>
      ),
    })
  }
  if (s.topSongs.length) {
    slides.push({
      bg: 'g6',
      body: (
        <>
          <p className="w-kicker">Your song of the year</p>
          <h2 className="w-big">{s.topSongs[0].name}</h2>
          <p className="w-sub">
            by {s.topSongs[0].sub}, played {fmtInt(s.topSongs[0].plays)} times
          </p>
          <Top5 items={s.topSongs} />
        </>
      ),
    })
  }
  slides.push(
    {
      bg: 'g7',
      body: (
        <>
          <p className="w-kicker">You listen most around {fmtHour(s.peakHour)}</p>
          <h2 className="w-big">You’re a {listenerType(s.peakHour)}</h2>
        </>
      ),
    },
    {
      bg: 'g8',
      body: (
        <>
          <p className="w-kicker">Your longest streak</p>
          <h2 className="w-huge">{s.longestStreak.days} days</h2>
          <p className="w-sub">
            of music in a row
            {s.topDay ? `. Your biggest day was ${fmtDate(s.topDay.date)}, with ${fmtInt(s.topDay.minutes)} minutes.` : '.'}
          </p>
        </>
      ),
    },
    { bg: 'g1', body: null },
  )

  const last = slides.length - 1
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const [saving, setSaving] = useState(false)
  const card = useRef<HTMLDivElement>(null)

  const go = useCallback((d: number) => setI((n) => Math.max(0, Math.min(last, n + d))), [last])

  useEffect(() => {
    if (paused || i === last) return
    const t = setTimeout(() => go(1), SLIDE_MS)
    return () => clearTimeout(t)
  }, [i, paused, last, go])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight' || e.key === ' ') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, onClose])

  async function save() {
    if (!card.current) return
    setSaving(true)
    try {
      const url = await toPng(card.current, { pixelRatio: 2, cacheBust: true })
      const a = document.createElement('a')
      a.href = url
      a.download = `apple-music-wrapped-${label.toLowerCase().replace(/\s+/g, '-')}.png`
      a.click()
    } finally {
      setSaving(false)
    }
  }

  const slide = slides[i]
  return (
    <div className="wrapped" role="dialog" aria-label="Your Wrapped">
      <div className={`w-stage ${slide.bg}`} key={i}>
        <div className="w-bars">
          {slides.map((_, n) => (
            <span key={n} className={n < i ? 'done' : n === i ? (paused || i === last ? 'done' : 'now') : ''} style={{ animationDuration: `${SLIDE_MS}ms` }} />
          ))}
        </div>
        <button className="w-close" onClick={onClose} aria-label="Close">
          ✕
        </button>

        {i === last ? (
          <div className="w-body w-final">
            <div ref={card} className="w-capture">
              <SummaryCard s={s} label={label} />
            </div>
            <div className="w-actions">
              <button className="primary" onClick={save} disabled={saving}>
                {saving ? 'Saving…' : 'Save image to share'}
              </button>
              <button onClick={() => setI(0)}>Replay</button>
              <button className="ghost" onClick={onClose}>
                Back to dashboard
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="w-body">{slide.body}</div>
            <button className="w-tap left" aria-label="Previous" onClick={() => go(-1)} />
            <button
              className="w-tap right"
              aria-label="Next"
              onClick={() => go(1)}
              onPointerDown={() => setPaused(true)}
              onPointerUp={() => setPaused(false)}
              onPointerLeave={() => setPaused(false)}
            />
          </>
        )}
      </div>
    </div>
  )
}
