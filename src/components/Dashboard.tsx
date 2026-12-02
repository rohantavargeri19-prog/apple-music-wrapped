import { fmtDate, fmtDuration, fmtHour, fmtInt, fmtMonth, WEEKDAYS } from '../lib/format'
import { listenerType, type Stats } from '../lib/stats'
import { MinutesBars } from './charts'
import { TopList } from './TopList'

interface Props {
  stats: Stats
  years: number[]
  year: number | 'all'
  onYear: (y: number | 'all') => void
  onWrapped: () => void
  onReset: () => void
  sourceLabel: string
}

function Tile({ label, value, note, small }: { label: string; value: string; note?: string; small?: boolean }) {
  return (
    <div className="tile">
      <span className="tile-label">{label}</span>
      <strong className={`tile-value${small ? " small" : ""}`}>{value}</strong>
      {note && <span className="tile-note">{note}</span>}
    </div>
  )
}

export function Dashboard({ stats: s, years, year, onYear, onWrapped, onReset, sourceLabel }: Props) {
  const multiYear = s.byMonth.length > 12
  return (
    <main className="dash">
      <header className="dash-head">
        <div>
          <p className="eyebrow">{sourceLabel}</p>
          <h1>{year === 'all' ? 'All time' : year} in music</h1>
        </div>
        <div className="controls">
          <select value={String(year)} onChange={(e) => onYear(e.target.value === 'all' ? 'all' : Number(e.target.value))} aria-label="Year">
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
            <option value="all">All time</option>
          </select>
          <button className="primary" onClick={onWrapped}>
            ▶ Play my Wrapped
          </button>
          <button className="ghost" onClick={onReset}>
            Load other data
          </button>
        </div>
      </header>

      <section className="tiles">
        <Tile label="Minutes listened" value={fmtInt(s.totalMinutes)} note={`about ${fmtDuration(s.totalMinutes)}`} />
        <Tile label="Plays" value={fmtInt(s.totalPlays)} note={`${fmtInt(s.uniqueSongs)} different songs`} />
        <Tile label="Artists" value={fmtInt(s.uniqueArtists)} note={s.uniqueAlbums ? `${fmtInt(s.uniqueAlbums)} albums` : undefined} />
        <Tile
          label="Longest streak"
          value={`${s.longestStreak.days} days`}
          note={s.longestStreak.days ? `${fmtDate(s.longestStreak.start)} to ${fmtDate(s.longestStreak.end)}` : undefined}
        />
        <Tile label="Days with music" value={fmtInt(s.daysListened)} note={s.topDay ? `Biggest: ${fmtDate(s.topDay.date)}` : undefined} />
        <Tile small label="You’re a" value={listenerType(s.peakHour)} note={`Peak hour: ${fmtHour(s.peakHour)}`} />
      </section>

      <div className="grid">
        <TopList stats={s} />
        <section className="card">
          <h2>Listening by month</h2>
          <MinutesBars
            data={s.byMonth.map((m) => ({ label: multiYear ? m.month : fmtMonth(m.month), minutes: m.minutes }))}
            tickInterval={multiYear ? 'preserveStartEnd' as never : 0}
          />
          <h2>Time of day</h2>
          <MinutesBars data={s.byHour.map((m, h) => ({ label: fmtHour(h), minutes: m }))} tickInterval={5} height={180} />
          <h2>Day of week</h2>
          <MinutesBars data={s.byWeekday.map((m, i) => ({ label: WEEKDAYS[i], minutes: m }))} height={160} />
        </section>
      </div>

      <footer className="foot">
        Your data never leaves this browser tab. Not affiliated with Apple.
      </footer>
    </main>
  )
}
