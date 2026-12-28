// A render that stops and goes on: the copies it leaves of itself as it draws, and the file such a copy is.
// - A copy is the player as one frame left it (createFilmPlayer's tell, copy_file.ts): the matter, the main thread's
//   numbers, the trails, and what is told of the picture so far. The next frame drawn from it is the next frame of the
//   render that left it, byte for byte, on a card of the same name.
// - The film server (mcp/render_keep.mjs) takes each copy, keeps the last two beside the video encoded so far, and hands
//   the newest to the same film's next render by the same code. Which copy goes with which film is the server's to say:
//   here a copy is held to the card alone.
// - A copy is taken on a key frame of the video, where the encoded frames before it end by themselves.
import type { BytesOut } from './state_file'
import { getRenderingContext } from './particle_renderer'

/** What a copy's file tells first: the card it was made on, the render's next frame, and what the player and its watch said */
export interface CopyHead {
  card: string
  frame: number
  player: unknown
  watch: unknown
  // Of a render of a film's part: its first frame's bytes in a word (frameWord in film_render.ts)
  first?: string
}

/** A player's copy on its way to a file: its words, and when the bytes laid beside them are whole */
export interface CopyTold {
  told: unknown
  come: Promise<void>
}

// The least time between two copies, which is what a render that stops loses at most, and the time a copy took as a share of
// the time to the next: at 4K one holds the page some 0.5 s
const KEEP_EVERY_MS = 60_000
const KEEP_SHARE = 0.02

/** The graphics card the page draws by, as its driver names it; '' where the browser does not say */
export function cardName () {
  const gl = getRenderingContext(document.createElement('canvas'))
  if (typeof gl === 'string') return ''
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return name
}

// The file: the words' length in four bytes, the words, then from the next multiple of eight the bytes they point into
const startOf = (words: number) => Math.ceil((4 + words) / 8) * 8

function copyFile (head: CopyHead, out: BytesOut) {
  const words = new TextEncoder().encode(JSON.stringify(head))
  const lead = new Uint8Array(startOf(words.length))
  new DataView(lead.buffer).setUint32(0, words.length, true)
  lead.set(words, 4)
  return new Blob([lead, ...out.pieces] as BlobPart[])
}

/** Reads the copy at `url` */
export async function readCopy (url: string): Promise<{ head: CopyHead, bytes: Uint8Array }> {
  const answer = await fetch(url)
  if (!answer.ok) throw new Error(`The copy the render goes on from could not be read: ${answer.status} ${answer.statusText}`)
  const file = await answer.arrayBuffer()
  const words = new DataView(file).getUint32(0, true)
  return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, words))) as CopyHead, bytes: new Uint8Array(file, startOf(words)) }
}

export interface KeeperOptions {
  // Where a copy is sent: a POST, the frame the render goes on with from it in `frame`
  url: string
  // Frames between two key frames of the video
  apart: number
  // Milliseconds between two copies at the least; unless said, KEEP_EVERY_MS and what KEEP_SHARE asks
  every?: number
  // The frames the render is to go on with from its copies, wherever they lie, in the stead of copies by the clock
  at?: readonly number[]
}

/**
 * Takes the copies of one render as its frames are drawn. `tell` gives the player's copy, its bytes laid into what it is
 * handed, or null where the player cannot be copied (two scenes drawn at once), which the next key frame asks again.
 */
export function createKeeper ({ url, apart, every, at }: KeeperOptions, tell: (out: BytesOut) => (CopyTold & Pick<CopyHead, 'watch' | 'first'>) | null) {
  const card = cardName()
  const kept = { copies: 0, megabytes: 0, held: 0, wrong: '' }
  let sending: Promise<void> | null = null
  let last = performance.now()
  let wait = every ?? KEEP_EVERY_MS

  async function send (frame: number, { told, watch, first, come }: CopyTold & Pick<CopyHead, 'watch' | 'first'>, out: BytesOut, began: number) {
    try {
      await come
      const sent = await fetch(`${url}?frame=${frame}`, { method: 'POST', body: copyFile({ card, frame, player: told, watch, first }, out) })
      if (!sent.ok) throw new Error(`${sent.status} ${await sent.text()}`)
      kept.copies++
      kept.megabytes = Math.round(out.size / 1e5) / 10
    } catch (error) {
      // The film is drawn all the same
      kept.wrong = error instanceof Error ? error.message : String(error)
    }
    last = performance.now()
    wait = every ?? Math.max(KEEP_EVERY_MS, (last - began) / KEEP_SHARE)
    sending = null
  }

  return {
    kept,
    /** Hears that frame `index` is drawn; to be waited for where the frames are named (`at`) */
    async drawn (index: number) {
      const frame = index + 1
      if (at ? !at.includes(frame) : frame % apart !== 0 || sending !== null || performance.now() - last < wait) return
      await sending
      if (kept.wrong) return
      const began = performance.now()
      const out: BytesOut = { pieces: [], size: 0 }
      let copy: ReturnType<typeof tell>
      try {
        copy = tell(out)
      } catch (error) {
        kept.wrong = error instanceof Error ? error.message : String(error)
        return
      }
      if (!copy) return
      kept.held = Math.max(kept.held, Math.round(performance.now() - began))
      sending = send(frame, copy, out, began)
    },
    /** Settles once no copy is on its way */
    async rest () { await sending }
  }
}
