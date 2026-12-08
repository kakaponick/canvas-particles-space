// The mirrors: each law the scene writes twice, in GLSL for the graphics card and again in TypeScript or
// in a second shader, with the inputs both sides are run on and how far apart they may come out.
// `pnpm test` runs them in Node (scripts/laws/mirrors.mjs, the GLSL read by glsl_run.mjs), and
// `node scripts/lab.mjs mirrors` on the card.
//
// A row:
//   name       what the checks call it
//   law        what the two sides both say, in a line
//   sides      two of them: glsl(shader, function, { run, gives, uniforms }) or ts(module, function, run)
//   inputs     the cases, each an object of named numbers; both sides get them rounded to a float
//   tolerance  how far apart the sides may be on a card, in the measure below, with what sets it
//   said       how far apart in doubles, for a row whose GLSL side reads a table (below); SAID otherwise
//   waits      the package of docs/physics_plan.md that repairs a row a card does not hold today
//
// A GLSL side names a function, never a line: it is cut out of the text the driver is given (shaderTexts)
// with all it reads (cut.mjs), its inputs floats of the row's names. `run` is the GLSL that calls it and
// `gives` the float expressions read back; a TypeScript side returns the same numbers in the same order.
// A uniform the function reads is `uniforms(input)`'s, by name, for each input: its numbers, or for a
// sampler a table (glsl_run.mjs), sent as the renderer sends it. Two numbers a and b are
// |a - b| / max(1, |b|) apart (apart, below): their difference where they are small, their difference as
// a share of b where they are large.
//
// A row is held twice. In doubles the two texts say one thing to a millionth (SAID): the last digits of a
// constant written out in a shader. A function that reads a table between its points says what the
// points say, and its twin is then the law the table is made of, held to the table's own reach (`said`).
// On a card they part further, and `tolerance` is what a card's rounding does not trip and a constant
// changed on one side does: a card works in 32-bit floats, and under Direct3D its asin, acos and atan are
// short polynomials good to four digits, so that asin(0) comes back 0.0000675. A row a card does not hold
// within such a tolerance is a finding: it gets `waits`, and its tolerance stays what the law should hold
// to, with no input left out to pass it.
//
// The rows are a function of the scene's modules (`m.<module>.<its export>`, as the laws of scripts/laws/
// take them), so this file imports nothing of src/ and runs in Node and in a page alike.
import { table } from './glsl_run.mjs'

// How far apart the two texts of any row may be in doubles
export const SAID = 1e-6

export const apart = (a, b) => (Number.isFinite(a) && Number.isFinite(b) ? Math.abs(a - b) / Math.max(1, Math.abs(b)) : a === b ? 0 : Infinity)

// The texts a GLSL side is cut out of, as the driver gets them
export const shaderTexts = m => ({
  composite: m.webgl_shaders.compositeFragmentShaderSource,
  'composite with the traced disc': m.webgl_shaders.compositeDiscFragmentShaderSource,
  step: m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL),
  sheet: m.webgl_shaders.gridVertexShaderSource
})

const glsl = (shader, name, { run = '', gives, uniforms }) => ({ glsl: true, of: shader, function: name, run, gives, uniforms })
const ts = (module, name, run) => ({ of: module, function: name, run })

// Every way of taking one value of each list: { a: [1, 2], b: [3] } gives { a: 1, b: 3 } and { a: 2, b: 3 }
function each (lists) {
  let cases = [{}]
  for (const [name, values] of Object.entries(lists)) {
    cases = cases.flatMap(one => values.map(value => ({ ...one, [name]: value })))
  }
  return cases
}

// Distances from a well as shares of its throat: inside it, on its edge, and out to a thousand
const AWAY = [0.5, 1, 1.001, 1.01, 1.1, 1.5, 2, 3, 5, 10, 30, 100, 1000]

export function mirrorRows (m) {
  const { DISC_CROSSINGS, discRadius, discRay } = m.disc_trace
  const { kerrRayFrom } = m.kerr_trace
  const { shadowAngle, traceSweep } = m.lens_trace
  const { dent, sheetSlow, sheetSpace } = m.space_grid
  const { SHADOW_RADII } = m.units
  const { RAY_IMAGE_SIDE, rayImageTable, rayImpact, surfaceDepth, surfaceEdge } = m.ray_image
  // Ray Image's table as the renderer sends it (sendRayImage): one number a point, as half floats
  let rayTableMade = null
  const rayTable = () => (rayTableMade ??= table(RAY_IMAGE_SIDE, RAY_IMAGE_SIDE, rayImageTable(), { half: true }))

  // Rays past a spinning hole: three spins, the camera near the axis, off it and in the equator, from 10 to
  // 1000 Schwarzschild radii away, each pixel by its angle from the hole and round it. The angles from the
  // hole are shares of the shadow a hole without spin would have: a quarter (inside every shadow), then from
  // 1.6 up, clear of the widest a spinning hole's shadow reaches (1.35 on the side that turns away: on the
  // shadow's edge itself the ray's roots lose their digits, as kerr_glsl.ts says), and three that face away
  const kerrRays = []
  for (const { spin, incl, u } of each({ spin: [0.3, 0.9, 0.998], incl: [0.3, 1, Math.PI / 2], u: [0.1, 0.02, 0.001] })) {
    const shadow = shadowAngle(u)
    for (const psi of [0.25 * shadow, 1.6 * shadow, 2.2 * shadow, 4 * shadow, 1.3, 1.9, 2.6]) {
      for (let turn = 0; turn < 8; turn++) {
        const chi = 0.3 + turn * Math.PI / 4
        kerrRays.push({
          sinPsi: Math.sin(psi), cosPsi: Math.cos(psi), sinChi: Math.sin(chi), cosChi: Math.cos(chi),
          spin, cosIncl: Math.cos(incl), sinIncl: Math.sin(incl), u
        })
      }
    }
  }

  // Rays past a hole that does not spin, for cameras 1 / u Schwarzschild radii away, by their angle from
  // the hole: shares of its shadow from 2% outside it (inside, the shadow covers the ray and the sweep is
  // taken at its edge, where it has no end) to thirty, which is as far as a frame reaches; angles across
  // the sky; square to the hole on either side; and facing away
  const sweptRays = cameras => {
    const rays = []
    for (const u of cameras) {
      const shadow = shadowAngle(u)
      const byShadow = [1.02, 1.1, 1.5, 3, 10, 30].map(share => share * shadow).filter(theta => theta < 1.5)
      const across = [0.2, 0.5, 0.8, 1.2].filter(theta => theta > 1.02 * shadow)
      for (const theta of [...byShadow, ...across, 1.56, 1.58, 1.8, 2.2, 2.6, 3]) rays.push({ theta, u })
    }
    return rays
  }
  const sweepSides = [
    glsl('composite', 'traceSweep', { gives: ['traceSweep(theta, u)'] }),
    ts('lens_trace.ts', 'traceSweep', ({ theta, u }) => [traceSweep(theta, u)])
  ]

  // A crossing of the equator is settled when two thousandths of a radian either way leave it there or
  // gone: at the end of a ray's sweep and at the horizon the two sides may round to either
  const discSettled = ({ slope, u, phi0 }) => {
    const ray = discRay(slope, u)
    for (let i = 0; i < DISC_CROSSINGS; i++) {
      const phi = phi0 + i * Math.PI
      const there = discRadius(ray, phi) > 0
      if (discRadius(ray, phi - 0.002) > 0 !== there || discRadius(ray, phi + 0.002) > 0 !== there) return false
    }
    return true
  }

  return [
    {
      name: 'kerrRay',
      law: 'where a ray past a spinning hole came from, and whether it came out of the hole',
      // The composite calls kerrRayFrom, which takes the angles as sines and cosines; kerrRay is its door
      sides: [
        glsl('composite', 'kerrRayFrom', {
          run: 'vec3 from; bool escaped = kerrRayFrom(vec2(sinPsi, cosPsi), vec2(sinChi, cosChi), vec4(spin, cosIncl, sinIncl, u), from);',
          gives: ['escaped ? from.x : 0.0', 'escaped ? from.y : 0.0', 'escaped ? from.z : 0.0', 'escaped ? 1.0 : 0.0']
        }),
        ts('kerr_trace.ts', 'kerrRayFrom', ({ sinPsi, cosPsi, sinChi, cosChi, spin, cosIncl, sinIncl, u }) => {
          const from = [0, 0, 0]
          return kerrRayFrom(sinPsi, cosPsi, sinChi, cosChi, spin, cosIncl, sinIncl, u, from) ? [...from, 1] : [0, 0, 0, 0]
        })
      ],
      inputs: kerrRays,
      // A direction's parts: the ray takes none of the card's own arcsines, and floats alone part the sides
      tolerance: 0.00001
    },
    {
      name: 'discRadii',
      law: 'how far from the hole a ray crosses the equator, at its first three crossings',
      // 1 / the radius, which is what the orbit's equation gives, and 0 where the ray is no longer there
      sides: [
        glsl('composite with the traced disc', 'discRadii', {
          run: 'float impact; vec3 there; vec3 radii = discRadii(slope, u, phi0, impact, there);',
          gives: ['there.x / radii.x', 'there.y / radii.y', 'there.z / radii.z', 'there.x', 'there.y', 'there.z']
        }),
        ts('disc_trace.ts', 'discRay, discRadius', ({ slope, u, phi0 }) => {
          const ray = discRay(slope, u)
          const radii = Array.from({ length: DISC_CROSSINGS }, (_, i) => discRadius(ray, phi0 + i * Math.PI))
          return [...radii.map(radius => (radius > 0 ? 1 / radius : 0)), ...radii.map(radius => (radius > 0 ? 1 : 0))]
        })
      ],
      inputs: each({ slope: [0.01, 0.03, 0.08, 0.12, 0.2, 0.35, 0.6, 0.9, 1.1, 1.6, 3, 8], u: [0.5, 0.2, 0.1, 0.03, 0.003], phi0: [0.2, 0.9, 1.6, 2.4, 3.1] }).filter(discSettled),
      // In 1 / Schwarzschild radii: the card's arcsine in the ray's roots. At the disc's edge, 15 radii
      // out, a gap of 0.00004 is a hundredth of a radius, a twentieth of a texel of its map
      tolerance: 0.0002
    },
    {
      name: 'traceSweep',
      law: 'how far round a hole that does not spin a ray travels before it is off to infinity',
      sides: sweepSides,
      // The camera from the nearest it stands, 2 Schwarzschild radii, to 100: Einstein Radius 1 to 5.8, the
      // default 1.7 standing it 5.2 away
      inputs: sweptRays([0.5, 0.3, 0.1, 0.03, 0.01]),
      // Radians: the card's arcsine, which the sweep's roots are built on (traceSweepFar), leaves 0.0004
      // at a hundred radii and a ray facing away
      tolerance: 0.001
    },
    {
      name: 'traceSweepFar',
      law: 'the same sweep for a camera 330 to 100 000 Schwarzschild radii away (Einstein Radius 10 and up)',
      sides: sweepSides,
      inputs: sweptRays([0.003, 0.001, 0.0001, 0.00001]),
      // Radians, and what the sweep holds to where the card's arcsine does not reach it. It does here: the
      // angle 2 asin(b_c / b) of a ray that passes far from the hole is small, the arcsine's 0.00007 is a
      // share of it that grows with the camera's distance, and the sweep comes out about 0.00001 / u off.
      // B9 takes the arcsine out of the shader; this row then holds, and is one with the row above
      tolerance: 0.0001,
      waits: 'B9'
    },
    {
      name: 'dent',
      law: 'how deep the well of slowed time lies at a distance from a hole',
      sides: [
        glsl('sheet', 'dent', { gives: ['dent(away * edge, edge)'] }),
        ts('space_grid.ts', 'dent', ({ away, edge }) => [dent(away * edge, edge)])
      ],
      inputs: each({ away: AWAY, edge: [1, 36, 250] }),
      // A share of the well's depth at the shadow's edge: the card's arccosine leaves 0.000005
      tolerance: 0.00002
    },
    {
      name: 'sheetSlow',
      law: 'the same well within a star, where it closes in a round bottom',
      sides: [
        glsl('sheet', 'sheetSlow', { gives: ['sheetSlow(away * edge, edge, star)'] }),
        ts('space_grid.ts', 'sheetSlow', ({ away, edge, star }) => [sheetSlow(away * edge, edge, star)])
      ],
      inputs: each({ away: AWAY, edge: [1, 36], star: [0, 1.5, 4] }),
      // The same share as dent's, and its tolerance: the star's own part takes the same arccosine
      tolerance: 0.00002
    },
    {
      name: 'sheetSpace',
      law: 'how deep the well of curved space lies, round a hole and within a star, cut at the sheet\'s edge',
      sides: [
        glsl('sheet', 'sheetSpace', { gives: ['sheetSpace(away * edge, edge, star, rim * edge)'] }),
        ts('space_grid.ts', 'sheetSpace', ({ away, edge, star, rim }) => [sheetSpace(away * edge, edge, star, rim * edge)])
      ],
      inputs: each({ away: AWAY, edge: [1, 36], star: [0, 1.5, 4], rim: [12, 40] }),
      // The same share, and the same arccosine
      tolerance: 0.00002
    },
    {
      name: 'discHeat',
      law: 'how hot a thin disc\'s gas is at a distance from the hole, in doublings of its hottest',
      sides: [
        // The composite's takes Schwarzschild radii; the step's a distance beside the shadow's radius, in
        // any unit, which is SHADOW_RADII of them
        glsl('composite with the traced disc', 'discHeat', { gives: ['discHeat(r)'] }),
        glsl('step', 'discHeat', { gives: [`discHeat(r * shadow, ${SHADOW_RADII} * shadow)`] })
      ],
      inputs: each({ r: [1.2, 3, 4, 4.0833, 4.5, 6, 10, 30, 100, 1000], shadow: [1, 36] }),
      // Doublings: two shaders on one card part by the last digit of a float alone
      tolerance: 0.000001
    },
    {
      name: 'neutronSeen',
      law: 'where on a neutron star the ray through a pixel left its surface: the place whose image is seen there',
      // The composite halves the angle round the star, reading Ray Image's table between its points (sent as
      // half floats); its twin is the image itself, rayImpact, which the table is made of. Each place is a
      // share of the way round to where the rim's ray leaves the surface, and the pixel the share of the
      // way to the rim at which rayImpact shows that place
      sides: [
        glsl('composite', 'neutronSeen', {
          run: 'vec2 place = neutronSeen(share);',
          gives: ['place.x', 'place.y'],
          uniforms: ({ u, edge }) => ({ u_neutronBend: [u, edge], u_rayImage: rayTable() })
        }),
        ts('ray_image.ts', 'rayImpact', ({ psi }) => [Math.sin(psi), Math.cos(psi)])
      ],
      // Three stars: one just outside the photon sphere, one 3 r_s across, one far out
      inputs: [1.1, Math.SQRT2, 3].flatMap(seen => {
        const u = surfaceDepth(seen)
        const edge = surfaceEdge(u)
        const rim = 1 / (u * Math.sqrt(1 - u))
        return Array.from({ length: 39 }, (_, k) => {
          const psi = edge * (k + 1) / 40
          return { share: rayImpact(u, psi) / rim, u, edge, psi }
        })
      }),
      // The sine and cosine of the place. In doubles: the halving stops within a thousandth of a radian of
      // the place its last read gives, and the table's points read between leave a few ten-thousandths more
      // (0.0013 at worst), so a halving less, or a table read wrong, shows here. On a card the table is half
      // floats, five ten-thousandths of each number, and near the rim, where the image barely moves as the
      // place goes round (the rim is the farthest any place is seen), that moves the place found by up to
      // 0.0055 at 0.999 of the rim: a fiftieth of a pixel of a star 200 pixels across
      said: 0.002,
      tolerance: 0.01
    }
  ]
}

/**
 * Runs one row: `sides` are its two sides as functions of an input that return the numbers. Returns how
 * many numbers there were and their gaps, widest first, each with what it is, its input and both numbers.
 */
export function gapsOf (row, sides) {
  const names = Object.keys(row.inputs[0])
  const given = row.sides.find(side => side.glsl).gives
  const gaps = []
  for (const input of row.inputs) {
    const rounded = Object.fromEntries(names.map(name => [name, Math.fround(input[name])]))
    const [first, second] = sides.map(side => side(rounded))
    if (first.length !== second.length) throw new Error(`the sides of ${row.name} give ${first.length} and ${second.length} numbers`)
    for (let i = 0; i < first.length; i++) gaps.push({ gap: apart(first[i], second[i]), gives: given[i], input: rounded, values: [first[i], second[i]] })
  }
  return gaps.sort((a, b) => (b.gap > a.gap) - (b.gap < a.gap))
}
