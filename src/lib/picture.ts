// How the page reads a picture, for every part of it that takes one: a film's pictures and globes
// (film_graphics.ts), a shape of the field drawn from a picture (shape_table.ts) and the planet's map
// (planet_map.ts). `urls` gives the address a written `src` is read at, for a film server that hands out
// files of its own machine; without one a `src` is its address. An SVG is drawn by an image element first,
// since createImageBitmap takes no SVG of its own.

// The longest side an SVG is drawn at, pixels: a drawing has no resolution of its own, and this is sharp at
// the height of a 4K frame
const SVG_SIDE = 2048

const isSvg = (blob: Blob, src: string) =>
  blob.type === 'image/svg+xml' || /\.svg($|[?#])/i.test(src) || src.startsWith('data:image/svg')

async function drawSvg (blob: Blob): Promise<ImageBitmap> {
  const url = URL.createObjectURL(blob.type === 'image/svg+xml' ? blob : new Blob([blob], { type: 'image/svg+xml' }))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    // An SVG with no size of its own is drawn square
    const width = image.naturalWidth || 1
    const height = image.naturalHeight || 1
    const scale = SVG_SIDE / Math.max(width, height)
    // Drawn on a canvas first: Chrome makes a blank bitmap of an SVG image it is asked to resize
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('a 2D canvas is not available to draw the picture in')
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    return await createImageBitmap(canvas)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Reads a picture as the browser draws it, `most` pixels its longest side; throws with what is wrong, naming the picture. */
export async function readPicture (src: string, urls: Record<string, string> = {}, most = Infinity): Promise<ImageBitmap> {
  const name = src.startsWith('data:') ? 'a picture given as data' : `the picture "${src}"`
  let blob: Blob
  try {
    const response = await fetch(urls[src] ?? src)
    if (!response.ok) throw new Error(`the answer was ${response.status}`)
    blob = await response.blob()
  } catch (error) {
    throw new Error(`${name} cannot be read (${error instanceof Error ? error.message : String(error)}). ` +
      'A picture is a data URL, a URL that allows other pages to read it, a file of the page or, through the film server, a path on its machine')
  }
  try {
    if (isSvg(blob, src)) return await drawSvg(blob)
    const whole = await createImageBitmap(blob)
    const share = most / Math.max(whole.width, whole.height)
    if (share >= 1) return whole
    const smaller = await createImageBitmap(whole, { resizeWidth: Math.round(whole.width * share), resizeHeight: Math.round(whole.height * share), resizeQuality: 'high' })
    whole.close()
    return smaller
  } catch {
    throw new Error(`${name} is not a picture the browser can draw (png, jpeg, webp, gif, avif, svg)`)
  }
}
