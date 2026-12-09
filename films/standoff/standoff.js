// Ничья. Где тяготение уступает расширению.
//
// The image the viewer keeps: a pale river of specks laid across the frame's diagonal; round a small ring
//   in its middle they run inward, far from it they run away, and two marks stand where the two are even.
// The question: space grows everywhere, so why do a galaxy, an orbit, a body not grow with it?
// The turn: growth is no force that tears things; where a mass holds matter, the mass wins, and there is a
//   distance at which the two are even.
// The climax: space is made to grow faster, and the even places close in on the mass: it keeps less.
// The ending: the number for our own neighbourhood, about three million light years.
//
// The seed it started from (antialgorithm, visual): underwater photo; very pale and high key; strong
// diagonal; only small type; share; two rivals; the water nearest the town; Morocco; ring.
// So: the frame's black lifted to the pale green of shallow sea water and its specks lit like the grit in
// a diver's lamp, the field drawn out into one current along the diagonal, every word small and in dark
// ink, two rivals that share the current between them, and the ring of matter the mass keeps.
//
// The law is the scene's Expansion (knobs.md, "Expansion: space that grows") against its gravity: every
// particle of the flight is carried from the middle by a share of its distance a second (Hubble's law), the
// mass pulls it by Newton's law (Inertia 1, Falloff 2), and matter in orbit is bound and is not carried.
// The two are even at r = (GM / H^2)^(1/3), which the marks are drawn at from the film's own G and H.
// The scene's rate of growth is constant, as a universe of dark energy alone has it.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/standoff/standoff.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/standoff/standoff.js films/standoff/out/standoff.mp4
/* global film, set, to, wait, shot, caption, draw, meanwhile */

const LINES = {
  grows: 'Пространство растёт между всем, что в нём есть.',
  hubble: 'Чем дальше вещество, тем быстрее оно удаляется — и тем краснее его свет.',
  mass: 'Но там, где есть масса, с расширением спорит тяготение.',
  near: 'Рядом с массой вещество идёт к ней. Вдали по-прежнему улетает.',
  even: 'Между ними есть расстояние, на котором тяга массы и рост пространства равны.',
  kept: 'Всё, что масса успела удержать, не растёт вместе с пространством: орбиты, звёзды, галактики.',
  faster: 'Ускорим расширение — и ничья сдвинется к массе. Ей достанется меньше.',
  local: 'У нашей Местной группы галактик эта граница лежит примерно в трёх миллионах световых лет от центра.'
}

const INK = '#0c2c33'
// The mass: a hole whose shadow is 1.5% of the short side; its GM in short sides cubed a second squared is
// Gravity × c^2 r_s / 2, with c 1.2 short sides a second and r_s the shadow's radius over 2.6
const SHARE = 0.015
const G = 1
const H = 0.18
const HFAST = 0.36
// Where the pull and the growth are even, in the hole's radii
const even = h => Math.cbrt(G * 1.44 * SHARE / 2.6 / 2 / (h * h)) / SHARE
// The current lies along the frame's diagonal: the column of the field seen from 70 degrees round, rolled
const ROLL = 29
const SIDE = Math.sin(70 * Math.PI / 180)
const along = (r, side) => [side * r * SIDE * Math.cos(ROLL * Math.PI / 180), side * r * SIDE * Math.sin(ROLL * Math.PI / 180)]

film({
  size: '1080p', seed: 3, warmup: 10,
  settings: {
    cameraYaw: 70, cameraPitch: 0, cameraRoll: ROLL, cameraFloat: 0.2, blackHoleSize: 100 * SHARE,
    // The field as one narrow current through the mass; nothing flies, so only growth and the pull move it
    baseSpeed: 0, spawnRadius: 150, numParticles: 50000,
    expansion: H, expansionRedshift: 2, gravityStrength: 0, gravityInertia: 1, gravityFalloff: 2, orbitalStrength: 0, gravityReach: 200,
    fieldOrbit: 0, fieldOrbitRadius: 6, fieldOrbitSpread: 2.5, fieldViscosity: 0,
    // Each speck gives off its light whether it drifts or hangs still, and the long trails keep the drift
    trailIntensity: 0.05, baseBrightness: 2.4, particleSize: 2.4, particleSizeMin: 1.5,
    colorPalette: [{ r: 255, g: 255, b: 255, enabled: true, percent: 80 }, { r: 232, g: 246, b: 240, enabled: true, percent: 20 }],
    ringColorReceding: '#b5532e', ringColor: '#ffffff', ringBrightness: 1.2, ringBase: 1,
    starsBrightness: 0,
    // Shallow sea water: the frame's black lifted to a pale green
    gradeShadows: '#76adb0', gradeExposure: -4, gradeContrast: 0.95
  }
})

const say = (line, seconds, more = {}) => caption(LINES[line], seconds, {
  at: [0.7, 0.84], font: 'noto', size: 0.027, width: 0.46, color: INK, weight: 500, fade: 0.6, ...more
})
const small = (words, seconds, more = {}) => caption(words, seconds, { font: 'noto', size: 0.021, color: INK, fade: 0.6, ...more })

// A mark across the current where neither wins, on either side of the mass, and its word
const marks = (seconds, radius) => {
  for (const side of [-1, 1]) {
    draw({
      kind: 'circle', center: { hole: ['x', 'y'] }, radius: 1.1, color: INK, width: 0.0016, fade: 0.6,
      values: { x: s => along(radius(s), side)[0], y: s => along(radius(s), side)[1] }
    }, seconds)
  }
  small('ничья', seconds, { at: { hole: ['x', 'y'] }, values: { x: s => along(radius(s), 1)[0] + 1.2, y: s => along(radius(s), 1)[1] - 3 } })
}

shot('grows', () => {
  // Out of the bare water, as a diver's eyes get used to it
  to({ gradeExposure: 2.2 }, 3)
  caption('ничья', 5, { at: [0.2, 0.2], font: 'unbounded', weight: 600, size: 0.03, color: INK, fade: 0.8 })
  small('где тяготение уступает расширению', 5, { at: [0.2, 0.25] })
  say('grows', 4)
  wait(4.6)
  say('hubble', 5.4)
  wait(6.2)
})

shot('mass', () => {
  meanwhile(() => { to({ gravityStrength: G }, 3) })
  say('mass', 4.4)
  wait(5.4)
  say('near', 5)
  wait(7)
})

shot('even', () => {
  // The marks follow the growth as the next shots move it: its track eases from H to HFAST from the
  // 18.5th second of their life over 5 s
  const ease = u => u * u * (3 - 2 * u)
  marks(31, s => even(H + (HFAST - H) * ease(Math.min(1, Math.max(0, (s - 18.5) / 5)))))
  say('even', 5.4)
  wait(8)
})

shot('kept', () => {
  meanwhile(() => { to({ fieldOrbit: 0.012 }, 2) })
  say('kept', 6.4)
  wait(9)
})

shot('faster', () => {
  meanwhile(() => { wait(1.5); to({ expansion: HFAST }, 5) })
  say('faster', 5.6)
  wait(10)
})

shot('local', () => {
  say('local', 6.6)
  wait(7.4)
  to({ gradeExposure: -4 }, 2.6)
})
