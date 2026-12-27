// The light of what has a heat:
// - src/lib/black_body.ts: a black body's colour and brightness in the screen's linear primaries (by sRGB's matrix),
//   against Planck's whole spectrum through the CIE 1931 observer, its three curves the multi-lobe fit of Wyman, Sloan
//   and Shirley (2013, its table 1), within some 1% of the tabulated ones
// - src/lib/shift_light.ts: the brightness every program gives a shifted light, and a black body seen shifted
// - a thin disc's heat (discHeat, DISC_HEAT_GLSL of src/lib/disc_glsl.ts), one text for the traced disc and the field's
//   step: Novikov and Thorne's disc, its closed form against Page and Thorne's integral, and the text cut out of each
//   shader, run in Node against disc_heat.ts
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl } from '../mirrors/glsl_run.mjs'
import { frameOf } from './stand_in.mjs'

// hc / k, m K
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

// A black body through the observer, sRGB's linear primaries; the scale is arbitrary: read only its ratios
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
    // lightLuma's weights have six figures
    t.within('the luminance of a body of a million kelvin', lightLuma(blackBodyLight(MILLION, { source: '', r: 0, g: 0, b: 0 })), 1, 1e-5)
    for (const kelvin of [3000, 4000, 5800, 10000, 30000, 1e5, 1e7]) {
      t.within(`the luminance at ${kelvin} K over a million kelvin's`, luma(engine(kelvin)), luma(planckLight(kelvin)) / million, 0.025)
    }
  })

  law('Far above 100 000 K a black body\'s light goes as its heat, Rayleigh and Jeans\'s tail, and from a million kelvin its colour is one blue white', t => {
    // Rayleigh-Jeans to its next order: Planck's law there is T (1 - x / 2), x = hc / (lambda k T); the x / 2 is 1.2%
    // at a million kelvin in the visible, a thousandth at a hundred million
    const million = luma(engine(MILLION))
    const rayleighJeans = (hot, cold) => hot / cold * (1 - 26000 / (2 * hot)) / (1 - 26000 / (2 * cold))
    t.within('the luminance at a hundred million kelvin over ten million\'s', luma(engine(1e8)) / luma(engine(1e7)), 10, 0.002)
    t.within('at ten million over a million\'s, the next order of Planck\'s law in', luma(engine(1e7)) / million, rayleighJeans(1e7, 1e6), 0.002)
    t.within('at a hundred thousand over a million\'s, the same', luma(engine(1e5)) / million, rayleighJeans(1e5, 1e6), 0.02)
    // The colour tends to Rayleigh and Jeans's: Planck's spectrum moves it 0.006 between a hundred thousand kelvin and
    // ten million, under 0.001 from a million
    const [x, y] = chromaticity(engine(1e7))
    const [ox, oy] = chromaticity(engine(1e6))
    t.near('the colour\'s r share at a million kelvin against ten million', ox, x, 0.001)
    t.near('its g share', oy, y, 0.001)
    t.above('the blue over the red at a million kelvin', engine(MILLION)[2] / engine(MILLION)[0], 3)
  })

  // Every program that draws shifted light reads shiftLight (shift_light.ts), cut out of each here; a heat's colour is
  // heatColor, which the mirror row holds to its twin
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
    t.is('Beaming the step is handed (s_particleBeam), nature\'s', frame.step.particleBeam, 4)
    t.is('Beaming the composite is handed (u_particleBeam)', frame.composite.particleBeam, 4)
    for (const [name, text] of Object.entries(PROGRAMS)) {
      const run = readGlsl(cutFunction(text, 'shiftLight').text)
      for (const g of [0.5, 1, 2]) {
        t.within(`${name}: the light at g = ${g} over g^4`, run({ doublings: Math.log2(g), beam: frame.composite.particleBeam }, '', ['shiftLight(doublings, beam)'])[0] / g ** 4, 1, 1e-12)
      }
    }
    // At Redshift 1 a body at rest: its frequency x g = sqrt(1 - r_s / r), the climb's root, and its light x g^4
    const climbed = readGlsl(cutFunction(step, 'climbedBy').text)
    const { STEP_SLOTS, STEP_VECTOR_COUNT } = m.field_step
    const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
    numbers[STEP_SLOTS.gravityRedshift] = frame.step.gravityRedshift
    numbers[STEP_SLOTS.particleBeam] = frame.step.particleBeam
    t.is('Redshift the step is handed, nature\'s', frame.step.gravityRedshift, 1)
    for (const g of [0.5, 0.9, 1]) {
      const [kept, shifted] = climbed({ climb: g * g }, 'float shifted = 0.0; float kept = climbedBy(climb, shifted);', ['kept', 'shifted'], { u_step: numbers })
      t.within(`the climb's light at g = ${g} over g^4`, kept / g ** 4, 1, 1e-12)
      t.near(`its doublings at g = ${g}`, shifted, Math.log2(g), 1e-12)
    }
    // Disc gas at T (a share of Disc Temperature) seen at g: the step lights it g^4 (T / T_hot)^4, the stroke colours
    // it heatColor(g T) x heatScale, together Planck's at g T, at T_hot unshifted as bright to the eye as Light Energy
    // says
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

  // The orbiting stars and flows drawn as strokes are shifted by the step's own text (starLight and flowLight of
  // line_shaders.ts, which join MOTION_LIGHT_GLSL of step_light.ts), cut from their programs. A star's end carries its
  // motion and climb (orbiters.ts). The camera looks down +z at a hole 1 000 device pixels off, the star at its place,
  // light leaving along -z: a motion u toward the camera is g = gamma + u
  law('The orbiting stars and the flows drawn as strokes take the shift: at the defaults a star\'s light is g^4 of its unshifted light at g = 0.5, 1 and 2, its climb included, and a flow\'s g is the traced disc\'s (discShift) round a hole that does not spin, on its circular orbits and its plunge, either way round', t => {
    const frame = frameOf(m, {})
    t.is('Particle Doppler the stars are handed, nature\'s', frame.step.particleDoppler, 1)
    t.is('Disc Doppler the flows are handed, nature\'s', frame.composite.discDoppler, 1)
    const camera = { u_turnX: [1, 0, 0, 1000], u_turnY: [0, 1, 0, 1000], u_turnZ: [0, 0, 1], u_orbitFrom: [0, 0] }
    const star = readGlsl(cutFunction(m.webgl_shaders.orbitVertexShaderSource, 'starLight').text, CARD)
    const light = [frame.step.particleDoppler, frame.step.gravityRedshift, frame.step.particleBeam, 0]
    for (const g of [0.5, 1, 2]) {
      for (const climbG of [1, 0.8]) {
        const own = g / climbG
        const u = 0.5 * (own - 1 / own)
        const [kept, shifted] = star({ u, well: climbG * climbG },
          'float shifted = 0.0; float kept = starLight(vec4(0.0, 0.0, -u, well), vec3(0.0), vec3(0.0), vec4(0.0), shifted);', ['kept', 'shifted'],
          { ...camera, u_light: light })
        t.within(`a star at g = ${g}, its climb's g ${climbG}: its light over g^4`, kept / g ** 4, 1, 1e-5)
        t.near(`its doublings`, shifted, Math.log2(g), 1e-5)
      }
    }
    // What orbiters.ts hands the orbit program: for a star on the circle of 6 r_s round a still hole, its row's light,
    // unpacked from half floats as the program does, is its u = gamma v as the static observer beside it counts it, 1 /
    // sqrt(2 (r / r_s - 1.5)) c (GM = 0.5), and its climb's doublings 0.5 log2(1 - r_s / r), each to a half float's
    // 2^-11
    const { createOrbiters, createOrbitTuning, createStarBodies, stepOrbiters, STRETCH_FLOATS, STRETCH_FRAME, STRETCH_LIGHT } = m.orbiters
    const orbiters = createOrbiters(m.random.createRandom(1))
    const tuning = { ...createOrbitTuning(m.particle_store.useParticleStore.getState()), orbitSizeSpread: 0, orbitEccentricitySpread: 0, orbitInclination: 0, orbitEscape: Infinity }
    // The bodies the stars read: the main hole alone, of its full mass, taking none
    const bodies = createStarBodies()
    Object.assign(bodies[0], { mass: 1, radius: 1 })
    const fly = seconds => stepOrbiters(orbiters, 1, 4, 0, 1, seconds, m.units.SHADOW_RADII, bodies, [1, 0, 0, 0, 1, 0, 0, 0, 1], 1,
      1, 1, m.particle_simulation.createPaletteSampler([]), null, tuning, [1, 0, 0, 0, 1, 0], 0)
    fly(0)
    orbiters.x[0] = 6
    orbiters.y[0] = orbiters.z[0] = orbiters.vx[0] = orbiters.vz[0] = 0
    // Schwarzschild's circle of 6 r_s by its own clock: u_phi = L / r = 1 / sqrt(2 (r / r_s - 1.5)), GM = 0.5
    orbiters.vy[0] = 1 / Math.sqrt(2 * (6 - 1.5))
    fly(0.01)
    const unpack = slot => {
      const bits = orbiters.rowColors[slot]
      const half = h => { const e = (h >> 10) & 31; const f = h & 1023; return (h & 0x8000 ? -1 : 1) * (e === 0 ? f * 2 ** -24 : (1 + f / 1024) * 2 ** (e - 15)) }
      return [half(bits & 0xffff), half(bits >>> 16)]
    }
    t.is('a stretch\'s light, then its frames', STRETCH_FRAME, STRETCH_LIGHT + 4)
    t.is('a stretch\'s numbers', STRETCH_FLOATS, STRETCH_FRAME + 3)
    t.is('round a hole that does not spin, the frame of its end\'s observer, none', orbiters.rowColors[STRETCH_FRAME + 1] >>> 16 | orbiters.rowColors[STRETCH_FRAME + 2], 0)
    const [ux, uy] = unpack(STRETCH_LIGHT + 2)
    const [uz, climbed] = unpack(STRETCH_LIGHT + 3)
    const r = Math.hypot(orbiters.x[0], orbiters.y[0], orbiters.z[0])
    t.within('the star\'s speed its row hands over, over the circle\'s', Math.hypot(ux, uy, uz) / (1 / Math.sqrt(2 * (r - 1.5))), 1, 1e-3)
    t.within('its climb\'s doublings, over 0.5 log2(1 - r_s / r)', climbed / (0.5 * Math.log2(1 - 1 / r)), 1, 1e-3)
    // A flow in the camera's plane round a hole 1 000 device pixels ahead, 100 device pixels to r_s, the hole 300
    // device pixels below the vanishing point. At a point on the hole's right its light leaves along -z, a little left
    // and up; its orbit runs along +y or -y (Swirl's sign). The traced disc's g for that photon is discShift with ell =
    // r n_phi / sqrt(1 - 2 / r), its angular momentum about the orbit's axis, and p_r = n_r / (1 - 2 / r), in M
    const flowText = m.webgl_shaders.flowVertexShaderSource
    const flow = readGlsl(cutFunction(flowText, 'flowLight').text, CARD)
    const discText = m.webgl_shaders.compositeDiscFragmentShaderSource
    const disc = readGlsl(cutFunction(discText, 'discShift').text)
    const unit = 100
    for (const sense of [1, -1]) {
      for (const rs of [1.6, 2.5, 3.5, 6, 20]) {
        const x = rs * unit
        const [kept, shifted] = flow({ x, sense },
          'float shifted = 0.0; float kept = flowLight(vec3(x, 0.0, 0.0), vec3(0.0, sense, 0.0), vec4(0.0), shifted);', ['kept', 'shifted'], {
            u_turnX: [1, 0, 0, 1000], u_turnY: [0, 1, 0, 1000], u_turnZ: [0, 0, 1, 1], u_flowFrom: [0, 300],
            u_shift: [unit, frame.composite.discDoppler, 0, 0], u_heat: [0, 0, 0, frame.composite.particleBeam]
          })
        const r = 2 * rs
        const toEye = [-x, -300, -1000].map(c => c / Math.hypot(x, 300, 1000))
        const nPhi = toEye[1] * sense
        const lawG = disc({ r, ell: r * nPhi / Math.sqrt(1 - 2 / r), pr: toEye[0] / (1 - 2 / r) }, '', ['discShift(r, ell, pr, 0.0, sqrt(6.0))'])[0]
        t.within(`a flow's g at ${rs} r_s, Swirl ${sense > 0 ? 'positive' : 'negative'}, over the traced disc's`, 2 ** shifted / lawG, 1, 2e-5)
        t.within(`its light over g^4`, kept / lawG ** 4, 1, 1e-4)
      }
    }
  })

  // Novikov and Thorne's disc (disc_heat.ts): Page and Thorne's closed-form flux (eq. 15n) against its integral (eq.
  // 15a), F ~ f / r, f = -Omega' / (E - Omega L)^2 x the integral from the ISCO of (E - Omega L) L' dr, over Kerr's
  // circular equatorial orbits (Bardeen, Press and Teukolsky 1972), in M; rates by differences, the integral by
  // Simpson's rule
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
      // No torque at the inner edge, so the flux starts from 0 as (r - r_in)^2: 1e-4 of r_in out it is the integral's
      // within 1e-7 of its top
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
    // discHeat (DISC_HEAT_GLSL) cut out of each shader and called as that shader calls it: the traced disc with a
    // distance in r_s, the step with a distance beside a shadow's radius in pixels, both with the disc's inner edge and
    // hottest flux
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

  // One unit for every face that counts a black body's light: a body of 5800 K is 1 to the eye. What a face then makes of
  // the light's ratio is its own exposure: a neighbour's the fourth root, a supernova's the root, a system's star all of
  // it. Each is cut from its own shader; a system's star is read where its surface is as hot as its light says, at a cosine
  // of 2/3 from the zenith, with no detail and no shift
  law('A face of 5800 K reads 1 in every shader that counts a black body\'s light against one, a neighbour\'s, a supernova\'s and a system star\'s, and at another heat its own exposure of Planck\'s ratio', t => {
    const { starShine } = m.system_light
    const into = { source: '', r: 0, g: 0, b: 0 }
    const hot = source => {
      const run = readGlsl(cutFunction(source, 'hotLight', ['kelvin']).text)
      return kelvin => luma(run({ kelvin }, 'vec3 light = hotLight(kelvin);', ['light.r', 'light.g', 'light.b']))
    }
    const face = readGlsl(cutFunction(m.system_shaders.systemBodyFragmentShaderSource, 'starFace').text)
    const faces = [
      ['a neighbour\'s (donor_glsl.ts)', hot(m.donor_glsl.donorFragment), 0.25],
      ['a supernova\'s (supernova_glsl.ts)', hot(m.supernova_glsl.supernovaMarchFragment), 0.5],
      ['a system star\'s (system_shaders.ts)', kelvin => luma(face({ up: 2 / 3 }, 'vec3 light = starFace(vec3(0.0, 0.0, 1.0), up, 0.01, 0.0);', ['light.r', 'light.g', 'light.b'],
        { u_bodyGround: [1, 1, 1, kelvin], u_bodyLook: [0, 0, 4, 0] })), 1],
      ['what a system\'s worlds are lit by (starShine, system_light.ts)', kelvin => starShine(kelvin, into), 1]
    ]
    const white = luma(planckLight(5800))
    for (const [name, light, power] of faces) {
      t.near(`${name}, at 5800 K`, light(5800), 1, 1e-4)
      // (each of the two lights is within 2.5% of Planck's, their ratio within twice that, and its root within that share)
      for (const kelvin of [3200, 12000]) {
        t.within(`${name}, at ${kelvin} K, over Planck's ratio there to the power ${power}`, light(kelvin) / (luma(planckLight(kelvin)) / white) ** power, 1, 0.05 * power)
      }
    }
  })
}
