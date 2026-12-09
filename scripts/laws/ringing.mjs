// A struck horizon's ringing: the tones of a hole of any spin (src/lib/ringdown.ts, read from the table
// scripts/ringdown/build.mjs solves by Leaver's method), the strike split into them (src/lib/ring_modes.ts),
// and what `advance` hands the composite pass of it (src/lib/scene.ts, read through stand_in.mjs).
import { frameOf } from './stand_in.mjs'

export default function ringing ({ law }, m) {
  const { kerrTone, RINGDOWN_PHYSICAL_FREQUENCY, RINGDOWN_PHYSICAL_DECAY, getRingdownTiming } = m.ringdown
  const { RING_TERM_FLOATS, RING_TONES, createRing, ringForms, ringShape, ringTone, ringWaveForms, shapeForm, strikeRing } = m.ring_modes

  // The fundamental l = 2 modes of a hole of spin a, M omega, as Berti, Cardoso and Starinets (2009) publish
  // them: n1l2m<m>.dat and n1l2mm<-m>.dat of their tables of l = 2 (centra.tecnico.ulisboa.pt/grit,
  // Webpagecodes/l2.tar.gz), ten digits, where their tables hold. Toward an extremal hole they part from
  // Leaver's method run to convergence, the more the lower m: by 1e-9 to spin 0.9 for every m, and at 0.998 by
  // 2e-8 for m = 2, 3e-6 for m = 1 and 3e-3 for m = -2, growing smoothly from 0.95, where the solver's modes
  // do not move between 4 000 and 60 000 terms of the radial fraction and theirs swing near 1 (m = -2:
  // 0.2908 at 0.998, 0.2076 at 0.9999). There the modes are the solver's own (scripts/ringdown/leaver.mjs,
  // 4 000 terms)
  const PUBLISHED = [
    [2, [[0, 0.3736716844, -0.08896231569], [0.15, 0.3943329877, -0.08852826817], [0.3, 0.4195266818, -0.08772927189],
      [0.45, 0.4514022072, -0.08632116552], [0.6, 0.4940447818, -0.08376520217], [0.75, 0.5568173913, -0.07860254372],
      [0.9, 0.6716142721, -0.06486923589], [0.95, 0.7463199987, -0.05314900800], [0.99, 0.8708926587, -0.02939042421],
      [0.995, 0.9056636997, -0.02191069875], [0.998, 0.9385235726, -0.01453396591]]],
    [1, [[0.3, 0.3973303974, -0.08799516823], [0.6, 0.4359684716, -0.08456418204], [0.9, 0.5162914042, -0.06980434566],
      [0.99, 0.5727486108, -0.04620837946]]],
    [0, [[0.3, 0.3769850625, -0.08835327799], [0.6, 0.3880539184, -0.08599466937], [0.9, 0.4120044663, -0.07848269543]]],
    [-1, [[0.3, 0.3583663120, -0.08876275895], [0.6, 0.3489106789, -0.08756619697], [0.9, 0.3443587131, -0.08486496024]]],
    [-2, [[0.3, 0.3413329256, -0.08918455000], [0.6, 0.3167839927, -0.08889174478], [0.9, 0.2972442136, -0.08828065907]]]
  ]
  const SOLVED = [
    [1, [[0.95, 0.5426930312, -0.06137210548], [0.998, 0.5797952958, -0.04007760276]]],
    [0, [[0.95, 0.4181592598, -0.07570073729], [0.99, 0.4236845947, -0.07270079157], [0.998, 0.4248507062, -0.07199040762]]],
    [-1, [[0.95, 0.3440493756, -0.08417366491], [0.99, 0.3438896450, -0.08355055704], [0.998, 0.3438668020, -0.08341774383]]],
    [-2, [[0.95, 0.2943541825, -0.08815595591], [0.99, 0.2921066986, -0.08805227616], [0.998, 0.2916638397, -0.08803114132]]]
  ]

  law('A hole of spin a rings in its five l = 2 modes as Berti, Cardoso and Starinets publish them, and toward an extremal hole as Leaver\'s method gives them, to Black Hole Spin\'s top', t => {
    // The table holds Leaver's modes to 6e-8 of themselves between its nodes (scripts/ringdown/build.mjs), and
    // the solver gives the published ten digits to some 1e-9
    const tone = { pitch: 0, fade: 0 }
    for (const [source, list] of [['published', PUBLISHED], ['solved', SOLVED]]) {
      for (const [mode, rows] of list) {
        for (const [spin, pitch, fade] of rows) {
          kerrTone(spin, mode, tone)
          t.within(`m = ${mode}: its pitch M omega at spin ${spin}, ${source}`, tone.pitch, pitch, 1e-7)
          t.within(`m = ${mode}: how fast it fades, M omega's imaginary part, at spin ${spin}, ${source}`, -tone.fade, fade, 1e-7)
        }
      }
    }
  })

  law('A horizon rings in the l = 2 mode of a hole without spin, omega M = 0.37367 - 0.08896i, its shadow sqrt(27) M wide', t => {
    // Leaver's five digits; their rounding is 6e-5 of the smaller, which is the precision of the law
    const pitch = 0.37367
    const fade = 0.08896
    const shadow = Math.sqrt(27)
    t.within('wobbles in R / c', RINGDOWN_PHYSICAL_FREQUENCY, pitch * shadow / (2 * Math.PI), 1e-4)
    t.within('R / c for the wobble to fade by e', RINGDOWN_PHYSICAL_DECAY, 1 / (fade * shadow), 1e-4)
    // On a screen: a shadow of 80 px where light runs 600 px a second rings as many radians in one fading,
    // whatever the two lengths
    const timing = getRingdownTiming(1, 1, 80, 600, { frequency: 0, decay: 0 })
    t.within('radians it rings while it fades by e, at Wobble Pitch 1 and Wobble Length 1', 2 * Math.PI * timing.frequency * timing.decay, pitch / fade, 1e-4)
    t.within('seconds it fades by e in, for a shadow of 80 px and light at 600 px / s', timing.decay, 80 / 600 / (fade * shadow), 1e-4)
  })

  // A unit vector, and a plane's two directions at right angles, from angles
  const unit = (tilt, turn) => [Math.sin(tilt) * Math.cos(turn), Math.sin(tilt) * Math.sin(turn), Math.cos(tilt)]
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  function plane (tilt, turn, roll) {
    const normal = unit(tilt, turn)
    const helper = Math.abs(normal[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]
    const across = cross(helper, normal)
    const length = Math.hypot(...across)
    const e1 = across.map(part => part / length)
    const e2 = cross(normal, e1)
    const first = e1.map((part, axis) => part * Math.cos(roll) + e2[axis] * Math.sin(roll))
    return { first, second: cross(normal, first), normal }
  }
  // The strike's oval P = FF - SS, its six parts
  const struckOval = ({ first: f, second: s }) => [
    f[0] * f[0] - s[0] * s[0], f[0] * f[1] - s[0] * s[1], f[0] * f[2] - s[0] * s[2],
    f[1] * f[1] - s[1] * s[1], f[1] * f[2] - s[1] * s[2], f[2] * f[2] - s[2] * s[2]
  ]
  // A wobble of 1.3 a second that fades by e in 0.7 s, as the default scene's on a 1080p frame
  const PITCH = 2 * Math.PI * 1.3
  const FADE = 1 / 0.7
  function struck (spin, axis, strike, pitch = PITCH, fade = FADE) {
    const ring = createRing()
    strikeRing(ring, spin, ...axis, ...strike.first, ...strike.second, pitch, fade)
    return ring
  }
  const STRIKES = [plane(0, 0, 0), plane(1, 2, 0.4), plane(2.2, -1, 1.3)]
  const AXES = [[0, 0], [0.9, 0.3], [Math.PI / 2, 1.7], [2.6, -2]].map(([tilt, turn]) => unit(tilt, turn))

  law('A hole without spin rings as a bell: its shape is e^{-g t} sin(w t) times the strike\'s oval, about whatever axis it is split', t => {
    const shape = new Float64Array(6)
    for (const strike of STRIKES) {
      const oval = struckOval(strike)
      for (const axis of AXES) {
        const ring = struck(0, axis, strike)
        for (const time of [0.05, 0.31, 1.7]) {
          ringShape(ring, time, shape)
          const swing = Math.exp(-FADE * time) * Math.sin(PITCH * time)
          const worst = Math.max(...oval.map((part, at) => Math.abs(shape[at] - swing * part)))
          t.below(`its shape against the bell's, at ${time} s, axis (${axis.map(part => part.toFixed(2)).join(', ')})`, worst, 1e-12)
        }
      }
    }
  })

  law('A struck hole starts round and moves along the strike alone, at a still hole\'s pace, whatever its spin and its axis', t => {
    // The shape and its speed at the strike from two short steps: Q(h) = Q + h Q' + h^2 Q'' / 2, so Q = 2 Q(h) -
    // Q(2 h) and, with Q = 0, Q' = (4 Q(h) - Q(2 h)) / (2 h), each to h^2 of the next derivative
    const step = 1e-5
    const near = new Float64Array(6)
    const far = new Float64Array(6)
    for (const spin of [0.3, 0.9, 0.998]) {
      for (const axis of AXES) {
        const strike = STRIKES[1]
        const oval = struckOval(strike)
        const ring = struck(spin, axis, strike)
        ringShape(ring, step, near)
        ringShape(ring, 2 * step, far)
        const start = Math.max(...near.map((part, at) => Math.abs(2 * part - far[at])))
        const speed = Math.max(...oval.map((part, at) => Math.abs((4 * near[at] - far[at]) / (2 * step) - PITCH * part)))
        const where = `spin ${spin}, axis (${axis.map(part => part.toFixed(2)).join(', ')})`
        t.below(`its shape at the strike, from two steps, ${where}`, start, 1e-6)
        t.below(`its speed against the pitch times the strike's oval, ${where}`, speed, 1e-6 * PITCH)
      }
    }
  })

  law('Each part of the strike rings in its own tones: struck in its equator a hole rings in m = 2 and -2 alone, struck along its axis in m = 0, 2 and -2', t => {
    const strike = plane(0.8, 0.5, 0.2)
    const norm = (ring, term) => Math.hypot(...ring.shape.slice(term * 12, term * 12 + 12))
    // About the plane's facing every part of the oval turns as m = 2 and -2
    const flat = struck(0.9, strike.normal, strike)
    for (const term of [1, 2, 3]) t.below(`the term of m = ${2 - term} of a hole struck in its equator`, norm(flat, term), 1e-12)
    for (const term of [0, 4]) t.above(`the term of m = ${2 - term} there`, norm(flat, term), 0.1)
    // About its long axis the oval is m = 0 and 2 and -2
    const along = struck(0.9, strike.first, strike)
    for (const term of [1, 3]) t.below(`the term of m = ${2 - term} of a hole struck along its axis`, norm(along, term), 1e-12)
    t.above('the term of m = 0 there', norm(along, 2), 0.1)
    // Each term's tone is the table's, times what Wobble Pitch and Wobble Length make of a still hole's
    const still = kerrTone(0, 2, { pitch: 0, fade: 0 })
    const tone = { pitch: 0, fade: 0 }
    for (let term = 0; term < RING_TONES; term++) {
      kerrTone(0.9, 2 - term, tone)
      t.within(`the pitch of m = ${2 - term} at spin 0.9`, flat.pitch[term], PITCH * tone.pitch / still.pitch, 1e-12)
      t.within('its fade', flat.fade[term], FADE * tone.fade / still.fade, 1e-12)
    }
  })

  law('Without spin the sky\'s wave and the sheet\'s are the bell\'s: the oval turned an eighth about its plane\'s facing slides the sky across, and the sheet rises along it', t => {
    const terms = new Float32Array(RING_TONES * RING_TERM_FLOATS)
    const sum = (n, time) => {
      let total = 0
      for (let term = 0; term < RING_TONES; term++) {
        const at = term * RING_TERM_FLOATS
        total += ringTone(terms[at], terms[at + 1], terms[at + 2], terms[at + 3], terms[at + 4], terms[at + 5], terms[at + 6], terms[at + 7], n[0], n[1], time)
      }
      return total
    }
    // The sky, seen through a camera turned about: the picture's right and down in the scene
    const camera = plane(0.5, -0.7, 0.9)
    const right = camera.first
    const down = camera.second
    for (const strike of STRIKES) {
      const ring = struck(0, unit(1.1, 0.2), strike)
      ringWaveForms(ring, ...strike.first, ...strike.second, ...right, ...down, terms)
      // The law before the tones, composite_waves.ts: c = (0, sin(w t)) e^{-g t} in the plane's two
      // directions as the picture sees them, the slide -(2 planeQuad(t, c) + planeQuad(n, c))
      const seen = [dot(right, strike.first), dot(down, strike.first), dot(right, strike.second), dot(down, strike.second)]
      const planeQuad = (v, c) => {
        const x = v[0] * seen[0] + v[1] * seen[1]
        const y = v[0] * seen[2] + v[1] * seen[3]
        return c[0] * (x * x - y * y) + c[1] * 2 * x * y
      }
      for (const angle of [0, 0.4, 1.9, 3.3, 5]) {
        const n = [Math.cos(angle), Math.sin(angle)]
        const across = [-n[1], n[0]]
        for (const time of [0.1, 0.83]) {
          const c = [0, Math.sin(PITCH * time) * Math.exp(-FADE * time)]
          const was = -(2 * planeQuad(across, c) + planeQuad(n, c))
          t.near(`the sky's slide at ${angle} rad and ${time} s`, sum(n, time), was, 1e-6)
        }
      }
    }
    // The sheet at its rest, the equator (1, 0, 0), (0, -1, 0), and a strike in the plane across the line of
    // flight: sin(w t) e^{-g t} cos 2 theta, as sheetWave drew it
    const rest = { first: [1, 0, 0], second: [0, 1, 0] }
    ringForms(struck(0, unit(0.3, 1), rest), 1, 0, 0, 0, -1, 0, terms, 0)
    for (const angle of [0, 0.4, 1.9, 3.3]) {
      const time = 0.37
      t.near(`the sheet's rise at ${angle} rad`, sum([Math.cos(angle), Math.sin(angle)], time),
        Math.sin(PITCH * time) * Math.exp(-FADE * time) * Math.cos(2 * angle), 1e-6)
    }
  })

  law('A struck hole\'s oval reaches the composite pass as Wobble Size times its shape on the picture, the bell\'s without spin and its own tones with it', t => {
    // The defaults: a hole 8% of the short side, a 1080p frame, Lone Ring Tilt 0
    const at = 0.4
    const quiet = { fieldEnabled: false, threeD: false, ringing: at, ringdownAmplitude: 0.05 }
    const still = frameOf(m, { ...quiet, blackHoleSpin: 0 }).composite
    const timing = getRingdownTiming(0.28, 5.1, 0.08 * 1080, 1080 * 1.15 * Math.hypot(16 / 9, 1) / 2 / 0.8, { frequency: 0, decay: 0 })
    const bell = 0.05 * Math.exp(-at / timing.decay) * Math.sin(2 * Math.PI * timing.frequency * at)
    t.within('without spin: the oval along the picture\'s right', still.holeOvalXX, bell, 1e-9)
    t.near('across the two', still.holeOvalXY, 0, 1e-12)
    t.within('along its down', still.holeOvalYY, -bell, 1e-9)
    // A hole spinning at 0.9 about an axis in the picture's plane rings off the bell
    const spun = frameOf(m, { ...quiet, blackHoleSpin: 0.9, spinTilt: 90, spinAxis: 0 }).composite
    t.above('with Spin 0.9 its oval parts from the bell\'s by, as a share of the bell', Math.abs(spun.holeOvalXX - bell) / Math.abs(bell), 0.05)
    // Its own shape, split about its axis, the picture's up (Spin Tilt 90, Spin Axis 0), read along the picture's
    // right and down
    const ring = struck(0.9, [0, -1, 0], { first: [1, 0, 0], second: [0, 1, 0] }, 2 * Math.PI * timing.frequency, 1 / timing.decay)
    const shape = ringShape(ring, at, new Float64Array(6))
    const form = [0, 0, 0]
    shapeForm(shape, 1, 0, 0, 0, 1, 0, form, 0)
    t.within('with Spin 0.9 along the picture\'s right: the oval along its right, as its tones give it', spun.holeOvalXX, 0.05 * form[0], 1e-6)
    t.near('across the two', spun.holeOvalXY, 0.05 * form[1], 1e-9)
    t.within('along its down', spun.holeOvalYY, 0.05 * form[2], 1e-6)
  })
}
