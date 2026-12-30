// A film's finished frames as NV12 bytes for an encoder outside the browser: turned on the graphics card (a plane of
// luma, then the two chromas side by side at half the size, 1.5 bytes a pixel in place of 4) and read back a few frames
// behind the drawing. The copy out of the card's memory holds its thread for 3 ms of a frame at 1080p and 17 in 4K (a pod's RTX A4000), so
// READERS workers (frame_pack_worker.ts) take the frames in turn, each by a context of its own. Only the film server's
// browser has such an encoder (`window.spaceEncoder`, mcp/local_encoder.cjs), so a visitor's page never makes a packer.

// What the film server's browser gives the page: ffmpeg with its input open, taking frames as they come
export interface LocalEncoderJob {
  // Where the mp4 is written, on the server's machine
  path: string
  width: number
  height: number
  fps: number
  bitrate: number
  // How fine the processor's encoder keeps the picture, lower finer, for as many bits as `bitrate` at most; the card's goes by the bitrate
  quantizer: number
  // Frames from one key frame to the next, on each multiple of them; whether the file is written in fragments, one a key frame,
  // each whole by itself, and is not taken away where the encoding stops (render_copy.ts)
  keyFrames: number
  fragments: boolean
  duration: number
  // Address of a sound file laid under the picture, and the bits a second it is given
  audio?: string
  audioBitrate: number
}

export interface LocalEncoder {
  // Settles once the encoder has taken the frame; only then may `bytes` be written again
  write: (bytes: Uint8Array) => Promise<void>
  // Waits for the file; its size in bytes
  close: () => Promise<number>
  // Stops the encoder and takes away what it wrote
  cancel: () => void
}

declare global {
  interface Window {
    // `place`: what it runs on, as a render's answer says it
    spaceEncoder?: { place: string; open: (job: LocalEncoderJob) => LocalEncoder }
  }
}

// How many threads read frames back, and the reads each has under way: one the card finishes while the next is drawn
const READERS = 3
const SLOTS_EACH = 2

// NV12: four bytes of a row to a texel, two luma rows to a chroma row
export const packable = (width: number, height: number) => width % 4 === 0 && height % 2 === 0

export interface FramePacker {
  slots: number
  // Starts the read of the frame now on the source canvas into a slot
  start: (slot: number) => void
  // A slot's frame, once it is read; the caller's until it is handed back by `free`
  finish: (slot: number) => Promise<Uint8Array>
  free: (bytes: Uint8Array) => void
  dispose: () => void
}

// What a reader is sent: the frames' size first, then a frame with its slot and a buffer to fill, where one is free
export type PackWork = { width: number, height: number, slots: number } | { slot: number, frame: ImageBitmap, into?: ArrayBuffer }
// and answers: once whether it can, then each frame's bytes
export type PackAnswer = { ready: boolean } | { slot: number, bytes: ArrayBuffer } | { slot: number, error: string }

// Null where a worker cannot have WebGL 2 or the shader does not build; the film is then encoded by the browser
export async function createFramePacker (source: HTMLCanvasElement): Promise<FramePacker | null> {
  const { width, height } = source
  const readers = Array.from({ length: READERS }, () => new Worker(new URL('./frame_pack_worker.ts', import.meta.url), { type: 'module' }))
  const slots = READERS * SLOTS_EACH
  const waiting: ({ resolve: (bytes: Uint8Array) => void, reject: (error: Error) => void } | null)[] = Array.from({ length: slots }, () => null)
  const reads: (Promise<Uint8Array> | null)[] = Array.from({ length: slots }, () => null)
  const spare: ArrayBuffer[] = []
  const dispose = () => { for (const reader of readers) reader.terminate() }
  const able = await Promise.all(readers.map(reader => new Promise<boolean>(resolve => {
    reader.onerror = () => {
      resolve(false)
      for (const one of waiting) one?.reject(new Error('A thread that reads the frames back stopped'))
    }
    reader.onmessage = ({ data }: MessageEvent<PackAnswer>) => {
      if ('ready' in data) return resolve(data.ready)
      const one = waiting[data.slot]
      waiting[data.slot] = null
      if ('error' in data) one?.reject(new Error(data.error))
      else one?.resolve(new Uint8Array(data.bytes))
    }
    reader.postMessage({ width, height, slots: SLOTS_EACH } satisfies PackWork)
  })))
  if (!able.every(Boolean)) {
    dispose()
    return null
  }
  return {
    slots,
    start (slot) {
      reads[slot] = new Promise((resolve, reject) => {
        waiting[slot] = { resolve, reject }
        // The canvas is taken as it stands at the call
        createImageBitmap(source).then(frame => {
          const into = spare.pop()
          readers[slot % READERS].postMessage({ slot, frame, into } satisfies PackWork, into ? [frame, into] : [frame])
        }).catch(reject)
      })
      // Heard by `finish`, which may come after it failed
      reads[slot].catch(() => {})
    },
    finish: slot => reads[slot] ?? Promise.reject(new Error(`No frame is read into slot ${slot}`)),
    free: bytes => { spare.push(bytes.buffer as ArrayBuffer) },
    dispose
  }
}
