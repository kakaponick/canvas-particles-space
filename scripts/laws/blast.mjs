// The blast of the composite's show (src/lib/composite_show.ts): what its matter front does to the dust. The
// law is the composite's own text, its function cut out by name (cut.mjs) and worked out in Node
// (glsl_run.mjs), so it is held with no graphics card; the uniforms are handed as the renderer sends them
// (particle_renderer.ts). Places are the composite's pixels from the blast, the front's middle and width
// any two; the dust's cloud itself is noise and stands outside the law, which reads the light a unit of it
// gives.
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'
import { sceneOf } from './stand_in.mjs'

// The matter front's middle and its width, pixels from the blast (u_waveRadius, u_waveWidth)
const MIDDLE = 400
const WIDTH = 60
// Matter Lights Dust, Flare Place, Flare Sharpness and Matter Clears Dust at their defaults (their specs')
const DEFAULTS = { shock: 1.2, offset: 0.6, sharpness: 3, sweep: 1 }

// The dust a front that clears `sweep` of it leaves `d` from the blast: all of it ahead of the front, `1 -
// sweep` behind it, a smoothstep across its width between
function leftByLaw (d, sweep) {
  const t = Math.min(Math.max((d - (MIDDLE - WIDTH)) / (2 * WIDTH), 0), 1)
  return 1 - sweep * (1 - t * t * (3 - 2 * t))
}

// The flare as the knobs set it, on dust that is all there: Matter Lights Dust at Flare Place of the front's
// widths outside its middle, falling as exp(-Sharpness x^2) a width x from there
const flareByLaw = (d, { shock, offset, sharpness }) => shock * Math.exp(-sharpness * ((d - MIDDLE) / WIDTH - offset) ** 2)

// A slow matter front on a sheet of dust at depth, as films/dust_echo has it: a star with no hole in the
// frame's middle, a camera that stands still, the echo's glow let go (Echo Stays Lit 0) and the matter at a
// supernova's ejecta's pace, its flare at Flare Place and Flare Sharpness's defaults
const SLOW_FRONT = {
  fieldEnabled: false, blackHoleFormed: 0, lensingFormed: 0, ringFormed: 0, blackHoleX: 0.5, blackHoleY: 0.5,
  cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, cameraBank: 0, starsTwinkle: 0,
  echoPower: 2.5, echoFloor: 0, echoDecay: 0.08, matterSpeed: 0.03, dustShock: 2.4
}
// The sheet 4 radii before the star and 8 behind it
const SLOW_SHEETS = [4, -8]
// The Blast Clock's seconds between the frames read, and the pixels between the places read each way
const SLOW_TICK = 0.1
const SLOW_PIXEL = 12

export default function blast ({ law }, m) {
  // The dust the front leaves (dustLeft) is cut out beside the flare, which reads it, so a flare that did
  // not would still be read, and show the light it gives dust that is gone
  const run = readGlsl(cutFunction(m.webgl_shaders.compositeFragmentShaderSource, 'struckDust', ['d', 'shock', 'dustLeft']).text)
  // The light of a unit of the cloud `d` from the blast where the front strikes it (struckDust), Matter Lights
  // Dust as the renderer sends it (u_dustShockNow), or as the light echo's grain has it there
  const struck = (d, knobs = {}) => {
    const { shock, offset, sharpness, sweep } = { ...DEFAULTS, ...knobs }
    return run({ d, shock }, '', ['struckDust(d, shock)'], {
      u_waveRadius: MIDDLE,
      u_waveWidth: WIDTH,
      u_dustSweep: sweep,
      // Flare Place, the thinness as a rate for exp2 (expRate in particle_renderer.ts), and the tint
      u_dustFlare: [offset, -sharpness * Math.LOG2E, 0.5]
    })[0]
  }
  // The places across the front, from three widths inside its middle to three outside
  const across = Array.from({ length: 61 }, (_, i) => MIDDLE + WIDTH * (i / 10 - 3))

  law('Dust is lit only where it is: the matter front\'s flare (Matter Lights Dust) lights the dust Matter Clears Dust leaves, and none it has wiped out', t => {
    const behind = { offset: -1 }
    t.near('the flare\'s peak a width inside the front\'s middle (Flare Place -1), where Matter Clears Dust 1 has wiped the dust out',
      struck(MIDDLE - WIDTH, behind), 0, 1e-12)
    t.near('the brightest the flare is there anywhere inside the front\'s inner edge',
      Math.max(...across.filter(d => d <= MIDDLE - WIDTH).map(d => struck(d, behind))), 0, 1e-12)
    t.near('the same peak at Matter Clears Dust 0, where the dust stays: Matter Lights Dust itself',
      struck(MIDDLE - WIDTH, { ...behind, sweep: 0 }), DEFAULTS.shock, 1e-9)
    t.near('the same peak at Matter Clears Dust 0.5: half of Matter Lights Dust',
      struck(MIDDLE - WIDTH, { ...behind, sweep: 0.5 }), DEFAULTS.shock / 2, 1e-9)
    t.near('the flare\'s peak at the defaults (Flare Place 0.6), on the 0.896 of the dust left four fifths across the front',
      struck(MIDDLE + DEFAULTS.offset * WIDTH), DEFAULTS.shock * 0.896, 1e-9)
    let widest = 0
    for (const sweep of [0, 0.5, 1]) {
      for (const offset of [-1, 0, 0.6, 1]) {
        for (const d of across) {
          widest = Math.max(widest, Math.abs(struck(d, { sweep, offset }) - flareByLaw(d, { ...DEFAULTS, offset }) * leftByLaw(d, sweep)))
        }
      }
    }
    t.below(`the widest gap between the flare's light and the flare as set times the dust left, over ${3 * 4 * across.length} places at Matter Clears Dust 0, 0.5 and 1 and Flare Place -1 to 1`, widest, 1e-9)
  })

  // The echo's variant (BLAST_ECHO) is drawn while advance says a grain of the frame may be seen lit: the scene
  // run on the stand-in hands the composite the gate and the numbers the variant reads, and the flare is
  // worked out here as the variant works it out, at the grain a pixel's straight ray meets (echoStraight, the
  // closed form of echoGrain with no hole), seen struck while the front's radius is r + (Matter Speed)(tau - r),
  // and as the flat front draws it without the variant, at the pixel's own distance from the blast
  law('A slow matter front is seen striking a sheet at depth by the grain\'s delay for as long as its flare shows on the frame: the echo\'s variant is drawn on every frame where the flare it draws shows, and the frames it is not drawn on give the dust no flare in the blast\'s plane, at Echo Stays Lit 0 on sheets before a star and behind it', SLOW_SHEETS, (t, dustDepth) => {
    const { FADED } = m.blast
    const { echoStraight } = m.blast_echo
    const width = 1920
    const height = 1080
    const { scene, input } = sceneOf(m, { ...SLOW_FRONT, dustDepth, blast: 0 }, { width, height })
    const { dustShockOffset: offset, dustShockSharpness: sharpness, dustSweep: sweep } = input.settings
    // The composite's focal length, half the long side (skyCamera in particle_renderer.ts)
    const focal = Math.max(width, height) / 2
    let offVariant = 0
    let offFlat = 0
    let offFrames = 0
    let lastSeen = 0
    let lastHeld = 0
    let cornerRun = 0
    for (let clock = SLOW_TICK; ; clock += SLOW_TICK) {
      input.settings.blast = clock
      scene.advance(1 / 60, input)
      const c = scene.frame.composite
      const middle = c.waveRadius
      const band = c.waveWidth
      const pace = c.waveRadius / c.lightRadius
      // The flare struckDust draws `d` from the blast at strength `shock`, on the dust the front leaves there
      const flare = (d, shock) => {
        const edge = Math.min(Math.max((d - (middle - band)) / (2 * band), 0), 1)
        const left = 1 - sweep * (1 - edge * edge * (3 - 2 * edge))
        return shock * Math.exp(-sharpness * ((d - middle) / band - offset) ** 2) * left
      }
      let variant = 0
      let flat = 0
      for (let y = SLOW_PIXEL / 2; y < height; y += SLOW_PIXEL) {
        for (let x = SLOW_PIXEL / 2; x < width; x += SLOW_PIXEL) {
          const d = Math.hypot(x - c.centerX, y - c.centerY)
          const [, away, tau] = echoStraight(d / focal, c.echoCamera, c.echoDepth)
          if (away >= 0) {
            const r = away * c.echoUnit
            variant = Math.max(variant, flare((away + pace * (tau - away)) * c.echoUnit, c.dustShock * Math.max(1 - r / c.echoShockReach, 0)))
          }
          flat = Math.max(flat, flare(d, c.dustShockNow))
        }
      }
      // The seconds of the clock the matter takes to run from the blast to the frame's corner
      cornerRun = Math.hypot(Math.max(c.centerX, width - c.centerX), Math.max(c.centerY, height - c.centerY)) / (pace * c.lightSpeed)
      if (variant >= FADED) lastSeen = clock
      if (c.echo === 1) lastHeld = clock
      else {
        offFrames++
        offVariant = Math.max(offVariant, variant)
        offFlat = Math.max(offFlat, flat)
      }
      // Past the matter's reach by a fifth, which the farthest grain's seen radius, (1 + Matter Speed) of its
      // distance, stays short of
      if (middle > 1.2 * c.echoShockReach) break
    }
    t.above('the last second of the Blast Clock the flare shows on the frame, the light\'s ring long gone (the light crosses the frame in under a second)', lastSeen, 5)
    t.above('the frames of the clock the variant is not drawn on, before the matter is past its reach', offFrames, 0)
    t.below('the brightest the variant\'s flare would be on a frame it is not drawn on, of what 8 bits show', offVariant, FADED)
    t.is('the brightest the flat front\'s flare is on a frame the variant is not drawn on', offFlat, 0)
    t.below('the seconds of the clock the variant is held after the flare\'s last frame, under an eighth of the matter\'s run to the frame\'s corner', lastHeld - lastSeen, cornerRun / 8)
  })
}
