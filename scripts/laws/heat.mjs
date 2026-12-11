// The light of what has a heat (src/lib/black_body.ts): a black body's colour and brightness in the screen's
// primaries, held against Planck's whole spectrum seen through the CIE 1931 observer. The observer's three
// curves are the multi-lobe fit of Wyman, Sloan and Shirley (2013, its table 1), within some 1% of the
// tabulated ones, and sRGB's matrix carries them to the screen's linear primaries. And one shift of light
// (src/lib/shift_light.ts): the brightness every program gives a shifted light, and a black body seen shifted.
// A thin disc's heat (discHeat, DISC_HEAT_GLSL of src/lib/disc_glsl.ts), the one text the traced disc and the
// field's step both run: Novikov and Thorne's disc, its closed form held against Page and Thorne's integral,
// and the text cut out of each shader and run in Node against disc_heat.ts.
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

  // Novikov and Thorne's disc (disc_heat.ts): Page and Thorne's flux in closed form (their eq. 15n) against the
  // integral it is worked from (eq. 15a), f = -Omega' / (E - Omega L)^2 times the integral from the last stable
  // orbit of (E - Omega L) L' dr, F ~ f / r, over Kerr's circular orbits in the equator (Bardeen, Press and
  // Teukolsky 1972), in M, its rates by differences and its integral by Simpson's rule
  const { discFlux, discHeat: heatOf, discHeatPeak, discSpin } = m.disc_heat
  const { lastOrbit } = m.kerr_orbit
  const circle = (r, a) => {
    const x = Math.sqrt(r)
    const free = Math.sqrt(r * x - 3 * x + 2 * a)
    const root = Math.pow(r, 0.75)
    return { omega: 1 / (r * x + a), energy: (r * x - 2 * x + a) / (root * free), turn: (r * r - 2 * a * x + a * a) / (root * free) }
  }
  const rate = (r, a, key) => (circle(r * (1 + 1e-6), a)[key] - circle(r * (1 - 1e-6), a)[key]) / (2e-6 * r)
  const kept = (r, a) => {
    const c = circle(r, a)
    return (c.energy - c.omega * c.turn) * rate(r, a, 'turn')
  }
  const integralFlux = (r, a, edge) => {
    if (r <= edge) return 0
    const steps = 4000
    const h = (r - edge) / steps
    let sum = kept(edge, a) + kept(r, a)
    for (let k = 1; k < steps; k++) sum += (k % 2 === 1 ? 4 : 2) * kept(edge + k * h, a)
    const c = circle(r, a)
    return -rate(r, a, 'omega') / (c.energy - c.omega * c.turn) ** 2 * sum * h / 3 / r
  }
  // The top of a flux between the edge and four times it, by golden sections
  const top = (flux, edge) => {
    const gold = 0.5 * (Math.sqrt(5) - 1)
    let low = edge
    let high = 4 * edge
    while (high - low > 1e-7 * edge) {
      const left = high - gold * (high - low)
      const right = low + gold * (high - low)
      if (flux(left) < flux(right)) low = left
      else high = right
    }
    return 0.5 * (low + high)
  }
  law('A thin disc\'s heat is Novikov and Thorne\'s: Page and Thorne\'s flux in closed form is their integral within 1e-5 of its top at spins 0, 0.5, 0.9 and 0.998 with the disc and 0.9 against it, 0 at the last stable orbit, at its most where the integral has it within 1% (9.55 M round no spin)', t => {
    for (const [spin, sense] of [[0, 1], [0.5, 1], [0.9, 1], [0.998, 1], [0.9, -1]]) {
      const last = lastOrbit(spin, sense)
      const edge = 2 * last
      const a = discSpin(last)
      t.near(`the equator's spin with the inner edge of spin ${spin} going ${sense > 0 ? 'with' : 'against'} it`, a, spin * sense, 1e-9)
      const closed = r => discFlux(Math.sqrt(r), a, Math.sqrt(edge))
      const integral = r => integralFlux(r, a, edge)
      const closedTop = top(closed, edge)
      const integralTop = top(integral, edge)
      t.within(`where the flux is at its most, spin ${spin * sense}, in M`, closedTop, integralTop, 0.01)
      if (spin === 0) t.within('where it is at its most round no spin, in M', closedTop, 9.55, 0.01)
      t.is(`the closed form's flux at the last stable orbit, spin ${spin * sense}`, closed(edge), 0)
      // Gas let go at the edge passes no torque on, so the flux starts from 0 as (r - r_in)^2: a ten-thousandth
      // of the edge's radius out it is the integral's within a ten-millionth of its top
      t.near(`a ten-thousandth of the edge's radius out, as a share of its top, spin ${spin * sense}`, closed(edge * 1.0001) / closed(closedTop), integral(edge * 1.0001) / integral(integralTop), 1e-7)
      const peakClosed = closed(closedTop)
      const peakIntegral = integral(integralTop)
      for (const share of [1.001, 1.01, 1.1, 1.36, 2, 4, 10, 40]) {
        const r = share * edge
        t.near(`the flux at ${share} of the edge as a share of its top, spin ${spin * sense}`, closed(r) / peakClosed, integral(r) / peakIntegral, 1e-5)
      }
    }
  })

  law('A disc\'s heat, one text for the traced disc and the field\'s step, is the fourth root of that flux in doublings of its hottest ring, the coldest the floor, as disc_heat.ts gives it', t => {
    // The one text of discHeat (DISC_HEAT_GLSL), cut out of each shader that carries it and called as its caller
    // calls it: the traced disc with a distance in Schwarzschild radii, the step with a distance beside a
    // shadow's radius in pixels, each with the disc's inner edge and its hottest flux
    const composite = readGlsl(cutFunction(m.webgl_shaders.compositeDiscFragmentShaderSource, 'discHeat', ['SHADOW_RADII']).text)
    const step = readGlsl(cutFunction(m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL), 'discHeat').text)
    const { SHADOW_RADII } = m.units
    const { DISC_COLD } = m.disc_heat
    for (const last of [3, lastOrbit(0.9, 1), lastOrbit(0.998, 1), lastOrbit(0.9, -1)]) {
      const peak = discHeatPeak(last)
      const x0 = Math.sqrt(2 * last)
      const a = discSpin(last)
      const hottest = top(r => discFlux(Math.sqrt(r), a, x0), 2 * last)
      t.near(`the hottest ring's heat, the inner edge ${last.toFixed(4)} r_s out`, heatOf(hottest / 2, last, peak), 0, 1e-9)
      for (const r of [0.5 * last, 0.999 * last, 1.01 * last, 1.2 * last, 2 * last, 10, 100, 1000]) {
        const law = r <= last ? DISC_COLD : Math.max(0.25 * Math.log2(discFlux(Math.sqrt(2 * r), a, x0) / discFlux(Math.sqrt(hottest), a, x0)), DISC_COLD)
        t.near(`the traced disc's at ${r.toFixed(3)} r_s, the inner edge ${last.toFixed(4)} out`, composite({ r, last, peak }, '', ['discHeat(r, SHADOW_RADII, last, peak)'])[0], law, 1e-6)
        const shadow = 36
        t.near(`the step's at ${r.toFixed(3)} r_s`, step({ dist: r * shadow / SHADOW_RADII, shadow, last, peak }, '', ['discHeat(dist, shadow, last, peak)'])[0], law, 1e-6)
      }
    }
  })
}
