// The blast of the composite's show (src/lib/composite_show.ts): what its matter front does to the dust. The
// law is the composite's own text, its function cut out by name (cut.mjs) and worked out in Node
// (glsl_run.mjs), so it is held with no graphics card; the uniforms are handed as the renderer sends them
// (particle_renderer.ts). Places are the composite's pixels from the blast, the front's middle and width
// any two; the dust's cloud itself is noise and stands outside the law, which reads the light a unit of it
// gives.
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'

// The matter front's middle and its width, pixels from the blast (u_waveRadius, u_waveWidth)
const MIDDLE = 400
const WIDTH = 60
// Matter Lights Dust, Flare Place, Flare Sharpness and Matter Clears Dust at their defaults (particle_store.ts)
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

export default function blast ({ law }, m) {
  // The dust the front leaves (dustLeft) is cut out beside the flare, which reads it, so a flare that did
  // not would still be read, and show the light it gives dust that is gone
  const run = readGlsl(cutFunction(m.webgl_shaders.compositeFragmentShaderSource, 'struckDust', ['d', 'shock', 'dustLeft']).text)
  // The light of a unit of the cloud `d` from the blast where the front strikes it (struckDust), Matter Lights
  // Dust as the renderer sends it (u_dustShock), or as the light echo's grain has it there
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
}
