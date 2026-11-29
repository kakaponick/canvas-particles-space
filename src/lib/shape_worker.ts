// Spreads a shape's places off the main thread (shape_spread.ts), so the scene's frames do not wait for it:
// shape_table.ts sends the drawn shape as a bitmap with its number, and gets back the table, or what is wrong,
// under that number. Its pixels are read here too, since reading a canvas back holds a thread for milliseconds
import { spreadOver, type ShapeReading } from './shape_spread'

self.onmessage = (event: MessageEvent<{ id: number, picture: ImageBitmap, reading: ShapeReading }>) => {
  const { id, picture, reading } = event.data
  try {
    const { width, height } = picture
    const ctx = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('a 2D canvas is not available to read the shape in')
    ctx.drawImage(picture, 0, 0)
    picture.close()
    const table = spreadOver({ ...reading, pixels: ctx.getImageData(0, 0, width, height).data, width, height })
    self.postMessage({ id, table }, { transfer: [table.points.buffer] })
  } catch (error) {
    self.postMessage({ id, error: error instanceof Error ? error.message : String(error) })
  }
}
