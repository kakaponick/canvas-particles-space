// A film's globe laid onto the 2D canvas of the shapes (film_graphics.ts). globe_draw.ts draws it, on a small WebGL canvas of its
// own; the map is an equirectangular picture, longitude -180..180 from its left edge to its right and latitude 90..-90 from its
// top to its bottom, as maps of the Earth are published. A second map, of its lights, shines on the side the sun has left, as
// cities do. It is seen from far off or from an orbit over it (globe_view.ts). The viewer's tilt of the phone (device_tilt.ts)
// swings the camera round the ball by the globe's Parallax, so it turns as a near thing does against the far sky.
// The canvas and its programs are made with the first globe and kept for the page's life.
import { airOver, dressGlobe, finishGlobe, startGlobe, type GlobeGl, type GlobeMaps, type GlobePrint } from './globe_draw'
import { type GlobeAim, globeView } from './globe_view'

// How the globe stands on this frame: in device pixels on the 2D canvas, and in degrees
export interface GlobePose extends GlobeAim, GlobePrint {
  // The middle of the ball and its radius, device pixels of the frame; from an orbit the place the lens points at, and no radius
  x: number
  y: number
  radius: number
}

let made: GlobeGl | null = null

function makeGl () {
  const canvas = document.createElement('canvas')
  const { gl, builds } = startGlobe(canvas, false)
  return finishGlobe(canvas, gl, builds)
}

/**
 * Draws the globe onto `ctx` at its pose, from its maps. A shadow set on `ctx` is not cast: a globe's glow is its air's.
 */
export function drawGlobe (ctx: CanvasRenderingContext2D, maps: GlobeMaps, pose: GlobePose) {
  const { orbit } = pose
  if (!orbit && pose.radius < 0.5) return
  // Device pixels to a unit of the frame's own measure (rayAt): the ball's radius, or from an orbit a tangent of the lens's half
  const unit = orbit ? ctx.canvas.height / 2 / Math.tan(orbit.angle * Math.PI / 360) : pose.radius
  // The ball with its air and a pixel round it for its smoothed edge, and of that what the frame holds: a planet that fills the
  // foot of a 4K frame is wider than a canvas may be, and one cut to that limit would be drawn stretched and cut flat
  const half = orbit ? Infinity : pose.radius * (1 + airOver(pose.air)) + 2
  const left = Math.max(Math.floor(pose.x - half), 0)
  const top = Math.max(Math.floor(pose.y - half), 0)
  const wide = Math.min(Math.ceil(pose.x + half), ctx.canvas.width) - left
  const tall = Math.min(Math.ceil(pose.y + half), ctx.canvas.height) - top
  if (wide <= 0 || tall <= 0) return
  if (!made || made.gl.isContextLost()) made = makeGl()
  const { gl, canvas } = made
  // The canvas is as large as the frame and the globe's box stands in its lower left corner: sized to the box, it was made anew at
  // every frame of a globe that grows or shrinks, a fifth of such a film's time on a pod
  if (canvas.width !== ctx.canvas.width) canvas.width = ctx.canvas.width
  if (canvas.height !== ctx.canvas.height) canvas.height = ctx.canvas.height
  dressGlobe(made, maps, pose, globeView(pose), orbit?.falloff ?? 0, { wide, tall, unit, x: pose.x - left, y: pose.y - top })
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  ctx.save()
  ctx.shadowBlur = 0
  ctx.shadowColor = 'transparent'
  ctx.drawImage(canvas, 0, canvas.height - tall, wide, tall, left, top, wide, tall)
  ctx.restore()
}
