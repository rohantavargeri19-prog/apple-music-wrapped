import { useRef, useState } from 'react'

interface Props {
  onFiles: (files: File[]) => void
  onSample: () => void
  busy: boolean
  error: string | null
}

export function Landing({ onFiles, onSample, busy, error }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  return (
    <main className="landing">
      <header className="hero">
        <p className="eyebrow">Your year in music</p>
        <h1>
          Apple Music <span className="accent">Wrapped</span>
        </h1>
        <p className="lede">
          Drop in your Apple privacy export and get your top songs, artists, albums and genres, when you listen,
          your longest streak, and a shareable year-in-review. Everything runs in your browser. Nothing is uploaded.
        </p>
      </header>

      <div
        className={`dropzone${over ? ' over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          onFiles([...e.dataTransfer.files])
        }}
        onClick={() => input.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
      >
        <input
          ref={input}
          type="file"
          multiple
          accept=".zip,.csv,.json"
          hidden
          onChange={(e) => e.target.files && onFiles([...e.target.files])}
        />
        <strong>{busy ? 'Reading your listening history…' : 'Drop your export here'}</strong>
        <span>The whole .zip from Apple, or “Apple Music Play Activity.csv”</span>
      </div>
      {error && <p className="error">{error}</p>}

      <button className="ghost" onClick={onSample} disabled={busy}>
        No export yet? Try it with sample data
      </button>

      <section className="howto">
        <h2>Getting your data from Apple</h2>
        <ol>
          <li>
            Go to <a href="https://privacy.apple.com" target="_blank" rel="noreferrer">privacy.apple.com</a> and sign
            in with your Apple Account.
          </li>
          <li>Choose “Request a copy of your data”.</li>
          <li>Tick “Apple Media Services information” and continue.</li>
          <li>Apple emails you when it’s ready, usually within a few days.</li>
          <li>Download the zip and drop it above. You don’t need to unzip it.</li>
        </ol>
      </section>
    </main>
  )
}
