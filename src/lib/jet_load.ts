// The jets' tables (jet_table.ts), read for the page and a film's render, which each hand them to the scene
// (scene.setJetField): the scene reads no network. A kind's five files of public/jets, one to a spin of the
// library, are fetched, unzipped and laid out off the main thread (jet_worker.ts), since laying out a kind's
// 200 snapshots is a long task that would make a frame jump; once a kind for the page's life, a failed read
// tried again at the next call. A spin whose file cannot be read is left out, and the field is read between
// the spins that are there.
import { JET_KINDS, JET_SPINS, jetField, jetFileName, type JetField, type JetTable } from './jet_table'

const reading = new Map<number, Promise<JetField>>()

/** A kind's tables as the scene takes them (1 SANE, 2 MAD, as Magnetic Field names them) */
export function readJetField (kind: number): Promise<JetField> {
  let held = reading.get(kind)
  if (!held) {
    const urls = JET_SPINS.map(spin => new URL(`${import.meta.env.BASE_URL}jets/${jetFileName(kind, spin)}`, location.href).href)
    held = readTables(urls).then(tables => {
      const field = jetField(tables)
      if (!field) throw new Error(`the ${JET_KINDS[kind]} jets' tables are none or of more than one grid`)
      return field
    })
    held.catch(() => reading.delete(kind))
    reading.set(kind, held)
  }
  return held
}

function readTables (urls: string[]): Promise<JetTable[]> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./jet_worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (event: MessageEvent<{ tables?: JetTable[], error?: string }>) => {
      worker.terminate()
      if (event.data.tables) resolve(event.data.tables)
      else reject(new Error(event.data.error ?? 'the jets\' tables were not read'))
    }
    worker.onerror = event => {
      worker.terminate()
      reject(new Error(event.message))
    }
    worker.postMessage({ urls })
  })
}

/** The kinds of the jets' field a film's settings and tracks ever name, for its render to read beforehand */
export function filmJetKinds (start: number, tracked: readonly number[]): number[] {
  const kinds = new Set<number>()
  for (const value of [start, ...tracked]) {
    const kind = Math.round(value)
    if (kind > 0 && kind < JET_KINDS.length) kinds.add(kind)
  }
  return [...kinds]
}
