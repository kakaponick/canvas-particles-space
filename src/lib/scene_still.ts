// A small still of the scene, kept with a preset the viewer saved (preset_store.ts): the canvas alone, so nothing
// that stands over the scene is in it. It is the size of a built-in preset's still (scripts/preset_stills.mjs)
import type { SimulationSettings } from './simulation_presets'

// What a request for a still is answered with: the picture once it is encoded, null where it could not be, and
// the settings the frame was drawn from
export interface SceneStill {
  address: Promise<string | null>
  settings: SimulationSettings
}

const WIDTH = 192
const HEIGHT = 108
// About 5 KB for a dark picture of this size
const QUALITY = 0.8
// The most letters of a still that is taken from a file: many times what one of this size comes to
const MOST_LETTERS = 80_000

/** Whether a text read from storage or a file is such a still, and nothing else an image could be read from */
export const isStill = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= MOST_LETTERS && /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(value)

const addressOf = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(reader.result as string)
  reader.onerror = () => reject(reader.error)
  reader.readAsDataURL(blob)
})

/**
 * The middle of the canvas as a still. Called in the task that drew the canvas: its picture is gone after it
 * (preserveDrawingBuffer is false). The copy is made at once, the encoding off the main thread
 */
export async function readStill (canvas: HTMLCanvasElement): Promise<string | null> {
  try {
    const small = new OffscreenCanvas(WIDTH, HEIGHT)
    const context = small.getContext('2d', { alpha: false })
    if (!context) return null
    const scale = Math.max(WIDTH / canvas.width, HEIGHT / canvas.height)
    const width = canvas.width * scale
    const height = canvas.height * scale
    context.imageSmoothingQuality = 'high'
    context.drawImage(canvas, (WIDTH - width) / 2, (HEIGHT - height) / 2, width, height)
    const address = await addressOf(await small.convertToBlob({ type: 'image/webp', quality: QUALITY }))
    return isStill(address) ? address : null
  } catch {
    // The preset stands without a picture
    return null
  }
}
