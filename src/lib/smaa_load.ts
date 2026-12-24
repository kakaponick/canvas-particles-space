// SMAA's tables (smaa_table.ts), as the page reads them: a chunk of its own, fetched the first time Antialiasing is on and
// handed to the scene (scene.setSmaaTables), as the surrogate of the hole two leave is (remnant_load.ts)
import { AREA_HEIGHT, AREA_WIDTH, SEARCH_HEIGHT, SEARCH_WIDTH } from './screen_shaders'
import type { SmaaTables } from './screen_pass'

async function decodeTables (packed: string): Promise<SmaaTables> {
  const bytes = Uint8Array.from(atob(packed), letter => letter.charCodeAt(0))
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  const all = new Uint8Array(await new Response(stream).arrayBuffer())
  const texels = AREA_WIDTH * AREA_HEIGHT
  const area = new Uint8Array(2 * texels)
  for (let i = 0; i < texels; i++) {
    area[2 * i] = all[i]
    area[2 * i + 1] = all[texels + i]
  }
  return { area, search: all.slice(2 * texels, 2 * texels + SEARCH_WIDTH * SEARCH_HEIGHT) }
}

let reading: Promise<SmaaTables> | null = null

/** Reads the tables once for the page's life; a failed read is tried again at the next call. */
export function readSmaaTables (): Promise<SmaaTables> {
  if (!reading) {
    reading = import('./smaa_table')
      .then(module => decodeTables(module.SMAA_TABLES))
      .catch(error => {
        reading = null
        throw error
      })
  }
  return reading
}
