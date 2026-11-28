// The viewer's tilt of a phone, from the browser's device orientation, for the film mode's parallax: where
// the eye has moved to beside the screen, x to the right and y up, -1..1 at TILT_FULL degrees. The tilt is
// measured from where the phone has rested lately (a rest that follows it over REST_SECONDS), so a phone held
// at any angle, upright or flat, in either orientation, starts level and a held tilt settles back. It is the
// turn between that rest and now, taken as one rotation (quaternions), so no angle of the phone's own (its
// Euler angles, which jump as an upright phone passes the vertical) reaches it. Desktop browsers send no
// orientation, and nothing is read until the first event.
import type { ViewerTilt } from './scene'

// Degrees of turn that reach the fullest tilt, the seconds the rest takes to follow the phone, and the
// seconds the tilt itself is smoothed over against the sensor's tremor
const TILT_FULL = 20
const REST_SECONDS = 4
const SMOOTH_SECONDS = 0.08
// A gap between events longer than this starts the rest anew: the phone was set down or the tab hidden
const GAP_SECONDS = 1

type Quaternion = [number, number, number, number] // w, x, y, z

const RADIAN = Math.PI / 180

// The phone's turn from the earth's frame, as the W3C orders its angles: about z by alpha, x by beta, y by gamma
function fromAngles (alpha: number, beta: number, gamma: number): Quaternion {
  const [a, b, g] = [alpha * RADIAN / 2, beta * RADIAN / 2, gamma * RADIAN / 2]
  const [ca, sa, cb, sb, cg, sg] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(g), Math.sin(g)]
  return [
    ca * cb * cg - sa * sb * sg,
    ca * sb * cg - sa * cb * sg,
    ca * cb * sg + sa * sb * cg,
    ca * sb * sg + sa * cb * cg
  ]
}

function times (p: Quaternion, q: Quaternion): Quaternion {
  return [
    p[0] * q[0] - p[1] * q[1] - p[2] * q[2] - p[3] * q[3],
    p[0] * q[1] + p[1] * q[0] + p[2] * q[3] - p[3] * q[2],
    p[0] * q[2] - p[1] * q[3] + p[2] * q[0] + p[3] * q[1],
    p[0] * q[3] + p[1] * q[2] - p[2] * q[1] + p[3] * q[0]
  ]
}

// `share` of the way from p to q, the short way round
function toward (p: Quaternion, q: Quaternion, share: number): Quaternion {
  const sign = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3] < 0 ? -1 : 1
  const mixed = p.map((value, index) => value + (q[index] * sign - value) * share) as Quaternion
  const length = Math.hypot(...mixed)
  return mixed.map(value => value / length) as Quaternion
}

const screenAngle = () => (screen.orientation?.angle ?? (typeof window.orientation === 'number' ? window.orientation : 0)) * RADIAN

/**
 * Starts reading the phone's tilt and hands it to `onTilt` as it changes; the returned function stops it.
 * Nothing is handed while the browser sends no orientation.
 */
export function watchDeviceTilt (onTilt: (tilt: ViewerTilt) => void): () => void {
  let rest: Quaternion | null = null
  let last = 0
  let angle = screenAngle()
  const tilt: ViewerTilt = { x: 0, y: 0 }

  const read = (event: DeviceOrientationEvent) => {
    if (event.alpha === null || event.beta === null || event.gamma === null) return
    const now = event.timeStamp / 1000
    const seconds = now - last
    last = now
    const phone = fromAngles(event.alpha, event.beta, event.gamma)
    const turned = screenAngle()
    if (!rest || seconds > GAP_SECONDS || seconds < 0 || turned !== angle) {
      rest = phone
      angle = turned
      tilt.x = 0
      tilt.y = 0
      onTilt(tilt)
      return
    }
    rest = toward(rest, phone, 1 - Math.exp(-seconds / REST_SECONDS))
    // The turn from the rest to now, in the phone's own frame (x to its right, y to its top, z out of the
    // screen), as the angle about each axis
    const between = times([rest[0], -rest[1], -rest[2], -rest[3]], phone)
    const sign = between[0] < 0 ? -1 : 1
    const sine = Math.hypot(between[1], between[2], between[3])
    const whole = 2 * Math.atan2(sine, Math.abs(between[0]))
    const scale = sine > 1e-9 ? sign * whole / sine : 2 * sign
    const turnX = between[1] * scale
    const turnY = between[2] * scale
    // The phone's axes as the screen shows them: turned by the screen's angle when it is held sideways
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const acrossScreen = turnX * cos - turnY * sin
    const upScreen = turnX * sin + turnY * cos
    // The right edge pushed away (a turn about the screen's up) leaves the eye on the screen's left; the top
    // pushed away (about its right, the other way) leaves it below
    const full = TILT_FULL * RADIAN
    const eyeX = Math.max(-1, Math.min(1, -upScreen / full))
    const eyeY = Math.max(-1, Math.min(1, acrossScreen / full))
    const smooth = 1 - Math.exp(-seconds / SMOOTH_SECONDS)
    tilt.x += (eyeX - tilt.x) * smooth
    tilt.y += (eyeY - tilt.y) * smooth
    onTilt(tilt)
  }

  window.addEventListener('deviceorientation', read)
  return () => window.removeEventListener('deviceorientation', read)
}

/**
 * Asks for the phone's orientation where the browser wants a person's yes for it first (Safari on iOS), from
 * a click or a tap, which is the only time it may ask; elsewhere it does nothing.
 */
export function askDeviceTilt () {
  const ask = (window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined)?.requestPermission
  if (typeof ask === 'function') ask().catch(() => {})
}
