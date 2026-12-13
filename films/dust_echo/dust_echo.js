// Световое эхо. A blast's light echo on dust (knobs/supernova.md, Dust Depth; docs/scene/lens.md, "A blast lights
// its dust when its light gets there").
//
// The image the viewer keeps: a ring of light running out over a black sky, clouds showing where it passes and
//   going dark behind it, while nothing in the frame has moved.
// The question: a star blows up, and in half a second a ring has run out of the frame. What was it?
// The turn: the same flash 16 times slower, beside a dashed ring that runs at light's speed in the star's plane:
//   the ring on the dust outruns it. So it is no matter: the dust stands still, nearer to us than the star, and
//   a grain is seen when the flash has reached it and its light has come on to us.
// The climax: dust behind the star, dark while light goes there and back, then a ring round the shadow of the
//   hole the star left, its inner edge drawing that shadow: the light of its birth, come the long way round.
// The ending: the clock let run at its own pace again, and the wait for the matter itself, 33 times slower
//   than its light: a wide warm front that sweeps the dust away.
//
// One camera, locked off: the Blast Clock is all that moves. One clock too: the flash is seen at the clock's own
// pace, run back, and then played once from the star to the matter's arrival: 16 times slower while a ring is
// on the frame, 7 times slower across the wait while no grain is lit, and at its own pace after the far side's
// ring.
//
// What is nature's and what stands in for it:
// - Light Crossing 1: the echo's light is the scene's one light, and the dashed ruler runs at it (LIGHT_SPEED of
//   src/lib/units.ts, 1.2 short sides a second) from the star, in the plane square to the line of sight. Held to
//   the scene on a still: on dust in that plane (Dust Depth 0) the echo's ring stands 5% inside the ruler at
//   0.1 s of the clock and 11% at 0.2 s, as a camera 11 radii off sees a ring that runs at light's speed.
// - Light is seen only where it strikes dust, as the flash's light the dust scatters: Front Needs Dust 1, where
//   its default draws a share of the front over bare black, and Front Brightness 0, whose band, a sixth as
//   wide as the flash's own rise, drew a hard bright circle round every ring; the echo's swell, which rises as
//   the flash reaches a grain and is weighted by the dust, draws its leading edge.
// - The echo's brightness is the picture's (Echo Brightness 2.5 on the sheet before the star, 4.5 on the one
//   behind it, whose grains stand twice as far and more), and so are the flash's length (Glare Decay 0.06) and
//   how long a grain keeps its light (Echo Afterglow 0.08 before the star; 0.35 on the far sheet's thicker
//   cloud, which keeps the dust round the shadow lit while the ring runs out, so the shadow stands on it).
// - Blast Pushes Dust 0, Dust Drift Speed 0, no field, no twinkle, no star flare: the caption says the dust
//   stands still, and it does.
// - Matter Speed 0.03, a supernova's ejecta at some 9 000 km/s: "33 times slower than light" is that knob.
// - Photon Ring off: nothing falls into the new hole, so nothing but the echo shows where it is.
// - The dust as a sheet is the scene's choice (Dust Depth), and so is how near it lies: 4 radii before the star
//   and 8 behind it, where a real echo's dust is light years off and no hole's lens reaches it. The scene has
//   one sheet: the film moves it from before the star to behind it and back, each time while no grain of
//   either sheet is lit on the frame.
//
//   node .claude/skills/space-scene/scripts/space.mjs preview films/dust_echo/dust_echo.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/dust_echo/dust_echo.js films/dust_echo/out/dust_echo.mp4
/* global film, set, to, wait, shot, caption, draw, at, meanwhile, now */

// How many times slower than its own pace the clock runs while a ring is on the frame, and across the wait
// between the two sheets' rings
const SLOW = 16
const FAST = 7
// The scene's light, short sides of the frame a second of the clock (LIGHT_SPEED of src/lib/units.ts)
const LIGHT = 1.2
// Glare Rise, its default: the star's own light gives way to the flash's over it
const GLARE_RISE = 0.04
// The clock where the wait between the two sheets' rings begins and ends (the sheet before the star is dark
// from some 0.6 s, the one behind first lit some 1.15 s in), the film seconds the pace takes to change, where
// the slow run ends, the seconds its pace takes to rise to its own, and where the film ends
const DARK_FROM = 0.62
const DARK_TO = 1.1
const EASE = 0.8
const SLOW_END = 1.75
const RISE = 1.6
const CLOCK_END = 15.6

// Echo Brightness on the sheet before the star and on the one behind it, whose grains stand twice as far and
// more; Echo Afterglow on each
const FRONT_LIGHT = 2.5
const BACK_LIGHT = 4.5
const FRONT_GLOW = 0.08
const BACK_GLOW = 0.35
// The Blast Clock where the sheet goes back before the star, the far sheet's long afterglow spent, and where
// the matter's flare first shows there
const SHEET_BACK = 5.2
const MATTER_SEEN = 7.1

// Film Grain while the flash's glare is on the frame: its wide skirt is a slow dark gradient, which the video
// shows as contours, rings that are not there, and grain breaks them (knobs/grade.md, Bands)
const GRAIN = 0.04

const GOLD = '#ffcf70'
const WHITE = '#e9eef7'

// The clock's runs from the second flash to the film's end, each [film seconds, its pace at the start, at the
// end], the pace in seconds of the clock a second of film, changing evenly over a run
const RUNS = (() => {
  const slow = 1 / SLOW
  const fast = 1 / FAST
  const eased = EASE * (slow + fast) / 2
  return [
    [DARK_FROM * SLOW, slow, slow],
    [EASE, slow, fast],
    [(DARK_TO - DARK_FROM - 2 * eased) * FAST, fast, fast],
    [EASE, fast, slow],
    [(SLOW_END - DARK_TO) * SLOW, slow, slow],
    [RISE, slow, 1],
    [CLOCK_END - SLOW_END - RISE * (slow + 1) / 2, 1, 1]
  ]
})()
// The clock `x` film seconds into a run
const runClock = ([length, from, to], x) => from * x + (to - from) * x * x / (2 * length)
// The clock `t` film seconds after the second flash
const clockOf = t => {
  let clock = 0
  for (const run of RUNS) {
    if (t <= run[0]) return clock + runClock(run, Math.max(t, 0))
    clock += runClock(run, run[0])
    t -= run[0]
  }
  return clock
}
// The film seconds after the second flash where the clock reads `clock`
const filmOf = clock => {
  let t = 0
  for (const run of RUNS) {
    const [length, from, to] = run
    const span = runClock(run, length)
    if (clock <= span) {
      const rate = (to - from) / length
      return t + (rate === 0 ? clock / from : (Math.sqrt(from * from + 2 * rate * clock) - from) / rate)
    }
    clock -= span
    t += length
  }
  return t
}

film({
  size: '1080p', fps: 60, seed: 1, warmup: 0,
  settings: {
    // Nothing but light: no field, a camera that stands dead still, stars that neither twinkle nor flare
    fieldEnabled: false, cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, cameraBank: 0,
    starsTwinkle: 0, starFlare: 0,
    // The hole is not there yet, and its ring never lights: nothing falls in
    blackHoleSize: 8, gridLatticeUnit: 0.08, blackHoleFormed: 0, lensingFormed: 0, ringFormed: 0,
    // The star, already alight when the film opens
    star: 0.5,
    // A short flash, so its echo is a band and the clouds go dark behind it; its light seen only on dust, as
    // the echo, with no band of its own
    glarePeak: 8, glareRadius: 0.03, glareDecay: 0.06, lightDustContrast: 1, lightPower: 0,
    echoDecay: FRONT_GLOW, echoHoldThick: 1.2, echoSwellMin: 0.005, echoFloor: 0, echoPower: FRONT_LIGHT,
    // The dust: still, in long curled wisps, the colour of starlight it scatters
    dustDepth: 4, dustBlow: 0, dustDrift: 0,
    dustScale: 340, dustLayers: 5, dustWarp: 1.4, dustThreshold: 0.5, dustGrain: 0.1, colorDust: '#e6edfa',
    // The core reddens and is gone before the hole stands in its place
    remnantDecay: 0.2, redshiftDuration: 0.5,
    // The matter: a supernova's ejecta, no bending of the view at its front, and its flare on the dust kept for
    // the last shot, once the sheet has moved back before the star
    matterSpeed: 0.03, waveRefraction: 0, dustShock: 0, dustShockTint: 0
  }
})
set({ fade: 1 })

const words = (text, seconds, more = {}) => caption(text, seconds, {
  at: [0.5, 0.88], font: 'noto', size: 0.034, color: WHITE, accent: GOLD, fade: 0.4, plate: 'auto', ...more
})
// Words at the top of the frame, while the ruler's opening is there
const above = (text, seconds) => words(text, seconds, { at: [0.5, 0.1] })

// A star among stars
shot('star', () => {
  meanwhile(() => { to({ fade: 0 }, 1.5) })
  to({ star: 1 }, 3.5, 'in')
})

// The flash at the clock's own pace: the ring is out of the frame in half a second
shot('flash', () => {
  meanwhile(() => { to({ star: 0 }, GLARE_RISE) })
  meanwhile(() => { set({ filmGrain: GRAIN }); wait(0.7); to({ filmGrain: 0 }, 0.5) })
  to({ blast: 0.6 }, 0.6, 'linear')
})

// The core reddens on a sky as black as before
shot('gone', () => {
  at(now() + 0.2, () => { words('Звезда взорвалась.\nЧто от неё разбежалось?', 3.4) })
  to({ blast: 1.5 }, 0.9, 'linear')
  wait(2.7)
})

// The clock run back: the ring comes in again and the star stands
shot('again', () => {
  words('Ещё раз.', 1.6)
  to({ blast: 0.6 }, 0.45, 'linear')
  // The glare comes back as the clock nears 0, and stands again through the first fifth of a second of the slow run
  meanwhile(() => { wait(0.7); to({ filmGrain: GRAIN }, 0.2); wait(0.4 + 1.2 + 0.2 * SLOW); to({ filmGrain: 0 }, 0.6) })
  // Run back at one pace, the star coming back as the glare's rise is undone
  const back = 1.3 / 0.6
  to({ blast: GLARE_RISE }, (0.6 - GLARE_RISE) * back, 'linear')
  meanwhile(() => { to({ star: 1 }, GLARE_RISE * back) })
  to({ blast: 0 }, GLARE_RISE * back, 'linear')
  words('В *{' + SLOW + ' раз} медленнее.', 2.2)
  wait(1.2)
})

// The one run of the clock from here to the film's end
const second = now()
const clockAt = clock => second + filmOf(clock)
meanwhile(() => { to({ star: 0 }, GLARE_RISE * SLOW) })
meanwhile(() => {
  let clock = 0
  for (const run of RUNS) {
    const [length, from, to_] = run
    clock += runClock(run, length)
    to({ blast: clock }, length, from === to_ ? 'linear' : u => (from * u + (to_ - from) * u * u / 2) / ((from + to_) / 2))
  }
})

// Dust before the star: the echo's ring beside light's own
shot('ahead of light', () => {
  // The ruler: a ring that runs from the star at light's speed, in the plane square to the line of sight, open
  // at the top where the words stand; `reach` its radius `t` film seconds after the second flash
  const reach = t => LIGHT * clockOf(t)
  const ruler = filmOf(0.86 / LIGHT)
  draw({
    kind: 'circle', center: [0.5, 0.5], radius: 'r', arc: [150, 390], dash: [0.012, 0.012], color: GOLD, width: 0.0022,
    opacity: 'seen', values: { r: reach, seen: s => Math.min(1, s / 0.4, (ruler - s) / 1.5) }
  }, ruler)
  // Its name rides it, up and to the right, just outside, by the opening's edge
  at(now() + 0.9, () => {
    caption('скорость света', 8, {
      at: ['x', 'y'], anchor: 'left', font: 'noto', size: 0.028, color: GOLD, fade: 0.4, plate: 'auto',
      values: { x: s => 0.5 + (reach(s + 0.9) + 0.02) * 0.906 * 9 / 16, y: s => 0.5 - (reach(s + 0.9) + 0.02) * 0.423 }
    })
  })
  at(now() + 1.05, () => { above('Кольцо на пыли *{обгоняет свет}.', 2.8) })
  at(now() + 3.9, () => { above('Летит не вещество: пыль стоит на месте, перед звездой.\nПылинка видна, когда до неё дошла вспышка, а её свет — до нас.', 6.9) })
  wait(clockAt(0.75) - now())
})

// The core is gone and a hole stands in its place; the dust behind it is dark
shot('dark', () => {
  at(clockAt(0.9), () => { to({ blackHoleFormed: 1, lensingFormed: 1 }, 1.8, 'out') })
  // The sheet goes behind the star while neither sheet has a lit grain on the frame
  at(clockAt(1.1), () => { set({ dustDepth: -8, echoPower: BACK_LIGHT, echoDecay: BACK_GLOW }) })
  words('За звездой тоже пыль.\nСвету идти до неё и обратно.', 3.6)
  wait(clockAt(1.13) - now())
})

// Dust behind the star: a ring round the shadow of the hole the star left
shot('far side', () => {
  at(clockAt(1.2), () => {
    caption('тень чёрной дыры,\nоставшейся от звезды', 4.8, { at: 'hole', angle: 32, radius: 1.25, font: 'noto', size: 0.028, color: WHITE, fade: 0.5, plate: 'auto' })
  })
  wait(clockAt(SLOW_END) - now())
})

// The clock at its own pace again: the matter comes 33 times slower than its light
shot('matter', () => {
  // The sheet before the star again, while it is dark, and the matter's flare on it
  at(clockAt(SHEET_BACK), () => { set({ dustDepth: 4, echoPower: FRONT_LIGHT, echoDecay: FRONT_GLOW, dustShock: 2.4, colorDust: '#ff9a5c' }) })
  at(now() + 0.3, () => { words('Вещество взрыва в *{33 раза} медленнее света.\nДальше без замедления: ждём его.', clockAt(MATTER_SEEN) - now() - 0.2) })
  at(clockAt(MATTER_SEEN), () => { words('Вот оно: только теперь дошло до пыли перед звездой.', 3.8) })
  wait(clockAt(CLOCK_END) - 1.6 - now())
  to({ fade: 1 }, 1.6)
})

shot('title', () => {
  caption('СВЕТОВОЕ ЭХО', 8, { at: [0.5, 0.44], font: 'unbounded', size: 0.06, weight: 600, color: WHITE, fade: 0.5 })
  caption('Такое эхо «Хаббл» снимал с 2002 года у звезды V838 Единорога,\nкоторая вспыхнула, но не взорвалась: облако будто росло быстрее света.', 8, { at: [0.5, 0.6], font: 'noto', size: 0.028, color: '#b0b4ba', fade: 0.5 })
  wait(8.4)
})
