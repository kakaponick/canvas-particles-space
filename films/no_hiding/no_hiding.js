// За дырой не спрячешься: an eclipse that fails. One star on a circle round a black hole, seen from 3° above the
// circle's plane by a camera that never moves, drawn where the hole's rays show it (Ray Image 1).
//   The image: a star going behind a black hole and, instead of vanishing, rising over the shadow as an arc while a
//     second arc comes round underneath.
//   The question: when does a star whose orbit takes it behind a black hole disappear? The turn: it does not, its light
//     bends round both sides; the two pictures are longest just when the star is most hidden.
//   The ending: at the scene's own pace the trace stays lit, and one more turn draws the whole orbit as the hole shows
//     it: its far half lifted over the shadow and laid under it, a ring round it.
// Shots, each with one subject, the star:
//   orbit       4.6 s, own pace, trace 1.5 s: round the right end, in front of the hole, to the left end (seen on edge)
//   question    7.8 s, 6 times slower, the trace drawn in to the star's own tail: it creeps toward the hole
//   no eclipse  8.6 s, 25 times slower: a second star lights on the shadow's right edge; the first, where the black
//               disc should take it, lifts along the left side
//   two arcs    7.6 s, 80 times slower: exactly behind 2.2 s in (the film's second 24), the arcs lined up at 26.5, each
//               about 20° of the ring and its tail
//   apart       8.7 s, 25 times slower, then own pace: the arcs shrink back into two stars
//   trace       12.9 s, own pace, Trail 20 s: a whole turn, the passage in 0.4 s (second 44.3), the orbit held 3 s;
//               its trace, not the star, closes the ring
// In the slow shots the trace is at its shortest, 0.05 s of scene time, 2.4° of the orbit: what moves is the star
// itself. An instant picture never closes into a ring here (from 3° above the plane the star passes 0.54 r_s from the
// line through the hole); the ring is the last shot's trace. The drawn photon ring is off, so the only light near the
// hole is the star's: blue-white and bright at the right end, where it comes toward the camera, warm and dimmer at the
// left (Doppler 1, Beaming 4, the preset's).
//
// Where the star is: with the field off the scene's first random numbers after the seed are the star's own
// (spawnOrbiter in src/lib/orbiters.ts), the sixth its birth place along the orbit. Seed 1895507011 makes it 63 / 2^32,
// the orbit's right end as the camera sees it; Node Spread 0 and Inclination 0 leave the other five nothing to say.
// From there it goes toward the camera: in front of the hole a quarter turn on, behind it three quarters on (`star`
// counts its degrees from birth). A turn is Kepler's by the far camera's clock (Far Clock 1), 2 pi sqrt(r^3 / GM) with
// GM = c^2 r_s / 2: 7.64 s for a circle 10.39 r_s out, light crossing 38.97 r_s a second at Size 8%. The warm-up runs
// 7/8 of a turn, so the film opens, in the dark of the fade, on a star just past the far side.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/no_hiding/no_hiding.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/no_hiding/no_hiding.js films/no_hiding/out/no_hiding.mp4
/* global film, set, to, wait, shot, caption, meanwhile */
const FPS = 60
// Black Hole Size, % of the short side, and Orbit Size, radii
const SIZE = 8
const ORBIT = 4
// A radius in Schwarzschild radii (SHADOW_RADII), and the r_s light crosses in a second of the scene: 1.2
// short sides (LIGHT_SPEED), the radius SIZE% of one
const RADIUS = Math.sqrt(27) / 2
const CLOCK = 1.2 * 100 * RADIUS / SIZE
// Seconds a turn of the orbit takes, and the degrees of it a second of the scene's own time is
const TURN = 2 * Math.PI * Math.sqrt(2 * (ORBIT * RADIUS) ** 3) / CLOCK
const ROUND = 360 / TURN
// The warm-up, whole 60 Hz steps: the star is 315° from its birth at the film's first frame
const WARMUP = Math.round(0.875 * TURN * 60) / 60
// The orbit's left end and the place straight behind the hole, in degrees from the star's birth
const LEFT = 540
const BEHIND = 630
// Where the two arcs, each with its tail, stand symmetric over and under the shadow's middle: 1.5° past straight
// behind, read on the review's sheets and a frame of the render; the star's own picture is there 0.25° past it
const LINED = BEHIND + 1.5

film({
  size: '1080p', fps: FPS, seed: 1895507011, preset: 'Schwarzschild', warmup: WARMUP,
  settings: {
    // No field also leaves the seed's first numbers to the star
    fieldEnabled: false, ringEnabled: false, blackHoleSize: SIZE,
    orbitCount: 1, orbitSize: ORBIT, orbitEccentricity: 0, orbitSizeSpread: 0, orbitEccentricitySpread: 0,
    orbitInclination: 0, orbitNodeSpread: 0, orbitTrail: 1.5, orbitStarSize: 5,
    // A white dwarf's width and mass: a hole of the preset's mass tears a Sun nine r_s out, and it goes nearer
    orbitStarRadius: -3.16, orbitStarMass: -6.86,
    // Twice the light: dimmed by its own motion at the orbit's left end, the star still outshines the sky
    orbitBrightness: 2,
    colorPalette: [{ r: 255, g: 244, b: 230, enabled: true, percent: 100 }],
    // Nature's: the star and its trace where the hole's rays show them. Orbit Speed 1, Far Clock 1 and the
    // field's gravity are the preset's
    threeDImage: 1,
    // A tripod 3° above the orbit's plane, the far side of the orbit over the shadow
    cameraYaw: 0, cameraPitch: -87, cameraFloat: 0, cameraBank: 0, cameraZoom: 1.8,
    // Faint stars close enough that the shadow stands as a black disc among them
    starsBrightness: 1, starDensity: 0.7, starCell: 12, bloom: 1.5
  }
})

const note = { at: 'bottom', font: 'noto', size: 0.034 }
const slowed = { at: [0.96, 0.075], anchor: 'right', font: 'noto', size: 0.024, color: '#c9d4e6' }

// Where the star is, in degrees from its birth, and the pace of the scene's time
let star = WARMUP * ROUND
let pace = 1
// Seconds of the film until the star is at an angle, at the pace as it stands
const secondsTo = angle => (angle - star) / ROUND / pace
// The film runs until the star is there
const until = angle => {
  wait(secondsTo(angle))
  star = angle
}
// The film runs on for some seconds
const pass = seconds => {
  wait(seconds)
  star += seconds * pace * ROUND
}
// Eases the scene's pace. A frame is stepped by the pace at its own second, which adds half a frame of the change to
// the ramp's time
const ease = (next, seconds) => {
  to({ speed: next }, seconds, 'linear')
  star += (seconds * (pace + next) / 2 + (next - pace) / (2 * FPS)) * ROUND
  pace = next
}

set({ fade: 1 })

shot('orbit', () => {
  meanwhile(() => {
    wait(0.3)
    to({ fade: 0 }, 1.2)
  })
  meanwhile(() => {
    wait(1.2)
    caption('Звезда обращается вокруг чёрной дыры.\nМы смотрим почти с ребра её орбиты', 4.8, note)
  })
  // Named as the star comes to cross in front of it
  meanwhile(() => {
    wait(2.6)
    caption('чёрная дыра', 2.6, { at: 'hole', angle: 60, font: 'noto', size: 0.026 })
  })
  until(LEFT - 8)
  ease(1 / 6, 0.8)
})

shot('question', () => {
  meanwhile(() => to({ orbitTrail: 0 }, 2))
  caption('замедлено в 6 раз', secondsTo(BEHIND - 20) - 0.1, slowed)
  meanwhile(() => {
    wait(0.9)
    caption('Сейчас орбита уведёт её за дыру.\nКогда звезда исчезнет?', 6, note)
  })
  until(BEHIND - 20)
  ease(1 / 25, 0.6)
})

// The second picture is named as it lights on the shadow's edge; the first answers the question while the straight line
// from the camera would have put the star inside the shadow, within 14.5° of straight behind
shot('no eclipse', () => {
  caption('замедлено в 25 раз', secondsTo(BEHIND - 2) - 0.1, slowed)
  meanwhile(() => {
    wait(0.1)
    caption('Напротив — вторая. Это та же звезда:\nеё свет обошёл дыру с другой стороны', 4.7, note)
  })
  meanwhile(() => {
    wait(5.3)
    caption('Она не исчезает:\nдыра изгибает её свет', 3, note)
  })
  until(BEHIND - 2)
  ease(1 / 80, 0.6)
})

// The climax: the line holds until the arcs, tails and all, have stood symmetric over and under the shadow (LINED) a
// while
shot('two arcs', () => {
  caption('замедлено в 80 раз', secondsTo(BEHIND + 3.2) - 0.1, slowed)
  until(BEHIND)
  caption('Звезда — точно за дырой', secondsTo(LINED + 1.1), note)
  until(BEHIND + 3.2)
})

shot('apart', () => {
  ease(1 / 25, 0.6)
  caption('замедлено в 25 раз', secondsTo(BEHIND + 15.4) - 0.1, slowed)
  meanwhile(() => {
    wait(0.5)
    caption('Чем точнее звезда за дырой, тем длиннее дуги —\nтем больше её света доходит до нас', 5.4, note)
  })
  until(BEHIND + 15.4)
  ease(1, 2)
})

shot('trace', () => {
  const from = star
  set({ orbitTrail: 20 })
  meanwhile(() => {
    wait(0.3)
    caption('Теперь без замедления.\nСлед звезды оставим на экране', 4.4, note)
  })
  until(BEHIND + 360 + 15)
  caption('За чёрной дырой не спрячешься', { at: 'bottom', font: 'unbounded', size: 0.036 })
  until(from + 362)
  pass(3)
  to({ fade: 1 }, 2.2)
})
