import { expectLightTime, layLightTime } from './light_time'
import { layRayImage } from './ray_image'

// How many workers share the tables, as many as the built page's HTML starts
const TABLE_PARTS = 4

interface TablePart { rays: Float32Array | null, times: Float32Array }

declare global {
  interface Window {
    // The tables' parts, from the workers the built page's HTML starts (earlyTables of vite.config.ts); none in development
    lightTables?: Promise<TablePart[]>
  }
}

const makePart = (part: number) => new Promise<TablePart>((resolve, reject) => {
  const worker = new Worker(new URL('./table_worker.ts', import.meta.url), { type: 'module', name: `${part}/${TABLE_PARTS}` })
  // Its part, then a word that it has kept it and is done
  worker.onmessage = ({ data }: MessageEvent<TablePart | null>) => {
    if (data) resolve(data)
    else worker.terminate()
  }
  worker.onerror = reject
})

/**
 * Has workers make the tables of the hole's light while the page opens (table_worker.ts), or takes those its HTML
 * started before this script came; called once, before the scene is made, which waits for them (lightTimeComing). With
 * no worker, or one that fails, the scene works them out itself
 */
export function startTables () {
  expectLightTime(true)
  const making = window.lightTables ?? Promise.all(Array.from({ length: TABLE_PARTS }, (_, part) => makePart(part)))
  making.then(parts => {
    if (parts[0].rays) layRayImage(parts[0].rays)
    layLightTime(parts.map(part => part.times))
  }).catch(() => {}).finally(() => expectLightTime(false))
}
