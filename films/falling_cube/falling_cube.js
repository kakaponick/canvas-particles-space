// Куб, который не упал. Один предмет, одно падение: куб и чёрная дыра.
//
// - Image kept: a cube drawn out toward a black hole, a thin second picture of it past the shadow, its near end
//   browning out at the shadow's edge.
// - Question: what happens to a solid thing falling into a black hole? Turn: it is neither crushed nor seen to go in:
//   each point falls along its own line to the centre, so the cube lengthens and narrows, and by the camera's clock
//   never crosses.
// - Climax: the thread on the rim dimming and reddening to nothing, no word on screen, its picture round the hole doing
//   the same across. Ending: the rim empty, the camera drawing back, one line: for us, outside, it is falling still.
//
// Shots, one take, the camera with the cube throughout:
// - cube: alone on black, then stars under it; already falling, too slowly to see.
// - lines: from its near corners to the hole's middle; the frame travels along them, widening, the hole coming in from
//   the right while the line about them shows.
// - thread: the plunge: a pointer to the second picture while it is bright; the camera flies in, the lines drawn again
//   from where the corners are, the cube running out into a wedge between them as the words say so.
// - rim: no words: the near end at the shadow's edge, the rest fed into it.
// - after: drawing back from the empty rim, two lines below it.
//
// Nature's (knobs.md, "Nature and its stand-ins"; film_body.ts): the fall (each point on its own radial geodesic of a
// hole with Spin 0), the camera's clock (pace is one number for the whole fall, so the slow start, the plunge and the
// dimming at the rim are the law's own), the body's lens 1 and redshift 1, the sky's lens with Light Absorption 0. Not
// nature's: the photon ring's faint glow (Base Light below); the four lines, the points' paths in space drawn straight,
// a diagram's, where the cube's picture is bent; the body's key light, the scene's own (film_body.ts).
//   node .claude/skills/space-scene/scripts/space.mjs preview films/falling_cube/falling_cube.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/falling_cube/falling_cube.js films/falling_cube/out/falling_cube.mp4
/* global film, set, to, wait, shot, caption, draw, drive, meanwhile, now */

const LINES = {
  question: 'Что будет с кубом, если уронить его в чёрную дыру?',
  lines: 'Он уже падает.\nКаждая его точка — по своей прямой, к центру дыры.',
  second: 'По другую сторону тени — второе изображение куба:\nэтот свет обогнул дыру.',
  stretch: 'Ближние точки уходят вперёд, а прямые сходятся:\n*{куб вытягивается и сужается}.',
  edge: 'В дыру он так и не вошёл:\nу края тени его свет *{потускнел, покраснел и погас}.',
  still: 'Для нас, снаружи, он падает *{до сих пор}.'
}

// The cube paper white, which the law dims and reddens by itself; a stressed term and the pointer in the ember its last
// light turns to
const CUBE = '#f4f1ea'
const INK = '#eef2f6'
const EMBER = '#ffb35c'
const GUIDE = '#9fb0c0'

const part = value => +value.toFixed(4)
const smooth = u => { const x = Math.min(Math.max(u, 0), 1); return x * x * (3 - 2 * x) }
const mix = (a, b, share) => a + (b - a) * share
const until = second => wait(Math.max(0, second - now()))

// ---- the hole and the camera's distance ----
// Black Hole Size 8, the default, which films/fourth_dimension_pop/clips/10_more.js drops its solids at. The camera is
// half the frame's long side over the shadow's radius from the hole (knobs/three-d.md): 11.1 radii; the frame at zoom 1
// is twice that wide there. Pan X and the frame's measures below are in shadow radii on the frame (scene.ts, at Black
// Hole Size): a point at lateral offset L and depth D from the camera is AWAY * L / D from the frame's middle
const SIZE = 8
const AWAY = (1920 / 2) / (SIZE / 100 * 1080)
const WIDE = 2 * AWAY
// r_s in a hole radius (film_body.ts, R_S_PER_RADIUS)
const R_S = Math.sqrt(27) / 2

// ---- the cube ----
// Starts 6 radii (15.6 r_s) out, on the side the rolled camera shows on the left, in its circle's plane, corners 0.6
// radii from its middle (an edge of 0.69), turned 30 degrees about the line to the hole: two long faces show, both ends
// stay square to the fall, and it lengthens as a square column. Drawn: at 6 radii the fall's 129 r_s / c fills 46 s at
// a pace that leaves the rim eight seconds; at reach 0.6 the cube is a third of the frame's height at the opening lens
const START = 6
const REACH = 0.6
const TURN = 30
// Half its edge, and how far its corners stand off the line to the hole
const HALF = REACH / Math.sqrt(3)
const ACROSS = HALF * Math.SQRT2
// Where its farthest corner and the middle of its nearest face start, in r_s
const FAR = Math.hypot(START + HALF, ACROSS) * R_S
const NEAR = (START - HALF) * R_S

// ---- the fall as the camera sees it ----
// The camera's time (r_s / c) at which a point falling from rest at r0 (r_s) is seen at r: seenTimes of film_body.ts in
// closed form. With r = r0 cos^2 e and Q = sqrt(r0 - 1) the scene integrates dt / de = 2 Q r0^2 cos^4 e / (r0 cos^2 e -
// 1), whose integral from 0 is ln((Q + tan e) / (Q - tan e)) + Q ((2 + r0) e + sqrt(r (r0 - r))); the light's way out,
// less r0's, is added as the scene adds it. Within 3e-7 of seenTimes at both ends' radii, down to 1e-4 r_s off the
// horizon
const seenTime = (r0, r) => {
  if (r >= r0) return 0
  const q = Math.sqrt(r0 - 1)
  const tan = Math.sqrt((r0 - r) / r)
  const e = Math.atan(tan)
  return Math.log((q + tan) / (q - tan)) + q * ((2 + r0) * e + Math.sqrt(r * (r0 - r))) - r - Math.log(r - 1) + r0 + Math.log(r0 - 1)
}
// The radius (r_s) seen at a time, by bisection in ln(r - 1)
const seenRadius = (r0, time) => {
  if (time <= 0) return r0
  let low = Math.log(1e-6)
  let high = Math.log(r0 - 1)
  for (let round = 0; round < 40; round++) {
    const middle = (low + high) / 2
    if (seenTime(r0, 1 + Math.exp(middle)) > time) low = middle
    else high = middle
  }
  return 1 + Math.exp((low + high) / 2)
}
// The pace: the farthest corner is seen at DARK r_s (a tenth of its light left, its picture on the shadow's edge) FALL
// seconds after the cube appears
const DARK = 2
const FALL = 46
const PACE = part(seenTime(FAR, DARK) / FALL)
// The film's second at which the farthest corner, and the nearest face, are seen at a radius (r_s)
const whenFar = r => seenTime(FAR, r) / PACE
const whenNear = r => seenTime(NEAR, r) / PACE
// The near end on the shadow's edge (39.0 s), and the last of the cube's light gone (47.0 s)
const RIM = whenNear(DARK)
const GONE = whenFar(1.5)

// ---- the camera ----
// Keeps to the fall's plane (Pitch 0): cube, thread and both pictures lie on the level line through the hole. Circles
// from a little on the cube's side to 35 degrees past it: from beyond, the far picture is wider and the thread ends on
// the edge itself. Rolled half a turn, so the scene's key light for a body (film_body.ts, LIGHT, from below the frame
// at Pitch 0) falls from above; the cube starts on the hole's +x side, shown on the left, and the way past the hole is
// a rising Yaw
const YAW = [-8, 35]
const ARC = 44
const yawAt = s => mix(YAW[0], YAW[1], smooth(s / ARC))
const ROLL = 180
// How far to the cube's side of the hole a point of its line, `radius` radii out, is seen from `away` radii:
// perspective plus the lens's push (PUSH: 0.4 to 0.5 shadow radii by the weak lens's sum for 1.5 to 6 radii out), never
// inside the shadow's edge. The shadow's frame radius goes as AWAY / away (3% less at the nearest, where the camera's
// own well narrows it)
const PUSH = 0.45
const seenAside = (radius, yaw, away) => {
  const angle = yaw * Math.PI / 180
  const shadow = AWAY / away
  return Math.max(AWAY * radius * Math.cos(angle) / (away + radius * Math.sin(angle)) + PUSH * shadow, shadow)
}
// The frame a second asks for: ROOM past both ends of the cube while it is alone; then over REVEAL on to BEYOND shadow
// radii past the hole and ROOM_LATE past the far end (both as the shadow is seen, so the hole stays mid-frame once the
// camera is nearest), closing on the hole as the far end comes down. Zoom: the frame's width over that stretch; pan:
// its middle. REVEAL drawn: the hole's middle is in frame by 13.4 s, under the line naming it
const ROOM = 2.4
const ROOM_LATE = 1.3
const BEYOND = 2.3
const REVEAL = [9, 20]
const radiiAt = s => [seenRadius(FAR, s * PACE) / R_S, seenRadius(NEAR, s * PACE) / R_S]
const askedAt = (s, away, [far, near]) => {
  const yaw = yawAt(s)
  const share = smooth((s - REVEAL[0]) / (REVEAL[1] - REVEAL[0]))
  const left = seenAside(far, yaw, away) + mix(ROOM, ROOM_LATE * AWAY / away, share)
  const right = mix(seenAside(near, yaw, away) - ROOM, -BEYOND * AWAY / away, share)
  return { zoom: WIDE / (left - right), look: (left + right) / 2 }
}
// To the widest frame the lens widens to bring the hole in (the cube the subject, the frame travelling); then one lens,
// and the camera flies in (Move In) as the frame closes: a real approach, lens and sky nearing with it. No nearer than
// CLOSEST, where the shadow is FILL of the frame's height
const [LENS_AT, LENS] = (() => {
  let best = [REVEAL[0], Infinity]
  for (let s = REVEAL[0]; s <= RIM; s += 0.05) {
    const zoom = askedAt(s, AWAY, radiiAt(s)).zoom
    if (zoom < best[1]) best = [s, zoom]
  }
  return [part(best[0]), part(best[1])]
})()
const FILL = 0.75
const shareOfHeight = away => 16 * LENS / (9 * away)
const CLOSEST = 16 * LENS / (9 * FILL)
let posed = -1
const pose = { zoom: 1, look: 0, away: AWAY }
const poseAt = s => {
  if (s === posed) return pose
  posed = s
  const radii = radiiAt(s)
  let away = AWAY
  if (s < LENS_AT) {
    pose.zoom = Math.max(askedAt(s, AWAY, radii).zoom, 1)
  } else {
    pose.zoom = LENS
    if (askedAt(s, AWAY, radii).zoom > LENS) {
      if (askedAt(s, CLOSEST, radii).zoom >= LENS) away = CLOSEST
      else {
        let low = CLOSEST
        let high = AWAY
        for (let round = 0; round < 40; round++) {
          const middle = (low + high) / 2
          if (askedAt(s, middle, radii).zoom > LENS) high = middle
          else low = middle
        }
        away = (low + high) / 2
      }
    }
  }
  pose.away = away
  pose.look = askedAt(s, away, radii).look
  return pose
}
// Holds on the empty rim till HELD, then over PULL seconds draws back to BACK times the distance: the shadow halved,
// the hole coming to mid-frame
const HELD = GONE + 1.2
const PULL = 9
const BACK = 2
const heldAway = poseAt(HELD).away
const heldLook = poseAt(HELD).look
const backAway = s => heldAway * mix(1, BACK, smooth(s / PULL))
// The line under the empty rim waits for the shadow's foot to clear it: two caption lines at 0.875 of the height start
// near 0.835, so the shadow keeps under CLEAR of the height (foot at 0.79)
const CLEAR = 0.58
const CLEARED = (() => {
  for (let s = 0; s <= PULL; s += 0.05) if (shareOfHeight(backAway(s)) <= CLEAR) return HELD + s
  return HELD + PULL
})()

film({
  size: '1080p',
  fps: 60,
  seed: 1,
  warmup: 0,
  settings: {
    fieldAtHole: 1,
    blackHoleX: 0.5,
    blackHoleY: 0.5,
    cameraPitch: 0,
    cameraRoll: ROLL,
    cameraFloat: 0.3,
    // No field: only the cube moves. Particles on Sheet keeps the sheet laid with nothing on it: the camera a body is
    // seen by (FILM_GUIDE, "body")
    fieldEnabled: false,
    gridSheet: 0,
    gridRide: 1,
    // A hole that does not spin, as the body's fall is Schwarzschild's; the sky's lens at nature's value
    blackHoleSize: SIZE,
    blackHoleSpin: 0,
    lensingEnabled: true,
    lensingAbsorption: 0,
    // With nothing falling in, a photon ring has no light in nature. At Base Light 0 on this sky the shadow does not
    // show at 1080p and the climax loses its edge, so the ring keeps a quarter of the default's glow (0.8): a stand-in
    // that marks the edge, never the frame's brightest. A hole that stands has no bright side
    ringBase: 0.2,
    ringDoppler: 0,
    // Denser and brighter than 10_more.js's 0.22 and 1.6, so the shadow is also the disc the stars leave
    starsBrightness: 2.4,
    starDensity: 0.55,
    // Grain against bands on black (FILM_GUIDE's recipe); the corners a little down
    filmGrain: 0.04,
    vignette: 0.3
  }
})
set({ fade: 1 })

// Drawn at second 0, from which its fall counts
draw({ kind: 'body', shape: 'cube', middle: [START, 0, 0], reach: REACH, spin: [0, TURN, 0], color: CUBE, pace: PACE, pieces: 10, lens: 1, redshift: 1, fade: 1.2 }, GONE + 6)

meanwhile(() => {
  drive({
    cameraYaw: s => part(yawAt(s)),
    cameraZoom: s => part(poseAt(s).zoom),
    cameraX: s => part(-poseAt(s).look),
    cameraMoveIn: s => part(AWAY - poseAt(s).away)
  }, HELD)
  drive({
    cameraMoveIn: s => part(AWAY - backAway(s)),
    cameraX: s => part(-heldLook * (1 - smooth(s / PULL)))
  }, PULL)
})

const say = (line, seconds) => caption(LINES[line], seconds, { at: [0.5, 0.875], font: 'noto', size: 0.036, width: 0.8, color: INK, accent: EMBER, plate: 'auto', fade: 0.5 })

// Four lines: from each corner of the cube's near face to the hole's middle, each the path its corner falls
// along. A line starts GAP radii out from where its corner is in space, about where the lens shows the
// corner, and shortens as the corner comes down; its seconds are the film's
const GAP = 0.3
const guides = seconds => {
  const from = now()
  const turn = TURN * Math.PI / 180
  const steps = Math.ceil(seconds * 8)
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    // The corner's start: the cube's across and up are space's y and z, up to signs, all of which the four corners take
    // (film_body.ts)
    const corner = [START - HALF, (a * Math.cos(turn) + b * Math.sin(turn)) * HALF, (-a * Math.sin(turn) + b * Math.cos(turn)) * HALF]
    const out = Math.hypot(...corner)
    const values = { x: [], y: [], z: [] }
    for (let step = 0; step <= steps; step++) {
      const second = part(from + seconds * step / steps)
      const share = (seenRadius(out * R_S, second * PACE) / R_S + GAP) / out
      values.x.push([second, part(corner[0] * share), 'linear'])
      values.y.push([second, part(corner[1] * share), 'linear'])
      values.z.push([second, part(corner[2] * share), 'linear'])
    }
    draw({ kind: 'line', points: [{ space: ['x', 'y', 'z'] }, { space: [0, 0, 0] }], color: GUIDE, width: 0.0016, opacity: 0.7, draw: 2.4, fade: 0.8, values }, seconds)
  }
}

// When the hole's middle comes into the frame, which the line naming it waits for
const HOLE_IN = (() => {
  for (let s = REVEAL[0]; s <= LENS_AT; s += 0.05) {
    const { zoom, look } = poseAt(s)
    if (look - WIDE / (2 * zoom) < 0) return part(s)
  }
  return LENS_AT
})()
// The second picture is bright while the lines first stand (drawn: 23 to 27 s) and dims after: pointed at then. The
// lines return at AGAIN for the stretch the words name
const SECOND = 23.4
const AGAIN = 29.6

shot('cube', () => {
  wait(1)
  // The stars and the lens come up under the cube, which lies over the fade
  meanwhile(() => { to({ fade: 0 }, 2.6) })
  wait(0.6)
  say('question', 5.4)
  until(9)
})

shot('lines', () => {
  wait(0.5)
  guides(SECOND - now())
  until(HOLE_IN + 0.3)
  say('lines', 6.4)
  until(SECOND - 0.6)
})

shot('thread', () => {
  // The second picture lies on the level line through the hole, on the side away from the cube, 1.05 to
  // 1.2 shadow radii out: the pointer ends short of it, from below
  until(SECOND)
  draw({ kind: 'line', points: [{ hole: [1.95, -0.85] }, { hole: [1.24, -0.1] }], arrow: 'end', color: EMBER, width: 0.0024, draw: 0.6, fade: 0.5 }, 5)
  say('second', 5)
  until(AGAIN)
  guides(RIM - now())
  wait(0.6)
  say('stretch', 7.2)
  until(RIM)
})

// The climax: no words
shot('rim', () => {
  until(HELD)
})

shot('after', () => {
  until(CLEARED)
  say('edge', 5.6)
  wait(6.2)
  say('still', 4.8)
  wait(3.6)
  to({ fade: 1 }, 2.4)
  wait(0.3)
})
