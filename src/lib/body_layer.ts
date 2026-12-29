// The layers the bodies drawn by passes of their own hand the composite (composite_bodies_layers.ts), and the one shape such
// a pass answers (BodyPass; the passes are the rows of bodies.ts).
//
// - Two layers part the bodies at the plane through the centre, where the hole or what stands in its stead is: what lies beyond
//   it, and what lies before it. Each holds light and, in alpha, the share of what stands behind that passes, so a frame lays
//   its bodies farthest first, each over what the layers hold, and any number of them stand in one frame.
// - What lies beyond is kept in parts, since a hole's lens moves what stands behind it by how far behind that is: the far half
//   of what reaches past the centre, a galaxy or a cluster, and over it a neighbour's, both read straight, their passes having
//   bent their own rays; and a blast's, read through a share of the sky's bend (bentShare).
// - Where nothing stands at the centre a galaxy or a cluster is not parted. All of it lies in a layer of its own with the field's
//   trails over it, and in its alpha the share of the sky's light it lets by. The composite reads that in the trails' stead
//   (`point`), so it takes no sampler of its sixteen.
// - Nothing of them is made until a frame shows a body.
//
// A simplification (the operator's standing word of 09.12.2026, taken 28.12.2026): the gas of two bodies is parted at one plane
// and laid body over body, by which stands nearer (BodyPass's `nearest`). It leaves out gas of two bodies in one place, each inside the
// other. It stops holding where a neighbour star or its disc stands within a blast's gas, and where a galaxy's or a cluster's
// dust stands among a blast's: the light is right in sum, and what dims what is told by the body, not the depth. Nature's would
// be one march through all of it: every body's gas read at every step, some 50 to 100 steps a pixel, 5 to 10 ms of an RTX 3070
// at 1080p over what the passes apart take (a blast some 2, a neighbour filling the frame 11), in one program no driver compiles in a minute.
//
// A second one, by the same word, taken 28.12.2026: beside a traced disc the layer before the centre lies over the whole disc. It leaves
// out the disc's near half, which stands before the centre too and hides what lies between it and the hole. It stops holding where what
// lies before the centre lies within the disc's reach (Flow Trace's flows): a neighbour's gas that falls onto it, a small galaxy or
// cluster. Nature's would cost the layer parted once more at the disc's own plane: a fifth layer of the array, some 17 MB at 1080p, each
// body's pass gathering its ray in three pieces for two, and a read more in the composite.
//
// A third, by the same word, taken 29.12.2026: what lies behind the layer before the centre is reddened by its dust only while that
// layer holds a galaxy's or a cluster's dust and nothing else (`dusty`). It leaves out the reddening where the Earth, a neighbour's gas
// or a blast's shares the layer: there all behind is dimmed as the green is, up to a third too blue behind a depth of 1. Nature's would
// be a share for each of the three colours: a second texture of the layers, some 66 MB at 1080p, and a read more for each layer.

import type { EarthPainter } from './earth_painter'
import { ARRAY_UNITS, TEXTURE_UNITS } from './texture_units'

/** What a pass did with a frame: laid its body; left some of it out while the driver or a picture is on its way, which the page
 *  tells; waits for what the page tells of itself. The composite's part that lays the layers is compiled meanwhile */
export const LAID = 1
export const LEFT = 2
export const WAITS = 4

/** The picture's camera for the passes of a frame, made once and laid anew each frame */
export interface BodyCamera {
  /** The picture, device pixels, and how many of them a CSS pixel is */
  width: number
  height: number
  ratio: number
  /** The zoom the layers are drawn at and the point it holds, CSS pixels */
  zoom: number
  zoomX: number
  zoomY: number
  /** The camera's axis and focal length on the picture, device pixels */
  axisX: number
  axisY: number
  focal: number
  /** The centre from the camera, right, down and ahead, CSS pixels at the depth the camera rests at were it seen `scale` 1 */
  x: number
  y: number
  z: number
  /** Where the centre is seen, CSS pixels before the zoom */
  centreX: number
  centreY: number
  /** Whether something stands at the centre by which what reaches past it is parted; else all of that lies beyond */
  parted: boolean
  /** The Schwarzschild radius of the hole there over its distance, as its lens stands now; 0 with none */
  bends: number
  /** The light a unit of the field's trails stands for, for the last body laid under them; 0 for the others */
  trail: number
  /** Whether the frame is drawn whole: it waits for the driver, and leaves nothing out */
  whole: boolean
  /** Whether the second view of the scene is being drawn (docs/render.md, "A second view") */
  second: boolean
}

export const createBodyCamera = (): BodyCamera => ({
  width: 1, height: 1, ratio: 1, zoom: 1, zoomX: 0, zoomY: 0, axisX: 0, axisY: 0, focal: 1, x: 0, y: 0, z: 1, centreX: 0, centreY: 0, parted: false, bends: 0,
  trail: 0, whole: false, second: false
})

/**
 * What a pass keeps at the picture's size, a set for each view that draws by it, so two views by turns make nothing anew. `make`
 * makes a set, its textures none yet, and `bind` puts on its units one taken again
 */
export function createViewSets<Kept> (make: () => Kept, bind: (kept: Kept) => void) {
  const sets = [make()]
  let taken = sets[0]
  return {
    sets,
    take (second: boolean) {
      const next = second ? sets[1] ??= make() : sets[0]
      if (next !== taken) bind(taken = next)
      return next
    }
  }
}

/** A body drawn by a pass of its own, as the renderer asks it. `Frame` is what it reads of a frame's numbers. */
export interface BodyPass<Frame> {
  /** Hands the programs of each of its parts to the driver, by the part's name; a second call does nothing */
  readonly starts: Readonly<Record<string, () => void>>
  /** Programs the driver still compiles */
  waiting: () => number
  /** 0 where it can be drawn now, its programs handed to the driver if they were not; else LEFT; NEVER where it does not build */
  stands: (frame: Frame, camera: BodyCamera) => number
  /** How far from the camera it stands, in the measure of BodyCamera's x, y and z, so that a frame lays the farthest first: a ball's
   *  or a blast's nearest place, and of a galaxy or a cluster the middle of what lies before the centre */
  nearest: (frame: Frame, camera: BodyCamera) => number
  /** Of a body that reaches past the centre: whether this frame lays it whole, under the field's trails; asked after `nearest` */
  underTrails?: () => boolean
  /** Lays it over what the layers hold; what it did (LAID, LEFT, WAITS). Leaves the screen bound and the page's blending */
  draw: (frame: Frame, camera: BodyCamera, layers: BodyLayers) => number
  /** Runs on what it carries from step to step, with every step of the scene that asks for the body, drawn or not; `whole`: owing nothing */
  step?: (frame: Frame, whole: boolean) => void
  /** Copies what it carries into `into` and puts a copy back, as the renderer's save, load and drop (null: nothing is carried) */
  save?: (into: unknown) => unknown
  load?: (copy: unknown) => void
  drop?: (copy: unknown) => void
  /** A frame does not show it */
  rest?: () => void
  /** Takes who paints its pictures, in the stead of one whose context is lost */
  setPainter?: (painter: EarthPainter) => void
  dispose: () => void
}
/** What `stands` tells of a pass whose programs do not build */
export const NEVER = -1

export interface BodyLayers {
  /** Whether the two layers hold a body this frame, whether the layer under the trails does */
  shown: boolean
  behind: boolean
  /** Whether each part of what lies beyond the centre holds anything, and the share of the sky's bend the bent one is read by */
  straight: boolean
  bent: boolean
  share: number
  /** Whether the far half of what reaches past the centre is there, read straight */
  wide: boolean
  /** Whether all that lies before the centre is a galaxy's or a cluster's, so its alpha is dust's alone, which reddens */
  dusty: boolean
  /** Begins a frame of this size with nothing laid; `parts`: whether it may lay such a far half */
  begin: (width: number, height: number, parts: boolean) => void
  /**
   * Binds what lies beyond the centre and what lies before it as the two targets of a draw, blending so that it goes over what
   * they hold. `share`: of the sky's bend that the far part is read by; 0 where the pass has bent its rays itself
   */
  open: (share: number) => void
  /** Binds the far half of what reaches past the centre, the same way */
  openWide: () => void
  /** Binds the layer before the centre alone, the same way; `dust`: what it lets by is dimmed by dust and nothing else */
  openNear: (dust?: boolean) => void
  /** Binds the layer under the trails, blending over what it holds */
  openBehind: () => void
  /** Binds the layer of a star system's own bodies, blending over what it holds, for a body that goes among them (system_pass.ts); whether it is to be laid there */
  openSystem: () => boolean
  /** Binds the same layer to be multiplied, its cover left, for the Earth's air before them (earth_pass.ts); whether it is to be */
  openTint: () => boolean
  /** The screen again, and the page's blending */
  close: () => void
  /** Points the composite program in use at the layer under the trails, or at the trails while it holds nothing */
  point: (program: WebGLProgram) => void
  /** Puts these layers on their units, in the stead of another view's (docs/render.md, "A view") */
  take: () => void
  dispose: () => void
}

// The layers of the texture: beyond the centre read straight and read bent, before it, and the far half of what reaches past it,
// which has a layer from the first frame that parts such a body on
const STRAIGHT = 0
const BENT = 1
const NEAR = 2
const WIDE = 3
const CLEAR = new Float32Array([0, 0, 0, 1])

/** What each composite program was last pointed at (`point`), one for all the views' layers */
export type Pointed = Map<WebGLProgram, { at: WebGLUniformLocation | null, unit: number }>

/** `openSystem`, `openTint`: BodyLayers', the system's own hand on its layer */
export function createBodyLayers (gl: WebGL2RenderingContext, pointed: Pointed, openSystem: () => boolean, openTint: () => boolean): BodyLayers {
  let texture: WebGLTexture | null = null
  let made = false
  // By the far part a pass draws into: that part and the near layer; the near layer alone, and the far half alone
  const targets = [gl.createFramebuffer(), gl.createFramebuffer(), gl.createFramebuffer(), gl.createFramebuffer()]
  let depth = 3
  let width = 0
  let height = 0
  // Whether the near layer holds anything this frame, or has been cleared for it
  let nearLaid = false
  let nearFresh = true
  let behindTexture: WebGLTexture | null = null
  let behindBuffer: WebGLFramebuffer | null = null
  let behindWidth = 0
  let behindHeight = 0

  function size () {
    if (made) return
    made = true
    gl.deleteTexture(texture)
    texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.bodyLayers)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA16F, width, height, depth)
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.LINEAR)
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.CLAMP_TO_EDGE)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    for (const far of [STRAIGHT, BENT]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[far])
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, texture, 0, far)
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, texture, 0, NEAR)
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    }
    for (let alone = NEAR; alone < depth; alone++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[alone])
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, texture, 0, alone)
    }
  }

  // The bound target's blending: over what it holds, or, where that is nothing yet, none, which writes the same numbers for less
  function over (fresh: boolean) {
    gl.viewport(0, 0, width, height)
    if (fresh) gl.disable(gl.BLEND)
    else {
      gl.enable(gl.BLEND)
      gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.SRC_ALPHA)
    }
  }

  const layers: BodyLayers = {
    shown: false,
    behind: false,
    straight: false,
    bent: false,
    share: 0,
    wide: false,
    dusty: false,
    begin (across, high, parts) {
      layers.shown = layers.behind = layers.straight = layers.bent = layers.wide = layers.dusty = nearLaid = false
      nearFresh = true
      layers.share = 0
      const wanted = parts ? WIDE + 1 : depth
      if (across === width && high === height && wanted === depth) return
      width = across
      height = high
      depth = wanted
      made = false
    },
    open (share) {
      size()
      const far = share > 0 ? BENT : STRAIGHT
      const laid = far === BENT ? layers.bent : layers.straight
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[far])
      if (!laid) gl.clearBufferfv(gl.COLOR, 0, CLEAR)
      if (!nearLaid) gl.clearBufferfv(gl.COLOR, 1, CLEAR)
      over(!laid && nearFresh)
      nearFresh = layers.dusty = false
      if (far === BENT) {
        layers.bent = true
        layers.share = share
      } else layers.straight = true
      layers.shown = nearLaid = true
    },
    openWide () {
      size()
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[WIDE])
      over(!layers.wide)
      layers.shown = layers.wide = true
      // The near layer is read in every frame that lays any
      if (nearLaid) return
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[NEAR])
      gl.clearBufferfv(gl.COLOR, 0, CLEAR)
      nearLaid = true
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[WIDE])
    },
    openNear (dust = false) {
      size()
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[NEAR])
      if (!nearLaid) gl.clearBufferfv(gl.COLOR, 0, CLEAR)
      over(nearFresh)
      layers.dusty = dust && (nearFresh || layers.dusty)
      nearFresh = false
      layers.shown = nearLaid = true
    },
    openBehind () {
      if (!behindTexture) {
        behindTexture = gl.createTexture()
        behindBuffer = gl.createFramebuffer()
      }
      if (width !== behindWidth || height !== behindHeight) {
        behindWidth = width
        behindHeight = height
        gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.galaxy)
        gl.bindTexture(gl.TEXTURE_2D, behindTexture)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null)
        gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
        gl.bindFramebuffer(gl.FRAMEBUFFER, behindBuffer)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, behindTexture, 0)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, behindBuffer)
      over(!layers.behind)
      layers.behind = true
    },
    openSystem: () => {
      gl.enable(gl.BLEND)
      return openSystem()
    },
    openTint: () => {
      gl.enable(gl.BLEND)
      return openTint()
    },
    close () {
      gl.enable(gl.BLEND)
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    },
    point (program) {
      let held = pointed.get(program)
      if (!held) {
        held = { at: gl.getUniformLocation(program, 'u_image'), unit: TEXTURE_UNITS.scene }
        pointed.set(program, held)
      }
      const unit = layers.behind ? TEXTURE_UNITS.galaxy : TEXTURE_UNITS.scene
      if (held.unit === unit) return
      held.unit = unit
      gl.uniform1i(held.at, unit)
    },
    take () {
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.bodyLayers)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.galaxy)
      gl.bindTexture(gl.TEXTURE_2D, behindTexture)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    },
    dispose () {
      for (const target of targets) gl.deleteFramebuffer(target)
      gl.deleteTexture(texture)
      gl.deleteFramebuffer(behindBuffer)
      gl.deleteTexture(behindTexture)
    }
  }
  return layers
}
