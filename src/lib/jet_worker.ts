// Reads a kind's jets' tables off the main thread for jet_load.ts: each file fetched, unzipped when it is
// gzip's, and laid out (readJetTable); the tables go back with their bytes handed over, not copied. A file that
// cannot be read is left out; none read is an error.
import { readJetTable, type JetTable } from './jet_table'

interface Scope {
  onmessage: ((event: MessageEvent<{ urls: string[] }>) => void) | null
  postMessage: (message: unknown, transfer?: Transferable[]) => void
}
const scope = self as unknown as Scope

async function readOne (url: string): Promise<JetTable | null> {
  const response = await fetch(url)
  if (!response.ok) return null
  let bytes = new Uint8Array(await response.arrayBuffer())
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    const unzipped = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    bytes = new Uint8Array(await new Response(unzipped).arrayBuffer())
  }
  return readJetTable(bytes)
}

scope.onmessage = async event => {
  try {
    const read = await Promise.all(event.data.urls.map(url => readOne(url).catch(() => null)))
    const tables = read.filter((table): table is JetTable => table !== null)
    if (tables.length === 0) throw new Error(`none of ${event.data.urls.length} jets' tables could be read`)
    scope.postMessage({ tables }, tables.flatMap(table => [table.motion.buffer, table.energy.buffer, table.lines.buffer]))
  } catch (error) {
    scope.postMessage({ error: error instanceof Error ? error.message : String(error) })
  }
}
