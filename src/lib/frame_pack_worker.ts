// Turns frames into NV12 on the card and reads them back, off the page's thread (frame_pack.ts): one of a few that take
// the frames in turn, by a context of its own. A frame comes as a bitmap, which stays on the card
import type { PackAnswer, PackWork } from './frame_pack'

const VERTEX = `#version 300 es
  void main () {
    gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
  }
`

// NV12 in an RGBA target a quarter as wide as the frame: a texel is four bytes of a row. Luma rows first, top down,
// then chroma rows, U and V in turn, each the mean of a 2x2 block, which the texture's filter takes at the block's
// middle. BT.709, video range
const PACK = `#version 300 es
  precision highp float;
  uniform sampler2D u_frame;
  uniform vec2 u_size;   // the frame in pixels
  out vec4 bytes;

  vec3 at (float x, float y) { return texture(u_frame, vec2(x, y) / u_size).rgb; }
  float luma (vec3 c) { return 0.0627 + dot(c, vec3(0.1826, 0.6142, 0.0620)); }
  float blue (vec3 c) { return 0.5020 + dot(c, vec3(-0.1006, -0.3386, 0.4392)); }
  float red (vec3 c) { return 0.5020 + dot(c, vec3(0.4392, -0.3989, -0.0403)); }

  void main () {
    float row = floor(gl_FragCoord.y);
    float x = floor(gl_FragCoord.x) * 4.0;
    if (row < u_size.y) {
      float y = row + 0.5;
      bytes = vec4(luma(at(x + 0.5, y)), luma(at(x + 1.5, y)), luma(at(x + 2.5, y)), luma(at(x + 3.5, y)));
    } else {
      float y = 2.0 * (row - u_size.y) + 1.0;
      vec3 a = at(x + 1.0, y);
      vec3 b = at(x + 3.0, y);
      bytes = vec4(blue(a), red(a), blue(b), red(b));
    }
  }
`

// A turn of the event loop that no timer holds back
const channel = new MessageChannel()
let wake: (() => void) | null = null
channel.port1.onmessage = () => {
  const go = wake
  wake = null
  go?.()
}
const pause = () => new Promise<void>(resolve => {
  wake = resolve
  channel.port2.postMessage(0)
})

const answer = (told: PackAnswer, transfer: Transferable[] = []) => self.postMessage(told, { transfer })

function createReader (width: number, height: number, slots: number) {
  const gl = new OffscreenCanvas(1, 1).getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, PACK]] as const) {
    const shader = gl.createShader(type)
    if (!shader) continue
    gl.shaderSource(shader, text)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.uniform2f(gl.getUniformLocation(program, 'u_size'), width, height)

  const packedWidth = width / 4
  const packedHeight = height * 1.5
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, packedWidth, packedHeight)
  const packed = gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer())
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, packed, 0)
  gl.viewport(0, 0, packedWidth, packedHeight)
  // The frame as the bitmap holds it, its top row first
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

  const bytes = width * height * 1.5
  const buffers = Array.from({ length: slots }, () => {
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer)
    gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes, gl.STREAM_READ)
    return buffer
  })
  let next = 0
  // Reads collected in the order they were started
  let last = Promise.resolve()
  return ({ slot, frame, into }: Extract<PackWork, { slot: number }>) => {
    const buffer = buffers[next]
    next = (next + 1) % slots
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, frame)
    frame.close()
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer)
    gl.readPixels(0, 0, packedWidth, packedHeight, gl.RGBA, gl.UNSIGNED_BYTE, 0)
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
    last = last.then(async () => {
      if (!fence || gl.isContextLost()) return answer({ slot, error: 'The browser took back the context that reads the frames' })
      while (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) await pause()
      gl.deleteSync(fence)
      const told = into ?? new ArrayBuffer(bytes)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer)
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, new Uint8Array(told))
      answer({ slot, bytes: told }, [told])
    })
  }
}

let read: ReturnType<typeof createReader> = null
self.onmessage = ({ data }: MessageEvent<PackWork>) => {
  if ('slot' in data) return read?.(data)
  read = createReader(data.width, data.height, data.slots)
  answer({ ready: read !== null })
}
