// A program the scene starts after its first ones (a composite's or a step's variant, an effect's passes) linked in a
// context of its own first, so that Chrome keeps it on the disk (askCompiled of gl_program.ts says why a link in the
// scene's own context, asked by then, is kept in its memory alone). The scene's context links it once this one has it,
// from the browser's memory: 17 ms for a small program, 0.3 to 0.4 s for the field's step, off the page's thread. The
// browser started again then draws a preset's own variant in a second, where it compiled it for 6 to 50 s.
//
// The rule is Chromium's, and so is the way round it: another browser, which may share no program between two contexts,
// would compile each twice.
import type { LinkAside, ProgramBuild } from './gl_program'

// How often a context beside is asked for its programs, ms
const ASIDE_POLL_MS = 50

// A context and the programs handed to it in one task: asked once, it links no more
interface Aside {
  gl: WebGL2RenderingContext
  sent: { build: ProgramBuild | null, linked: () => void }[]
}
let open: Aside | null = null

function watch (aside: Aside) {
  if (open === aside) open = null
  const { gl } = aside
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  aside.sent = aside.sent.filter(({ build, linked }) => {
    if (build && !gl.isContextLost()) {
      if (parallel && !gl.getProgramParameter(build.program, parallel.COMPLETION_STATUS_KHR)) return true
      // The ask that takes the program, which the disk then keeps
      gl.getProgramParameter(build.program, gl.LINK_STATUS)
    }
    linked()
    return false
  })
  if (aside.sent.length > 0) setTimeout(() => watch(aside), ASIDE_POLL_MS)
  else gl.getExtension('WEBGL_lose_context')?.loseContext()
}

const link: LinkAside = (start, linked) => {
  if (!open) {
    // The scene's own card (CONTEXT_ATTRIBUTES of particle_renderer.ts)
    const gl = new OffscreenCanvas(1, 1).getContext('webgl2', { alpha: false, depth: false, antialias: false, powerPreference: 'high-performance' })
    if (!gl) return linked()
    const aside: Aside = { gl, sent: [] }
    open = aside
    setTimeout(() => watch(aside), 0)
  }
  open.sent.push({ build: start(open.gl), linked })
}

/** What links a program beside in this browser (linkAsideBy of gl_program.ts), null where none is needed */
export const programAside = (): LinkAside | null => 'userAgentData' in navigator && typeof OffscreenCanvas !== 'undefined' ? link : null
