// A pulsar's two radio beams (Radio Beams above 0), on a neutron star's magnetic poles: their shape and turn as nature
// has them, and the light they are drawn by (PULSAR_GLSL here, in the program of neutron_shaders.ts). Laws in
// scripts/laws/bodies.mjs; docs/scene/neutron_star.md, "Its two radio beams".
//
// - The open bundle. The star's field turns with it out to the light cylinder, R_LC = c P / 2 pi, where it would turn
//   at light's speed. A line closing inside it carries no current away; those that reach it are open, and the pulsar's
//   particles stream out along them. The last closed line of a dipole in the star's gravity (star_surface.ts) leaves
//   the bundle sin^2(theta) = (r / R_LC) F(r_s / R_LC) / F(r_s / r) wide: a cap under two degrees across for a pulsar
//   of 1 s, flaring as r^1.5.
// - The height the radio leaves at. Kijak and Gil (2003, eq. 6), measured in pulsars from 1.4 ms to 5 s: r = 40 (10 km)
//   nu^-0.26 Pdot^0.07 P^0.30, nu in GHz (1 here), P in seconds, Pdot in 1e-15. Pdot comes from Dipole Field by dipole
//   braking, B_pole = 6.4e19 sqrt(P Pdot) gauss. Emission Height multiplies r.
// - The cone. Radio leaves along the field lines and flies on as light: the bundle's edge heads out at the field's lean
//   from the radius, tan = tan(theta) / 2 times the star's gravity's factor (dipoleLean), so the beam opens to some 1.5
//   theta, rho = 1.24 deg sqrt(r / 10 km) P^-1/2 where narrow, and straightens. Its edge is the null geodesic from that
//   height, heading to the ray's own angle (beamSweep), the path between taken as the straight line that leaves the
//   height and arrives at that angle.
// - Its turn. What is seen r out left the height (r - r_em) / c ago, when the beam stood that much less far round, and
//   headed out turned forward by the height's own speed (aberration): the beam trails its pole by (r - r_em)^2 / (r
//   R_LC), 0 at r_em, where it leaves along the turning line. Its light then flies to the camera, so a nearer place is
//   seen later than a farther one, by its lead of light over R_LC.
// - Its light. The light through a beam is the same all the way out, so it thins as one over the area, r^2 2 (1 -
//   cos(edge)); across, a bell falling to a thousandth at the last open line, the level at which Kijak and Gil read the
//   edge. No eye sees radio: drawn is that light scattered evenly by a thin even dust ending at Beam Reach, as a
//   lighthouse's beam is seen in haze, in Beam Color. Along a ray of impact parameter b a length is r^2 dphi / b
//   (angular momentum, which gravity keeps), so r^2 leaves the sum.
//
// Three simplifications, on the operator's standing word (09.12.2026), taken 25.12.2026:
// - A static dipole, its last open line the aligned star's, and the height's own speed at first order. Left out: the
//   turning field's sweep back near the light cylinder and the cap's shape at a tilt. It stops holding where r_em nears
//   R_LC, under some 10 ms (r_em / R_LC is 0.45 at 1.4 ms, 0.008 at 1 s). Nature's: the open lines of the retarded
//   vacuum dipole or of a force-free field solved for each tilt, a table and its read a step.
// - The light's delays are the straight way's: Shapiro's is left out, some r_s (ln(r / R) + 1) / R_LC radians of the
//   turn, 0.2 rad at 1.4 ms and under 0.001 from 0.3 s up. Nature's: the time summed along the march and the radial
//   ray's beside it, a logarithm a step.
// - No hole but the star's own mass bends the beams, nor does growing space's own pull (a camera that moves with the
//   growth is followed); another hole hides what of them lies behind its shadow, and their second image round it is
//   left out. It stops holding within some r_s of another hole and on a line of sight close past one. Nature's: the march
//   through the pair's field, some 1 000 us a frame (docs/composite_cost.md, the echo round a pair).
//
// Lengths are in the star's own radius, as Surface Bend draws it, unless a name says otherwise; `well` is r_s / R.

import { NO_PULSAR } from './scene_measure'
import { GAUSS_16_AT, GAUSS_16_WEIGHT } from './quadrature'
import { SCREEN_GAMMA } from './shift_light'
import { dipoleLean, dipoleRadial } from './star_surface'
import { DEGREE, LIGHT_KM_S, PULSAR_RS_KM } from './units'
import { declareRows, type UniformRows } from './uniform_rows'
import type { SimulationSettings } from './simulation_presets'

// Kijak and Gil's height, km, at P = 1 s and Pdot 1e-15, and its powers of P and Pdot
const HEIGHT_KM = 400
const HEIGHT_PERIOD = 0.3
const HEIGHT_BRAKING = 0.07
// Gauss at the pole for each root of a second: a dipole's braking of a star of 10 km and 1e45 g cm^2
const BRAKING_GAUSS = 6.4e19
// The highest the radio leaves, in light cylinders: there a dipole's last open line runs square to its axis, and past
// it turns back
const LEVEL = 2 / 3
// A beam's middle's light over that at its last open line
const EDGE_LIGHT = 1000
// Radio Beams 1 makes a beam's middle, seen from the side this many star radii out, as bright as Beam Color
const LIT_AT = 10
// The march's most steps: at a period of 1 s some 20 a pixel, 60 through a beam; under 5 ms, the beams wound round and
// round the star, all of them, and the sum is then 2% off
const BEAM_STEPS = 64
// A beam's least edge, in screen pixels: its bell's half width is then half a pixel, the least that shows as an even
// line
const BEAM_PIXELS = 1.9
// In Beam Reaches: past it the dust sends no light (share 0.002)
const BEAM_OUT = 2.5

// The beams' packed uniforms
export const BEAM_ROWS = {
  // Their light (0 = none); 1 / R_LC, below 0 where the star turns against its spin; the radio's height; the dust's
  // reach
  beam: ['light', 'lag', 'height', 'reach'],
  // Past that height the edge: cos and sin of the angle it heads to, and how close its straight line passes the star's
  // middle. Under it, F(r_s / R_LC) / R_LC: the edge's sin^2 per radius far from the star
  beamEdge: ['cos', 'sin', 'bend', 'open'],
  // The star: r_s over its radius for its field, whatever Surface Bend draws, and the camera's distance
  beamStar: ['well', 'camera'],
  // r_s over its radius as Surface Bend draws it, and while the camera moves with the growth its g D / s, 0 else; the climb of
  // all the camera sees, doublings; and the width a pixel spreads a beam to at the star, its radii
  beamSight: ['depth', 'carry', 'climb', 'pixel'],
  // Where the star stands from the camera, right, down and ahead, and its radius as drawn, in one measure
  beamAt: ['place.x', 'place.y', 'place.z', 'radius'],
  // The plane through the centre by which the bodies lie before it or behind: above 0 before, from the camera, in that measure
  beamParts: ['way.x', 'way.y', 'way.z', 'past'],
  // How the depth of the bodies says how far off each is (rayOrder of system_light.ts), and how far off one seen the long way
  // round a hole counts
  beamNear: ['near', 'round']
} as const satisfies UniformRows

/** Laid by layBeamShape */
export interface BeamShape {
  // 1 / R_LC, below 0 for a turn against the spin
  lag: number
  height: number
  // The angle the edge heads to, its cosine and sine, and the closest its straight line passes the middle
  opening: number
  cos: number
  sin: number
  bend: number
  open: number
  well: number
}

export const createBeamShape = (): BeamShape => ({ lag: 0, height: 1, opening: 0, cos: 1, sin: 0, bend: 0, open: 0, well: 0 })

/** R_LC = c P / 2 pi in star radii: `period` in seconds, `well` = r_s / R. */
export const lightCylinder = (period: number, well: number) => LIGHT_KM_S * period / (2 * Math.PI) * well / PULSAR_RS_KM

/** Kijak and Gil's (2003) emission height, km: `period` in seconds, `logGauss` the log10 of the dipole's gauss. */
export function emissionHeight (period: number, logGauss: number) {
  const braking = (10 ** logGauss / BRAKING_GAUSS) ** 2 / period
  return HEIGHT_KM * (braking / 1e-15) ** HEIGHT_BRAKING * period ** HEIGHT_PERIOD
}

/**
 * Radians a ray turns round the star from `from` radii out to far away, leaving at `lean` from the radius as a static
 * observer sees it: the null geodesic's integral of du / sqrt(1 / b^2 - u^2 + well u^3) from 0 to 1 / from.
 */
export function beamSweep (from: number, lean: number, well: number) {
  const sine = Math.sin(lean)
  if (!(sine > 0)) return 0
  const top = 1 / from
  const perB = Math.sqrt(1 - well * top) / (from * sine)
  let sum = 0
  for (let i = 0; i < GAUSS_16_AT.length; i++) {
    const up = 0.5 * top * (1 + GAUSS_16_AT[i])
    const down = 0.5 * top * (1 - GAUSS_16_AT[i])
    sum += GAUSS_16_WEIGHT[i] * (1 / Math.sqrt(perB * perB - up * up * (1 - well * up)) + 1 / Math.sqrt(perB * perB - down * down * (1 - well * down)))
  }
  return 0.5 * top * sum
}

/**
 * Lays the beams of a star `well` deep (r_s / R) into `out`: its `period` in seconds, 10^`logGauss` gauss at its
 * poles, the radio leaving at `height` times Kijak and Gil's, held between the surface and LEVEL; `way` below 0
 * where the star is shown turning against its spin.
 */
export function layBeamShape (period: number, logGauss: number, height: number, well: number, way: number, out: BeamShape) {
  const cylinder = Math.max(lightCylinder(period, well), 1)
  out.lag = (way < 0 ? -1 : 1) / cylinder
  out.well = well
  out.height = Math.max(Math.min(height * emissionHeight(period, logGauss) * well / PULSAR_RS_KM, LEVEL * cylinder), 1)
  out.open = dipoleRadial(well / cylinder) / cylinder
  const edge = Math.asin(Math.sqrt(Math.min(out.height * out.open / dipoleRadial(well / out.height), 1)))
  const lean = Math.atan(0.5 * Math.tan(edge) * dipoleLean(well / out.height))
  const turned = beamSweep(out.height, lean, well)
  out.opening = edge + turned
  out.cos = Math.cos(out.opening)
  out.sin = Math.sin(out.opening)
  out.bend = out.height * Math.sin(turned)
  return out
}

/** 2 (1 - cos) of the angle of a beam's edge from its axis `r` radii out. The GLSL twin is beamWidth. */
export function beamWidth (r: number, shape: BeamShape) {
  if (r > shape.height) {
    const q = shape.bend / r
    return 2 * (1 - shape.cos * Math.sqrt(1 - q * q) - shape.sin * q)
  }
  const s2 = Math.min(r * shape.open / dipoleRadial(shape.well / r), 1)
  return 2 * s2 / (1 + Math.sqrt(1 - s2))
}

/**
 * Radians round the star's axis past its pole that a beam is seen `r` radii out by a camera `camera` radii off,
 * `toward` the cosine of the place's angle at the star's middle from the line to the camera: the lead of its light over
 * that of the surface under it, less what the beam trails. GLSL twin: beamTurn.
 */
export function beamTurn (r: number, toward: number, camera: number, shape: BeamShape) {
  const lead = (at: number) => at * (2 * camera * toward - at) / (camera + Math.sqrt(Math.max(camera * camera + at * at - 2 * camera * at * toward, 0)))
  const beyond = Math.max(r - shape.height, 0)
  return shape.lag * (lead(r) - lead(1) - beyond * beyond / r)
}

/**
 * Squared chord of the unit sphere from the direction `x`, `y`, `z` to the axis of the north beam (`pole` 1) or the
 * south (-1) as seen `r` radii out; the rest as beamShare's. Each beam to its own axis: 4 less the other's is a
 * difference of near numbers, which a float rounds away at a narrow beam's edge.
 */
function beamAway (
  pole: number,
  x: number, y: number, z: number, r: number, camera: number, spin: ArrayLike<number>, magnet: ArrayLike<number>, shape: BeamShape
) {
  const turn = beamTurn(r, z, camera, shape)
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  const keep = (spin[0] * magnet[0] + spin[1] * magnet[1] + spin[2] * magnet[2]) * (1 - c)
  const dx = x - pole * (keep * spin[0] + c * magnet[0] + s * (spin[1] * magnet[2] - spin[2] * magnet[1]))
  const dy = y - pole * (keep * spin[1] + c * magnet[1] + s * (spin[2] * magnet[0] - spin[0] * magnet[2]))
  const dz = z - pole * (keep * spin[2] + c * magnet[2] + s * (spin[0] * magnet[1] - spin[1] * magnet[0]))
  return dx * dx + dy * dy + dz * dz
}

/**
 * The share of its middle's light a beam sends the way `x`, `y`, `z` (a unit vector from the star's middle: right, up,
 * toward the camera) `r` radii out, as a camera `camera` radii off sees it: `spin` the axis the star turns about and
 * `magnet` its magnetic north pole now, both in that frame. The north beam's above 0, the south's below.
 */
export function beamShare (
  x: number, y: number, z: number, r: number, camera: number, spin: ArrayLike<number>, magnet: ArrayLike<number>, shape: BeamShape
) {
  const north = beamAway(1, x, y, z, r, camera, spin, magnet, shape)
  const south = beamAway(-1, x, y, z, r, camera, spin, magnet, shape)
  const share = EDGE_LIGHT ** (-Math.min(north, south) / beamWidth(r, shape))
  return north <= south ? share : -share
}

/**
 * The light a camera's ray gathers from both beams, before their brightness. `right`, `up`: the way across the picture
 * it passes the star's middle; `sine`, `cosine`: its angle from the star's direction as a static camera there sees it;
 * `depth`: Surface Bend's share of the well; `beam`: Beaming; `blur`: the square of the width a pixel spreads it to.
 * GLSL twin: beamLight, whose comments tell the steps; `fine` cuts them for a law that holds both to the sum.
 */
export function beamLight (
  right: number, up: number, sine: number, cosine: number, camera: number, depth: number, reach: number, beam: number,
  blur: number, spin: ArrayLike<number>, magnet: ArrayLike<number>, shape: BeamShape, fine = 1
) {
  const impact = Math.max(sine * camera / Math.sqrt(1 - depth / camera), 0.0001)
  const out = BEAM_OUT * reach
  if (cosine > 0 ? 0.8 * impact > out : camera > out) return 0
  let u = 1 / camera
  let v = cosine
  let c = 1
  let s = 0
  let total = 0
  let last = 0
  let step = 0
  let ends = false
  for (let i = 0; i < BEAM_STEPS * fine; i++) {
    const r = 1 / u
    const north = beamAway(1, s * right, s * up, c, r, camera, spin, magnet, shape)
    const south = beamAway(-1, s * right, s * up, c, r, camera, spin, magnet, shape)
    const width = beamWidth(r, shape) + blur * u * u
    const light = (EDGE_LIGHT ** (-north / width) + EDGE_LIGHT ** (-south / width)) / width * Math.exp(-(r / reach) * (r / reach)) * (1 - depth * u) ** (0.5 * beam)
    total += 0.5 * (light + last) * step
    last = light
    if (ends || (v < 0 && r > out)) break
    const edge = Math.sqrt(width)
    const beyond = Math.max(r * r - shape.height * shape.height, 0)
    const rate = impact + Math.abs(shape.lag * (r * r - v * beyond))
    step = Math.max(0.35 * edge, 0.9 * (Math.sqrt(Math.min(north, south)) - 1.05 * edge)) / rate
    step = Math.min(step, 0.35 * u / Math.max(Math.abs(v), 0.001), 0.35 / (impact * Math.sqrt(1 + 12 * depth * u))) / fine
    if (v > 0 && r > 1.0001 * out) step = (1 / out - u) / v
    const pull = impact * impact * (1.5 * depth * u * u - u)
    const meets = v * v + 2 * pull * (1 - u)
    if (meets > 0) {
      const hit = 2 * (1 - u) / (v + Math.sqrt(meets))
      if (hit > 0 && hit <= step) {
        step = hit
        ends = true
      }
    }
    const kick = 0.75 * depth * impact * impact * step
    v += kick * u * u
    const cf = Math.cos(impact * step)
    const sf = Math.sin(impact * step)
    const next = Math.max(u * cf + v / impact * sf, 0.0000001)
    v = v * cf - u * impact * sf + kick * next * next
    u = next
    const turned = c * cf - s * sf
    s = s * cf + c * sf
    c = turned
  }
  return total
}

export const PULSAR_UNIFORMS = `${declareRows(BEAM_ROWS)}
  uniform float u_particleBeam;  // Beaming`

export const PULSAR_GLSL = `  // What stands in a ray's way, in the star's radii from the camera: the depth of the nearest body, and of each hole whose
  // shadow the ray meets, with the share of the pixel that shadow leaves. How deep the star's middle lies, and by how much a place
  // lies deeper for a radius off it across the picture and along the line to the camera; and which side of the centre's plane
  // it is on, the same way. Then the light gathered beyond that plane
  float beamEnds = 1000000000.0;
  vec2 beamHoles = vec2(1000000000.0);
  vec2 beamShades = vec2(1.0);
  vec3 beamDeep = vec3(0.0);
  vec3 beamSide = vec3(1.0, 0.0, 0.0);
  float beamBeyond = 0.0;

  // The share of the light from "at" (radii off the star's middle, across and along the line to the camera) that nothing opaque
  // stands before; "wide": the beam's own half width there, over which a body lets it by
  float beamShown (vec2 at, float wide) {
    float deep = beamDeep.x + dot(at, beamDeep.yz);
    vec2 passes = step(vec2(deep), beamHoles);
    vec2 shades = mix(beamShades, vec2(1.0), passes);
    return clamp((beamEnds - deep) / max(wide, 0.001) + 0.5, 0.0, 1.0) * shades.x * shades.y;
  }

  // 2 (1 - cos) of a beam's edge angle r star radii out. Under the radio's height, the last open line of the dipole,
  // its radial field raised F times by the star's gravity (Wasserman and Shapiro, dipoleRadial in star_surface.ts, by
  // its series where the closed form is a small difference); over it, the straight line on
  float beamWidth (float r) {
    if (r > u_beam_height) {
      float q = u_beamEdge_bend / r;
      return 2.0 * (1.0 - u_beamEdge_cos * sqrt(1.0 - q * q) - u_beamEdge_sin * q);
    }
    float x = u_beamStar_well / r;
    float raised = x < 0.1 ? 1.0 + x * (0.75 + x * (0.6 + x * (0.5 + x * (3.0 / 7.0 + x * 0.375)))) : -3.0 / (x * x * x) * (log(1.0 - x) + x + 0.5 * x * x);
    float s2 = min(r * u_beamEdge_open / raised, 1.0);
    return 2.0 * s2 / (1.0 + sqrt(1.0 - s2));
  }

  // Lead of light from r over light from the star's middle; toward: the cosine of the angle at the star from the line
  // to the camera
  float beamLead (float r, float toward) {
    float d = u_beamStar_camera;
    return r * (2.0 * d * toward - r) / (d + sqrt(max(d * d + r * r - 2.0 * d * r * toward, 0.0)));
  }

  // How far round the axis past its pole a beam is seen r out: its light's lead over that of the surface under it, less
  // what it trails since its light left the height, as light turned on by the height's own speed
  float beamTurn (float r, float toward) {
    float beyond = max(r - u_beam_height, 0.0);
    return u_beam_lag * (beamLead(r, toward) - beamLead(1.0, toward) - beyond * beyond / r);
  }

  // The light a ray gathers from both beams, before their brightness. "across": the way over the picture it passes the
  // star's middle (right, up); sine, cosine: its angle from the star's direction as a static camera there sees it;
  // "spin", "magnet": the axis of turning and the magnetic north pole, right, up, toward the camera, seen from the
  // star. The ray is the star's null geodesic as Surface Bend draws it, in u = 1 / r and v its slope along phi / b (phi
  // the angle round the star, b the impact parameter), so a ray at the star's middle is no special case: u'' = b^2 (1.5
  // well u^2 - u), the straight part turned whole a step and the pull a kick at its two ends. A length along it is r^2
  // of that measure, which the light's 1 / r^2 thinning takes. A step is a third of the beam's edge inside one, outside
  // as far as the nearer one can come, by the rate the ray and the beam's turn along it move against each other; it
  // ends on the star's surface or where the dust does. A beam thinner than a pixel is drawn as wide as one ("blur",
  // that width squared at the star, in its radii), its light over that width, so it runs whole and as bright as it
  // covers
  float beamLight (vec2 across, float sine, float cosine, float blur, vec3 spin, vec3 magnet) {
    float d = u_beamStar_camera;
    float well = u_beamSight_depth;
    float b = max(sine * d / sqrt(1.0 - well / d), 0.0001);
    float outmost = BEAM_OUT * u_beam_reach;
    if (cosine > 0.0 ? 0.8 * b > outmost : d > outmost) return 0.0;
    float along = dot(spin, magnet);
    vec3 still = along * spin;
    vec3 first = magnet - still;
    vec3 second = cross(spin, magnet);
    float u = 1.0 / d;
    float v = cosine;
    float c = 1.0;
    float s = 0.0;
    float total = 0.0;
    float last = 0.0;
    float dt = 0.0;
    float ends = 0.0;
    for (int i = 0; i < BEAM_STEPS; i++) {
      float r = 1.0 / u;
      float turn = beamTurn(r, c);
      vec3 way = vec3(s * across, c);
      vec3 axis = still + cos(turn) * first + sin(turn) * second;
      float north = dot(way - axis, way - axis);
      float south = dot(way + axis, way + axis);
      float width = beamWidth(r) + blur * u * u;
      float light = (exp2(-EDGE_STOPS * north / width) + exp2(-EDGE_STOPS * south / width)) / width *
        exp(-(r / u_beam_reach) * (r / u_beam_reach)) * pow(1.0 - well * u, 0.5 * u_particleBeam) * beamShown(r * vec2(s, c), r * sqrt(width));
      total += 0.5 * (light + last) * dt;
      if (beamSide.x + r * (s * beamSide.y + c * beamSide.z) < 0.0) beamBeyond += 0.5 * (light + last) * dt;
      last = light;
      if (ends > 0.0 || (v < 0.0 && r > outmost)) break;
      float edge = sqrt(width);
      float rate = b + abs(u_beam_lag * (r * r - v * max(r * r - u_beam_height * u_beam_height, 0.0)));
      dt = max(0.35 * edge, 0.9 * (sqrt(min(north, south)) - 1.05 * edge)) / rate;
      dt = min(dt, min(0.35 * u / max(abs(v), 0.001), 0.35 / (b * sqrt(1.0 + 12.0 * well * u))));
      if (v > 0.0 && r > 1.0001 * outmost) dt = (1.0 / outmost - u) / v;
      // Where the ray meets the surface within the step, by its slope and its pull here
      float meets = v * v + 2.0 * b * b * (1.5 * well * u * u - u) * (1.0 - u);
      if (meets > 0.0) {
        float hit = 2.0 * (1.0 - u) / (v + sqrt(meets));
        if (hit > 0.0 && hit <= dt) {
          dt = hit;
          ends = 1.0;
        }
      }
      float kick = 0.75 * well * b * b * dt;
      v += kick * u * u;
      float cf = cos(b * dt);
      float sf = sin(b * dt);
      float next = max(u * cf + v / b * sf, 0.0000001);
      v = v * cf - u * b * sf + kick * next * next;
      u = next;
      float turned = c * cf - s * sf;
      s = s * cf + c * sf;
      c = turned;
    }
    return total;
  }
`.replace(/BEAM_STEPS/g, String(BEAM_STEPS))
  .replace(/BEAM_OUT/g, BEAM_OUT.toFixed(1))
  .replace(/EDGE_STOPS/g, Math.log2(EDGE_LIGHT).toFixed(8))

/** A star's beams as a frame draws them */
export interface BeamLaid {
  // The factor their light is drawn by (0: none), their shape, the dust's reach and the camera's distance in the star's radii
  beamLight: number
  beamShape: BeamShape
  beamReach: number
  beamCamera: number
}

export const createBeamLaid = (): BeamLaid => ({ beamLight: 0, beamShape: createBeamShape(), beamReach: 1, beamCamera: 1 })

/** The most a beam's edge is thinned to, the star's radii at its middle: `camera` as BeamLaid has it, `focal` in the layer's pixels */
export const beamPixel = (camera: number, focal: number) => BEAM_PIXELS * camera / focal

// The star's own frame along the line from the camera to it: right, up and toward the camera, of a vector or a place given
// along the camera's right, down and ahead; the third axis is the line's own way back. The GLSL twin is lineRight and lineUp of
// neutron_shaders.ts; any pair of axes square to the line draws the same beams
const rightOf = new Float64Array(3)
const upOf = new Float64Array(3)
const backOf = new Float64Array(3)
export function onLine (place: ArrayLike<number>, way: ArrayLike<number>, from: number, out: Float64Array) {
  const away = Math.sqrt(place[0] * place[0] + place[1] * place[1] + place[2] * place[2])
  for (let c = 0; c < 3; c++) backOf[c] = -place[c] / away
  const wide = Math.sqrt(backOf[0] * backOf[0] + backOf[2] * backOf[2])
  rightOf[0] = -backOf[2] / wide
  rightOf[1] = 0
  rightOf[2] = backOf[0] / wide
  upOf[0] = backOf[1] * rightOf[2] - backOf[2] * rightOf[1]
  upOf[1] = backOf[2] * rightOf[0] - backOf[0] * rightOf[2]
  upOf[2] = backOf[0] * rightOf[1] - backOf[1] * rightOf[0]
  out[0] = way[from] * rightOf[0] + way[from + 1] * rightOf[1] + way[from + 2] * rightOf[2]
  out[1] = way[from] * upOf[0] + way[from + 1] * upOf[1] + way[from + 2] * upOf[2]
  out[2] = way[from] * backOf[0] + way[from + 1] * backOf[1] + way[from + 2] * backOf[2]
}

/**
 * measure()'s beams of a star (PulsarMeasure, scene_measure.ts): their shape, and the nearer beam's share of its middle's light
 * toward the camera. `place`: the star's from the camera; `spin` and `turn` its axis and its frame (starFrame), all along the
 * camera's right, down and ahead.
 */
export function measurePulsar (laid: BeamLaid, place: ArrayLike<number>, spin: ArrayLike<number>, turn: ArrayLike<number>) {
  if (!(laid.beamLight > 0)) return NO_PULSAR
  const axis = new Float64Array(3)
  const magnet = new Float64Array(3)
  onLine(place, spin, 0, axis)
  onLine(place, turn, 3, magnet)
  const shape = laid.beamShape
  return {
    cylinder: 1 / Math.abs(shape.lag),
    height: shape.height,
    opening: shape.opening / DEGREE,
    flux: Math.abs(beamShare(0, 0, 1, laid.beamCamera, laid.beamCamera, axis, magnet, shape))
  }
}

/**
 * Lays a star's radio beams of a frame, once its face is laid (layNeutronFace): `well` how deep its surface lies, `depth` as Surface
 * Bend draws it, `rimAt` where its rim is seen, in the main hole's shadow radii, and `reachSeen` the rim's impact parameter over
 * the camera's distance (neutronReach).
 */
export function layPulsarBeams (laid: BeamLaid, state: SimulationSettings, well: number, depth: number, rimAt: number, reachSeen: number) {
  laid.beamLight = 0
  if (!(state.neutronBeam > 0) || !(well > 0) || !(reachSeen > 0)) return
  const shape = layBeamShape(state.neutronPeriod, state.neutronField, state.neutronBeamHeight, well, state.neutronTurn, laid.beamShape)
  // rimAt * drawn: the drawn radius, shadow radii; the rim's less its gravity's widening
  const drawn = Math.sqrt(1 - depth)
  laid.beamReach = Math.max(state.neutronBeamReach / (rimAt * drawn), 0.01)
  laid.beamCamera = 1 / (reachSeen * drawn)
  // The middle seen from the side LIT_AT out gathers sqrt(pi / ln(EDGE_LIGHT)) / (r edge) of the sum
  laid.beamLight = state.neutronBeam ** SCREEN_GAMMA * LIT_AT * Math.sqrt(beamWidth(LIT_AT, shape) * Math.log(EDGE_LIGHT) / Math.PI)
}
