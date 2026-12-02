import { useMemo, useState } from 'react'
import { Dashboard } from './components/Dashboard'
import { Landing } from './components/Landing'
import { Wrapped } from './components/Wrapped'
import { loadFiles } from './lib/load'
import { parseCsv } from './lib/parse'
import { generateSampleCsv } from './lib/sample'
import { computeStats, filterYear, yearsIn } from './lib/stats'
import type { Play } from './lib/types'

export default function App() {
  const [plays, setPlays] = useState<Play[] | null>(null)
  const [source, setSource] = useState('')
  const [year, setYear] = useState<number | 'all'>('all')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showWrapped, setShowWrapped] = useState(false)

  const years = useMemo(() => (plays ? yearsIn(plays) : []), [plays])
  const stats = useMemo(() => (plays ? computeStats(filterYear(plays, year)) : null), [plays, year])

  function show(p: Play[], label: string) {
    setPlays(p)
    setSource(label)
    setYear(yearsIn(p)[0] ?? 'all')
  }

  async function handleFiles(files: File[]) {
    if (!files.length) return
    setBusy(true)
    setError(null)
    try {
      const r = await loadFiles(files)
      if (!r.plays.length) {
        setError(
          r.format === 'unknown'
            ? 'Couldn’t find Apple Music play history in those files. Try the whole zip from Apple, or “Apple Music Play Activity.csv”.'
            : 'Found your history file, but it has no plays longer than 30 seconds.',
        )
        return
      }
      show(r.plays, `From ${r.sources.join(', ')}`)
    } catch (e) {
      setError(`Couldn’t read that file: ${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  function handleSample() {
    show(parseCsv(generateSampleCsv()).plays, 'Sample data (fictional artists)')
  }

  if (!plays || !stats) return <Landing onFiles={handleFiles} onSample={handleSample} busy={busy} error={error} />

  return (
    <>
      <Dashboard
      stats={stats}
      years={years}
      year={year}
      onYear={setYear}
      onWrapped={() => setShowWrapped(true)}
      onReset={() => setPlays(null)}
      sourceLabel={source}
      />
      {showWrapped && <Wrapped stats={stats} label={year === 'all' ? 'All Time' : String(year)} onClose={() => setShowWrapped(false)} />}
    </>
  )
}
