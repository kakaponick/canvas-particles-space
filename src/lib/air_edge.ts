// The light that comes through the Earth's edge: of a star or a moon behind it, seen on a ray that passes over the ground, what its air
// leaves of red, green and blue. The globe's shader marches that air for its own light and hands on one share for all colours
// (globe_shader.ts); here is each colour's, by the lowest height the ray comes to, for the bodies of the list that earth_pass.ts
// tints. The air is air_light.ts's.
//
// Its simplification is that text's: the air bends no ray, so a low sun is round where nature's is flattened to a third at the ground.
import { AEROSOL_KM, AIR_BANDS, AIR_KM, AIR_KNOTS, airBands } from './air_light'
import { EARTH_KM } from './units'

/** The heights the edge is told at, every EDGE_KM kilometres from the ground */
export const EDGE_KM = 4
export const EDGE_KNOTS = Math.ceil(AIR_KM / EDGE_KM) + 1

// The air's density and its ozone at a height, shares of their most, the aerosol's between them
const OZONE_MOST = Math.max(...AIR_KNOTS.ozone)
function heldAt (high: number, into: Float64Array) {
  const at = Math.min(Math.max(high / AIR_KNOTS.km, 0), AIR_KNOTS.density.length - 1.001)
  const below = Math.floor(at)
  const { density, ozone } = AIR_KNOTS
  into[0] = Math.exp(Math.log(density[below]) + (at - below) * Math.log(density[below + 1] / density[below])) / density[0]
  into[1] = Math.exp(-high / AEROSOL_KM)
  into[2] = (ozone[below] + (at - below) * (ozone[below + 1] - ozone[below])) / OZONE_MOST
}

const STEPS = 400
const there = new Float64Array(3)

/** What the whole air leaves of red, green and blue on a ray from side to side whose lowest place stands `low` kilometres up, into `into` */
export function throughEdge (low: number, bands: ReturnType<typeof airBands>, into: Float64Array) {
  const past = [0, 0, 0]
  const near = EARTH_KM + low
  const reach = Math.sqrt(Math.max((EARTH_KM + AIR_KM) ** 2 - near * near, 0))
  const step = reach / STEPS
  for (let k = 0; k < STEPS; k++) {
    const along = (k + 0.5) * step
    heldAt(Math.sqrt(near * near + along * along) - EARTH_KM, there)
    for (let c = 0; c < 3; c++) past[c] += 2 * step * there[c]
  }
  for (let row = 0; row < 3; row++) {
    into[row] = 0
    for (let band = 0; band < AIR_BANDS; band++) {
      into[row] += bands.seen[row * AIR_BANDS + band] * Math.exp(-(past[0] * bands.molecules[band] + past[1] * bands.aerosol[band] + past[2] * bands.ozone[band]))
    }
  }
}

const left = new Float64Array(3)
/** Lays the edge of an air `air` and an ozone `ozone` of the Earth's own into `out`, four numbers a height: the logarithm of how many e's each
 *  colour loses there, which goes nearly straight between two */
export function layAirEdge (out: Float32Array, air: number, ozone: number) {
  const bands = airBands(air, ozone)
  for (let knot = 0; knot < EDGE_KNOTS; knot++) {
    throughEdge(knot * EDGE_KM, bands, left)
    for (let c = 0; c < 3; c++) out[4 * knot + c] = Math.log(-Math.log(Math.min(Math.max(left[c], 1e-12), 1 - 1e-7)))
  }
}

export const EDGE_GLSL = `
uniform vec4 u_airEdge[${EDGE_KNOTS}];     // layAirEdge's
// What the air leaves of the light on a ray that comes down to \`low\` kilometers; past the ground nothing
vec3 edgeLeaves (float low) {
  if (low < 0.0) return vec3(0.0);
  float at = min(low / ${EDGE_KM.toFixed(1)}, ${(EDGE_KNOTS - 1.001).toFixed(3)});
  int below = int(at);
  return exp(-exp(mix(u_airEdge[below].rgb, u_airEdge[below + 1].rgb, at - float(below))));
}
`
