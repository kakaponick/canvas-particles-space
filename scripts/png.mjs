// A PNG read and written in Node with nothing but zlib, for a script that lays pictures together (prop.mjs): 8 bits a
// channel, RGB or RGBA, no interlace, which is what a renderer writes. Its tEXt chunks are read and written as pairs.
//
//   readPng(bytes)                   { width, height, rgba, texts }
//   readPng(bytes, { pixels: false })   the size and the texts alone
//   writePng({ width, height, rgba }, texts)   the file's bytes
import zlib from 'node:zlib'
import { Buffer } from 'node:buffer'

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

// The three neighbours' guess a PNG's fourth filter takes: the one nearest left + above - corner
function paeth (left, above, corner) {
  const guess = left + above - corner
  const [a, b, c] = [Math.abs(guess - left), Math.abs(guess - above), Math.abs(guess - corner)]
  return a <= b && a <= c ? left : b <= c ? above : corner
}

export function readPng (bytes, { pixels = true } = {}) {
  if (!SIGNATURE.equals(bytes.subarray(0, 8))) throw new Error('not a PNG')
  const texts = {}
  const data = []
  let width = 0
  let height = 0
  let channels = 0
  for (let at = 8; at < bytes.length;) {
    const length = bytes.readUInt32BE(at)
    const kind = bytes.toString('latin1', at + 4, at + 8)
    const body = bytes.subarray(at + 8, at + 8 + length)
    if (kind === 'IHDR') {
      width = body.readUInt32BE(0)
      height = body.readUInt32BE(4)
      channels = { 2: 3, 6: 4 }[body[9]]
      if (body[8] !== 8 || !channels || body[12] !== 0) throw new Error('a PNG of 8-bit RGB or RGBA with no interlace is read here')
    } else if (kind === 'tEXt') {
      const split = body.indexOf(0)
      texts[body.toString('latin1', 0, split)] = body.toString('latin1', split + 1)
    } else if (kind === 'IDAT') data.push(body)
    at += 12 + length
  }
  if (!pixels) return { width, height, texts }
  const raw = zlib.inflateSync(Buffer.concat(data))
  const stride = width * channels
  const rgba = new Uint8Array(width * height * 4)
  let before = new Uint8Array(stride)
  let line = new Uint8Array(stride)
  for (let y = 0; y < height; y++) {
    const from = y * (stride + 1)
    const filter = raw[from]
    for (let i = 0; i < stride; i++) {
      const left = i >= channels ? line[i - channels] : 0
      const corner = i >= channels ? before[i - channels] : 0
      const guess = filter === 0 ? 0 : filter === 1 ? left : filter === 2 ? before[i] : filter === 3 ? (left + before[i]) >> 1 : paeth(left, before[i], corner)
      line[i] = raw[from + 1 + i] + guess
    }
    for (let x = 0; x < width; x++) {
      for (let k = 0; k < 4; k++) rgba[(y * width + x) * 4 + k] = k < channels ? line[x * channels + k] : 255
    }
    const spare = before
    before = line
    line = spare
  }
  return { width, height, rgba, texts }
}

function chunk (kind, body) {
  const whole = Buffer.alloc(12 + body.length)
  whole.writeUInt32BE(body.length, 0)
  whole.write(kind, 4, 'latin1')
  body.copy(whole, 8)
  whole.writeUInt32BE(zlib.crc32(whole.subarray(4, 8 + body.length)), 8 + body.length)
  return whole
}

export function writePng ({ width, height, rgba }, texts = {}) {
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  const tried = Array.from({ length: 5 }, () => new Uint8Array(stride))
  let before = new Uint8Array(stride)
  let line = new Uint8Array(stride)
  for (let y = 0; y < height; y++) {
    line.set(rgba.subarray(y * stride, (y + 1) * stride))
    // A clear pixel's colour is nothing's: written 0, it packs away
    for (let i = 0; i < stride; i += 4) if (line[i + 3] === 0) line.fill(0, i, i + 3)
    const cost = [0, 0, 0, 0, 0]
    for (let i = 0; i < stride; i++) {
      const value = line[i]
      const left = i >= 4 ? line[i - 4] : 0
      const above = before[i]
      const corner = i >= 4 ? before[i - 4] : 0
      tried[0][i] = value
      tried[1][i] = value - left
      tried[2][i] = value - above
      tried[3][i] = value - ((left + above) >> 1)
      tried[4][i] = value - paeth(left, above, corner)
      for (let filter = 0; filter < 5; filter++) {
        const rest = tried[filter][i]
        cost[filter] += rest < 128 ? rest : 256 - rest
      }
    }
    // The filter whose rests are the smallest, as PNG's own advice has it
    const best = cost.indexOf(Math.min(...cost))
    raw[y * (stride + 1)] = best
    raw.set(tried[best], y * (stride + 1) + 1)
    const spare = before
    before = line
    line = spare
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width, 0)
  head.writeUInt32BE(height, 4)
  head.set([8, 6, 0, 0, 0], 8)
  return Buffer.concat([
    SIGNATURE, chunk('IHDR', head),
    ...Object.entries(texts).map(([name, text]) => chunk('tEXt', Buffer.from(`${name}\0${text}`, 'latin1'))),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))
  ])
}
