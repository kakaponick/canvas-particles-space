// О чём стучат мёртвые звёзды, clip 3 of films/dead_stars/dead_stars.json: where it came from. A giant, the scene's
// star before its blast; its shells and its iron core, a diagram laid on it; the core falling in; the shock breaking out,
// the ball it leaves, and the clear gas with the neutron star in it, the days counted above.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/dead_stars/clips/03_collapse.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, input, speak */
const LINES = {
  giant: 'А начиналось всё со звезды-гиганта. Когда в её ядре кончилось топливо, ядро за доли секунды рухнуло внутрь, а всё, что было снаружи, унёс взрыв сверхновой.'
}

// ---- the film's kit: the same text in every clip of films/dead_stars/dead_stars.json ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// One colour for one thing in every clip: radio light, and what carries it, is the cold blue; gas and a living star
// are warm; the record and its map are gold
const RADIO = '#8fc6ff'
const INK = '#eef2f7'
const WARM = '#ffb46b'
const GOLD = '#ecc874'
// Until a voice has spoken a line it takes what its words would at 135 a minute
const long = name => lines[name] ?? +(LINES[name].split(/\s+/).length * 60 / 135).toFixed(1)
// Marks where a line starts, which is where the voice is laid, and tells its length. A line no voice has spoken
// yet is still drawn as subtitles, its words spread by their letters
const say = name => {
  mark('say:' + name)
  if (!input.words?.[name] && typeof speak === 'function') speak(LINES[name], long(name))
  return long(name)
}
// The second of a line a word falls at: heard in the voice, or this share of the line until it is spoken
const heard = (name, word, share) => cues[name]?.[word] ?? +(long(name) * share).toFixed(2)
const until = second => wait(Math.max(0, second - now()))
// The one number of a shot, over the picture, and a quiet word under it or beside what it names
const fact = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.135], font: 'unbounded', size: 0.062, weight: 700, color: INK, accent: RADIO, fade: 0.3, ...more })
const small = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.19], font: 'noto', size: 0.033, color: '#c3cede', fade: 0.3, ...more })
// The star: a neutron star's face under its dipole's heat, its magnetic axis TILT from the spin's, which stands up the
// frame
const TILT = 45
const STAR = {
  fieldEnabled: false, ringEnabled: false, lensingAbsorption: 0, blackHoleSize: 6, blackHoleY: 0.42,
  // A spin too slow to shift any light, which lays the flows' equator across the axis
  blackHoleSpin: 0.01, orbitalSpinFollow: 1, orbitalSpinFollowCurve: 0,
  cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, spinTilt: 75, spinAxis: 0,
  neutronStar: 1, neutronSurface: 1.6, neutronHeat: 1000000, neutronCaps: 3, neutronTilt: TILT, neutronSpot: 5000000, neutronSpotSize: 14, neutronTurn: 0,
  starsBrightness: 1.4, starDensity: 0.3, starsTwinkle: 0, bloom: 2, bloomThreshold: 0.4, filmGrain: 0.03
}
const LOOPS = { fieldLines: 1.3, fieldLineLength: 9, fieldLineFeet: 3, fieldLineCount: 8, fieldLineColor: '#86a8e8' }
// Its two radio beams, light no eye sees: as wide as a young pulsar's of ten turns a second, whatever turn is shown. The
// record holder's, at 716, would wind round it in a spiral
const BEAMS = { neutronBeam: 0.8, neutronPeriod: 0.1, neutronField: 12, neutronBeamColor: RADIO }
// The same star through a lens twice as long, from twice as far: the camera stands farther off than a beam is seen to
// reach, so one that swings toward it still runs out of the frame. Zooms beside it are doubled
const AFAR = { blackHoleSize: 3, skySize: 1920, fieldLineWidth: 1 }
// The star turning `rate` times a second, its magnetic north pole at `from` degrees round the axis (0 right, 90 away from
// the camera, 180 left, 270 toward it) as the film starts
const turning = (rate, from = 0) => set({ neutronTurn: rate, neutronPhase: (from + 180) % 360 - 180 })
// ---- end of the kit ----
// All of it is seen by a lens LENS times as long, from as many times as far, everything as many times smaller: from near,
// a great ball off the frame's middle shows its rim to one side of the star it leaves
const LENS = 4
// The giant is the scene's own star before its blast (Exploding Star), GIANT of the frame's width across its radius: no
// true scale, its core is a hundred thousandth of it
const GIANT = 0.3 / LENS
// A length drawn on the giant is in the radii of the hole, HOLE of the width each: the star left is as wide
const HOLE = 0.024 / LENS
const RADII = GIANT / HOLE
const START = 0.3
const CORE = START + heard('giant', 'ядре', 0.32) - 0.5
const FALL = START + heard('giant', 'рухнуло', 0.6) - 0.1
const BURST = START + heard('giant', 'внутрь', 0.62) + 0.7
const END = START + long('giant') + 0.9
const smooth = u => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v) }
// The Blast Clock's steps once the core has gone, as [its value, the seconds it takes]: the shock breaking out through the
// star's face, a third of a day long, then the ball it leaves, its cooling, the weeks from day 60 to 120 in which it goes
// clear, slowly enough to see the star come out, and the clear gas lit from inside
const BREAKS = 0.6
const CLOCK = [[0.026, BREAKS], [0.9, 0.6], [1.85, 0.42], [2.55, 1], [3.5, END - BURST - BREAKS - 2.02]]
// The clock's own seconds in the star's days, by its default pace (supernovaDays)
const days = clock => 13.2 * Math.expm1(clock / 1.1)
const clockAt = s => {
  let clock = CLOCK[0][0]
  let left = s
  for (const [next, seconds] of CLOCK.slice(1)) {
    if (left <= seconds) return clock + (next - clock) * left / seconds
    left -= seconds
    clock = next
  }
  return clock
}
// How far the gas has flown s seconds after the breakout: outward to the clip's last frame, and fast enough that the ball,
// which holds 0.74 of the gas's reach until the clock's 1.9 and 0.6 of it by 2.35, grows until it goes clear. Remnant Size
// is worked out of it, since the engine lays the way flown as Size * (clock / 10) ^ Growth
const GROWTH = 0.35
const OUT = 1.1 * Math.log1p(0.3 / 13.2)
const flown = s => (0.06 * (1 - Math.exp(-s / 0.25)) + 0.36 * s) / LENS
const sizeAt = s => Math.max(0.01, flown(s) / (Math.max(clockAt(s) - OUT, 1e-4) / 10) ** GROWTH)
film({
  size: 'vertical', fps: 60, seed: 9, warmup: 0,
  settings: {
    fieldEnabled: false, ringEnabled: false, lensingAbsorption: 0, blackHoleSize: 100 * HOLE, blackHoleY: 0.42, blackHoleSpin: 0, cameraYaw: 0, cameraPitch: 0, cameraFloat: 0,
    supernova: 1, star: 1, starRadiusStart: 0, starRadiusGrowth: GIANT, supernovaSize: 0.01, supernovaGrowth: GROWTH, cameraZoom: LENS,
    // The star is left where the blast began and the gas is nearly round, so what clears shows it in the middle
    supernovaKick: 0, supernovaLopsided: 0.3, supernovaKnotLight: 0.35,
    // The neutron star is drawn far larger beside its gas than it is, and its lens would be with it: arcs round the ball that
    // no eye would see at the cloud's own scale
    lensingEnabled: false,
    // The flash of the blast's own clock, its light front and its dust are another picture's
    lightPower: 0, echoPower: 0, dustShock: 0, waveRefraction: 0, glarePeak: 0, cameraKick: 0, shakeAmount: 0,
    // What is left: the star of the next clips, its heat held where the engine holds the flash's, since a bluer light over
    // the orange gas reads lilac
    neutronStar: 1.6, neutronSurface: 1.6, neutronHeat: 12000, neutronCaps: 1.4, neutronTurn: 0.3,
    starsBrightness: 1.2, starDensity: 0.3, starsTwinkle: 0, filmGrain: 0.03
  }
})
// The camera comes a little closer while the core gives way, and stands still for the blast: drawing back, it would shrink
// what flies out
meanwhile(() => { to({ cameraZoom: 1.05 * LENS }, FALL); to({ cameraZoom: 1.1 * LENS }, BURST - FALL) })
// The cut into the star: its dark lip, then the shells from the outside in, each lit from the middle; at the fall the
// core goes first and each shell after it
const shells = [[0.645, '#3a1206', '#3a1206'], [0.62, '#ff9a4a', '#a83a12'], [0.46, '#ffd070', '#d0801e'], [0.33, '#fbf0cc', '#c3b27a'], [0.22, '#b4d2f5', '#5a80b8'], [0.12, '#fffaf0', '#ffe3a6']]
const MIDDLE = 0
shot('a giant and its core', () => {
  at(CORE, () => {
    shells.forEach(([share, lit, color], i) => {
      const core = i === shells.length - 1
      const late = (shells.length - 1 - i) * 0.08
      draw({ kind: 'circle', center: { hole: [0, MIDDLE] }, radius: 'r', color, fill: lit, fillTo: color, fillOpacity: 1, width: 0.0004, opacity: 'on', fade: 0, ...(core ? { glow: 0.03 } : {}),
        values: {
          r: s => RADII * share * (1 - (core ? 0.9 : 0.16) * Math.min(1, Math.max(0, (s - (FALL - CORE) - late) / 0.45)) ** 2),
          on: s => Math.min(1, Math.max(0, (s - i * 0.12) / 0.5)) * (1 - smooth((s - (BURST - CORE) + 0.12) / 0.12))
        } }, BURST - CORE + 0.02)
    })
    draw({ kind: 'line', points: [{ hole: [0, MIDDLE - 0.13 * RADII] }, { hole: [0, MIDDLE - 0.72 * RADII] }], color: '#1a1008', width: 0.003, draw: 0.4, fade: 0.3 }, FALL - now() - 0.1)
    caption('железное ядро', FALL - now() - 0.1, { at: { hole: [0, MIDDLE - 0.8 * RADII] }, font: 'unbounded', size: 0.032, weight: 600, color: INK, fade: 0.3, plate: 0.55 })
  })
  at(START, () => { small('звезда-гигант · от 8 масс Солнца', CORE - START + 1.6, { at: [0.5, 0.135], color: WARM, size: 0.038 }) })
  wait(START)
  say('giant')
  until(BURST)
})
shot('the blast', () => {
  meanwhile(() => { for (const [clock, seconds] of CLOCK) to({ blast: clock }, seconds, 'linear') })
  wait(BREAKS)
  meanwhile(() => { drive({ supernovaSize: sizeAt }, END - now()) })
  small('после взрыва: день #{day:0}', END - now() - 0.1, { at: [0.5, 0.135], size: 0.038, color: INK, plate: 'auto', values: { day: s => Math.max(1, days(clockAt(s))) } })
  until(END)
})
