// Reads the maps of the scene's Earth for earth_painter.ts, in a worker of its own: a map of 67 million texels is a tenth of a
// second to decode and as long to turn into numbers, which the page's thread has no room for. It hands them over a strip of rows at a time, the
// next one once it is asked for, so no more than a strip waits beside the map being read.
import { readPicture } from './picture'

/** A map to be read: its address, the longest side kept of it, texels, and whether its first two channels hold all of it */
export interface MapAsked {
  url: string
  most: number
  two: boolean
}
/** What comes of it, by the map's place in the list asked for: first its size, then its rows from the top down */
export type MapTold =
  | { kind: 'size', map: number, width: number, height: number }
  | { kind: 'rows', map: number, from: number, rows: number, data: Uint8Array<ArrayBuffer> }
  | { kind: 'done' }
  | { kind: 'wrong', words: string }
/** The maps asked for and the texels of a strip; then, a strip each, that the next may come */
export type ReaderAsked = { maps: readonly MapAsked[], texels: number } | 'next'

const page = self as unknown as { postMessage: (told: MapTold, moved?: Transferable[]) => void, onmessage: ((event: MessageEvent<ReaderAsked>) => void) | null }

let room = 1
let wake: (() => void) | null = null
const mayGo = async () => {
  while (room === 0) await new Promise<void>(resolve => { wake = resolve })
  room--
}

async function read (maps: readonly MapAsked[], texels: number) {
  // All fetched at once, but decoded one after another: each is up to a quarter of a gigabyte so
  const fetched = maps.map(({ url }) => fetch(url).then(answer => (answer.ok ? answer.blob() : null), () => null))
  for (let map = 0; map < maps.length; map++) {
    const { url, most, two } = maps[map]
    const blob = await fetched[map]
    const held = blob && URL.createObjectURL(blob)
    const picture = await readPicture(url, held ? { [url]: held } : {}, most)
    if (held) URL.revokeObjectURL(held)
    const { width, height } = picture
    page.postMessage({ kind: 'size', map, width, height })
    const strip = Math.max(Math.floor(texels / width), 1)
    const canvas = new OffscreenCanvas(width, Math.min(strip, height))
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('a 2D canvas is not available to read the Earth\'s maps in')
    for (let from = 0; from < height; from += strip) {
      await mayGo()
      const rows = Math.min(strip, height - from)
      ctx.drawImage(picture, 0, -from)
      const four = ctx.getImageData(0, 0, width, rows).data
      const data = two ? new Uint8Array(2 * width * rows) : new Uint8Array(four.buffer as ArrayBuffer)
      if (two) {
        for (let texel = 0; texel < width * rows; texel++) {
          data[2 * texel] = four[4 * texel]
          data[2 * texel + 1] = four[4 * texel + 1]
        }
      }
      page.postMessage({ kind: 'rows', map, from, rows, data }, [data.buffer])
    }
    picture.close()
  }
  page.postMessage({ kind: 'done' })
}

page.onmessage = ({ data }) => {
  if (data === 'next') {
    room++
    wake?.()
    wake = null
    return
  }
  read(data.maps, data.texels).catch((error: unknown) => page.postMessage({ kind: 'wrong', words: error instanceof Error ? error.message : String(error) }))
}
