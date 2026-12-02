import { unzipSync, strFromU8 } from 'fflate'
import { enrichWithLibrary, parseCsv, type LibraryTrack } from './parse'
import type { ParseResult, Play, SourceFormat } from './types'

interface NamedText {
  name: string
  text: string
}

/** Files inside Apple's export that we know how to read. */
const WANTED = /(play activity|play history daily tracks|library tracks).*\.(csv|json)$/i

/** Expand zips (Apple nests a zip inside the zip) into the text files we care about. */
function expandZip(name: string, bytes: Uint8Array, depth = 0): NamedText[] {
  if (depth > 3) return []
  const out: NamedText[] = []
  const entries = unzipSync(bytes, {
    filter: (f) => /\.zip$/i.test(f.name) || WANTED.test(f.name.split('/').pop() ?? ''),
  })
  for (const [path, data] of Object.entries(entries)) {
    if (/\.zip$/i.test(path)) out.push(...expandZip(path, data, depth + 1))
    else out.push({ name: `${name}/${path}`, text: strFromU8(data) })
  }
  return out
}

async function readFiles(files: File[]): Promise<NamedText[]> {
  const out: NamedText[] = []
  for (const f of files) {
    if (/\.zip$/i.test(f.name)) out.push(...expandZip(f.name, new Uint8Array(await f.arrayBuffer())))
    else out.push({ name: f.name, text: await f.text() })
  }
  return out
}

export interface LoadResult extends ParseResult {
  sources: string[]
}

/**
 * Turn whatever the user dropped in (CSV, JSON, or Apple's zip) into plays.
 * Prefers the detailed Play Activity file; falls back to Daily Tracks.
 * Everything happens in the browser: nothing is uploaded anywhere.
 */
export async function loadFiles(files: File[]): Promise<LoadResult> {
  const texts = await readFiles(files)
  const parsed: (ParseResult & { name: string })[] = []
  let library: LibraryTrack[] = []
  for (const { name, text } of texts) {
    if (/\.json$/i.test(name)) {
      try {
        const data = JSON.parse(text)
        if (Array.isArray(data)) library = library.concat(data)
      } catch {
        /* not a library file */
      }
    } else {
      const r = parseCsv(text)
      if (r.format !== 'unknown') parsed.push({ ...r, name })
    }
  }
  const order: SourceFormat[] = ['play-activity', 'daily-tracks']
  const best = order.map((f) => parsed.filter((p) => p.format === f)).find((g) => g.length > 0) ?? []
  let plays: Play[] = best.flatMap((p) => p.plays)
  if (library.length) plays = enrichWithLibrary(plays, library)
  plays.sort((a, b) => a.ts.getTime() - b.ts.getTime())
  return {
    plays,
    format: best[0]?.format ?? 'unknown',
    skipped: best.reduce((n, p) => n + p.skipped, 0),
    sources: best.map((p) => p.name.split('/').pop() ?? p.name),
  }
}
