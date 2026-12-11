// The light of what has a heat (src/lib/black_body.ts): a black body's colour and brightness in the screen's
// primaries, held against Planck's whole spectrum seen through the CIE 1931 observer. The observer's three
// curves are the multi-lobe fit of Wyman, Sloan and Shirley (2013, its table 1), within some 1% of the
// tabulated ones, and sRGB's matrix carries them to the screen's linear primaries. And one shift of light
// (src/lib/shift_light.ts): the brightness every program gives a shifted light, and a black body seen shifted.
// A thin disc's heat (discHeat, DISC_HEAT_GLSL of src/lib/disc_glsl.ts), the one text the traced disc and the
// field's step both run, is held against the law it is written for, cut out of each shader and run in Node.
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'
import { frameOf } from './stand_in.mjs'

// Planck's second radiation constant, hc / k, in metre kelvins
const C2 = 1.4387769e-2

// The CIE 1931 2-degree observer, from 360 to 830 nm
const lobe = (nm, middle, below, above) => {
  const t = (nm - middle) / (nm < middle ? below : above)
  return Math.exp(-0.5 * t * t)
}
const observer = nm => [
  1.056 * lobe(nm, 599.8, 37.9, 31.0) + 0.362 * lobe(nm, 442.0, 16.0, 26.7) - 0.065 * lobe(nm, 501.1, 20.4, 26.2),
  0.821 * lobe(nm, 568.8, 46.9, 40.5) + 0.286 * lobe(nm, 530.9, 16.3, 31.1),
  1.217 * lobe(nm, 437.0, 11.8, 36.0) + 0.681 * lobe(nm, 459.0, 26.0, 13.8)
]

// A black body at `kelvin` through the observer, a nanometre at a time, in sRGB's linear primaries: its scale
// is its own, so only ratios of it are read
function planckLight (kelvin) {
  let X = 0
  let Y = 0
  let Z = 0
  for (let nm = 360; nm <= 830; nm++) {
    const metres = nm * 1e-9
    const spectrum = 1 / (metres ** 5 * Math.expm1(C2 / (metres * kelvin)))
    const [x, y, z] = observer(nm)
    X += spectrum * x
    Y += spectrum * y
    Z += spectrum * z
  }
  return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z]
}

export default function heat ({ law }, m) {
  const { blackBodyLight, lightLuma, LUMA } = m.black_body
  const engine = kelvin => {
    const color = blackBodyLight(kelvin, { source: '', r: 0, g: 0, b: 0 })
    return [color.r, color.g, color.b]
  }
  const luma = c => LUMA[0] * c[0] + LUMA[1] * c[1] + LUMA[2] * c[2]
  const chromaticity = c => [c[0] / (c[0] + c[1] + c[2]), c[1] / (c[0] + c[1] + c[2])]
  const MILLION = 1e6

  law('A black body\'s colour is Planck\'s spectrum\'s through the eye, within 0.005 of its chromaticity from 3000 K to 10 million', t => {
    for (const kelvin of [3000, 4000, 5800, 6500, 10000, 30000, 1e5, 1e6, 1e7]) {
      const [x, y] = chromaticity(engine(kelvin))
      const [lawX, lawY] = chromaticity(planckLight(kelvin))
      t.near(`r / (r + g + b) of the screen's primaries at ${kelvin} K`, x, lawX, 0.005)
      t.near(`g / (r + g + b) at ${kelvin} K`, y, lawY, 0.005)
    }
  })

  law('A black body\'s brightness goes as Planck\'s spectrum\'s through the eye, within 2.5% from 3000 K to 10 million, a million kelvin\'s 1', t => {
    const million = luma(planckLight(MILLION))
    // To the six figures its weights are written to
    t.within('the luminance of a body of a million kelvin', lightLuma(blackBodyLight(MILLION, { source: '', r: 0, g: 0, b: 0 })), 1, 1e-5)
    for (const kelvin of [3000, 4000, 5800, 10000, 30000, 1e5, 1e7]) {
      t.within(`the luminance at ${kelvin} K over a million kelvin's`, luma(engine(kelvin)), luma(planckLight(kelvin)) / million, 0.025)
    }
  })

  law('Far above 100 000 K a black body\'s light goes as its heat, Rayleigh and Jeans\'s tail, and from a million kelvin its colour is one blue white', t => {
    // Planck's law there is the heat times 1 - x / 2, x = hc / (lambda k T): the light goes as the heat to
    // that order, which is 1.2% at a million kelvin in the visible and a thousandth at a hundred million
    const million = luma(engine(MILLION))
    const rayleighJeans = (hot, cold) => hot / cold * (1 - 26000 / (2 * hot)) / (1 - 26000 / (2 * cold))
    t.within('the luminance at a hundred million kelvin over ten million\'s', luma(engine(1e8)) / luma(engine(1e7)), 10, 0.002)
    t.within('at ten million over a million\'s, the next order of Planck\'s law in', luma(engine(1e7)) / million, rayleighJeans(1e7, 1e6), 0.002)
    t.within('at a hundred thousand over a million\'s, the same', luma(engine(1e5)) / million, rayleighJeans(1e5, 1e6), 0.02)
    // Its colour comes to Rayleigh and Jeans's: Planck's spectrum moves it 0.006 from a hundred thousand
    // kelvin to ten million, and less than a thousandth from a million
    const [x, y] = chromaticity(engine(1e7))
    const [ox, oy] = chromaticity(engine(1e6))
    t.near('the colour\'s r share at a million kelvin against ten million', ox, x, 0.001)
    t.near('its g share', oy, y, 0.001)
    t.above('the blue over the red at a million kelvin', engine(MILLION)[2] / engine(MILLION)[0], 3)
  })

  // One shift of light (shift_light.ts): every program that draws shifted light reads shiftLight, cut out of
  // each here; the colour of what has a heat is heatColor, which the mirror row holds to its twin
  const { heatColor, heatScale } = m.shift_light
  const step = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
  const PROGRAMS = {
    'the step': step,
    'the stroke': m.webgl_shaders.particleVertexShaderSource,
    'the composite': m.webgl_shaders.compositeFragmentShaderSource,
    'the composite with the traced disc': m.webgl_shaders.compositeDiscFragmentShaderSource,
    'the composite with the neutron star': m.webgl_shaders.compositeStarFragmentShaderSource
  }

  law('One shift of light: at the defaults every shifted light\'s brightness is g^4 at g = 0.5, 1 and 2, and a disc\'s gas is Planck\'s at g T', t => {
    const frame = frameOf(m, {})
    t.is('Beaming the step is handed (s_beam), nature\'s', frame.step.beam, 4)
    t.is('Beaming the composite is handed (u_beam)', frame.composite.beam, 4)
    for (const [name, text] of Object.entries(PROGRAMS)) {
      const run = readGlsl(cutFunction(text, 'shiftLight').text)
      for (const g of [0.5, 1, 2]) {
        t.within(`${name}: the light at g = ${g} over g^4`, run({ doublings: Math.log2(g), beam: frame.composite.beam }, '', ['shiftLight(doublings, beam)'])[0] / g ** 4, 1, 1e-12)
      }
    }
    // What the composite adds in the screen's numbers (the rings, the Horizon Grid, the traced disc's flows) it
    // shifts by shiftScreen, whose light, the number to the screen's gamma, is g^4
    const { SCREEN_GAMMA } = m.shift_light
    for (const name of ['the composite', 'the composite with the traced disc']) {
      const run = readGlsl(cutFunction(PROGRAMS[name], 'shiftScreen').text)
      for (const g of [0.5, 1, 2]) {
        const kept = run({ doublings: Math.log2(g), beam: frame.composite.beam }, '', ['shiftScreen(doublings, beam)'])[0]
        t.within(`${name}: the light a number of the screen stands for at g = ${g}, over g^4`, kept ** SCREEN_GAMMA / g ** 4, 1, 1e-12)
      }
    }
    // The climb out of the well: at Redshift 1 light from a body at rest is g = sqrt(1 - r_s / r) times redder,
    // the climb's root, and keeps g^4 of its light
    const climbed = readGlsl(cutFunction(step, 'climbedBy').text)
    const { STEP_SLOTS, STEP_VECTOR_COUNT } = m.field_step
    const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
    numbers[STEP_SLOTS.redshift] = frame.step.redshift
    numbers[STEP_SLOTS.beam] = frame.step.beam
    t.is('Redshift the step is handed, nature\'s', frame.step.redshift, 1)
    for (const g of [0.5, 0.9, 1]) {
      const [kept, shifted] = climbed({ climb: g * g }, 'float shifted = 0.0; float kept = climbedBy(climb, shifted);', ['kept', 'shifted'], { u_step: numbers })
      t.within(`the climb's light at g = ${g} over g^4`, kept / g ** 4, 1, 1e-12)
      t.near(`its doublings at g = ${g}`, shifted, Math.log2(g), 1e-12)
    }
    // A disc's gas at T, a share of Disc Temperature, seen at g: the step lights it by g^4 and (T / T_hot)^4, the
    // stroke colours it heatColor(g T) times heatScale, and the two make Planck's at g T, as bright to the eye at
    // T_hot unshifted as Light Energy says
    const hottest = frame.step.discKelvin
    const scratch = { source: '', r: 0, g: 0, b: 0 }
    const scale = heatScale(hottest, scratch)
    t.within('the stroke\'s heat scale as the frame hands it', frame.heatScale, scale, 1e-12)
    const unit = lightLuma(blackBodyLight(hottest, { source: '', r: 0, g: 0, b: 0 }))
    for (const share of [1, 0.5, 0.2]) {
      for (const g of [0.5, 1, 2]) {
        const seen = heatColor(g * share * hottest, { source: '', r: 0, g: 0, b: 0 })
        const lit = g ** 4 * share ** 4 * scale
        const planck = blackBodyLight(g * share * hottest, { source: '', r: 0, g: 0, b: 0 })
        for (const channel of ['r', 'g', 'b']) {
          t.within(`${channel} of gas at ${share} of ${hottest} K seen at g = ${g}, against Planck's at g T over T_hot's luminance`, seen[channel] * lit, planck[channel] / unit, 1e-9)
        }
      }
    }
    t.within('the luminance of gas at the hottest ring, unshifted', lightLuma(heatColor(hottest, scratch)) * scale, 1, 1e-12)
  })

  law('A thin disc\'s heat, one text for the traced disc and the field\'s step, is T ~ r^(-3/4) (1 - sqrt(r_in / r))^(1/4) in doublings of its hottest, at 49/36 of the inner edge, and that hottest inside it', t => {
    // The one text of discHeat (DISC_HEAT_GLSL), cut out of each shader that carries it and called as its caller
    // calls it: the traced disc with a distance in Schwarzschild radii and its last stable orbit, the step with a
    // distance beside a shadow's radius in pixels and the disc's inner edge, round a spin nearer than 3
    const composite = readGlsl(cutFunction(m.webgl_shaders.compositeDiscFragmentShaderSource, 'discHeat', ['SHADOW_RADII', 'LAST_ORBIT']).text)
    const step = readGlsl(cutFunction(m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL), 'discHeat').text)
    const { SHADOW_RADII, LAST_ORBIT } = m.units
    const shape = x => Math.pow(x, -0.75) * Math.pow(1 - 1 / Math.sqrt(x), 0.25)
    const doublings = (r, last) => Math.log2(shape(Math.max(r / last, 49 / 36)) / shape(49 / 36))
    // The hottest is written to five figures, 0.48787 of the law's scale: what that rounding leaves, in doublings
    const FIGURES = 2e-5
    for (const r of [1.2, 3, 4.0833, 4.5, 6, 10, 30, 100, 1000]) {
      t.near(`the traced disc's at ${r} r_s`, composite({ r }, '', ['discHeat(r, SHADOW_RADII, LAST_ORBIT)'])[0], doublings(r, LAST_ORBIT), FIGURES)
      for (const last of [LAST_ORBIT, 1.2]) {
        const shadow = 36
        t.near(`the step's at ${r} r_s, the inner edge ${last} r_s out`, step({ dist: r * shadow / SHADOW_RADII, shadow, last }, '', ['discHeat(dist, shadow, last)'])[0], doublings(r, last), FIGURES)
      }
    }
  })
}
