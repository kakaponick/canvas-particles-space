// A pulsar's two radio beams (Radio Beams above 0), which stand on a neutron star's magnetic poles: their shape
// and turn as nature has them, and the light the composite draws them by (PULSAR_GLSL here, joined by
// composite_shader.ts). Its laws are in scripts/laws/bodies.mjs; docs/scene/neutron_star.md, "Its two radio beams".
//
// - The bundle of open lines. The star's field turns with it out to the light cylinder, R_LC = c P / 2 pi, where it
//   would turn at light's speed. A line that closes inside it carries no current away; those that reach it are
//   open, and the pulsar's particles stream out along them. The last closed line of a dipole in the star's gravity
//   (star_surface.ts) keeps sin^2(theta) F(r_s / r) / r = F(r_s / R_LC) / R_LC, so the bundle is sin^2(theta) = (r /
//   R_LC) F(r_s / R_LC) / F(r_s / r) wide: a cap under two degrees across for a pulsar of a second, flaring as r^1.5.
// - The height the radio leaves at. Kijak and Gil (2003, eq. 6) measured it in pulsars from 1.4 ms to 5 s:
//   r = 40 (10 km) nu^-0.26 Pdot^0.07 P^0.30, nu in GHz (1 here), P in seconds and Pdot in 1e-15; a dipole's braking
//   gives Pdot from Dipole Field, B_pole = 6.4e19 sqrt(P Pdot) gauss. Emission Height is its multiple.
// - The cone. Radio leaves there along the field's lines and flies on as light: the bundle's edge heads out at the
//   field's lean from the radius, tan = tan(theta) / 2 times the star's gravity's (dipoleLean), so the beam opens to
//   some 1.5 theta, rho = 1.24 deg sqrt(r / 10 km) P^-1/2 where it is narrow, and straightens. Its edge is the null
//   geodesic from that height: the angle it heads to is the ray's own (beamSweep), and the path between is taken as
//   the straight line that leaves the height and arrives at that angle.
// - Its turn. What is seen r out left the height (r - r_em) / c ago, when the beam stood that much less far round,
//   and headed out turned forward by the height's own speed (aberration), so the beam trails its pole by (r -
//   r_em)^2 / (r R_LC), 0 at the height where it leaves along the turning line. Its light then flies to the camera, so
//   a place nearer the camera is seen later than one farther, by its lead of light over R_LC.
// - Its light. The light through a beam is one all the way out, so it thins as one over the area, r^2 2 (1 -
//   cos(edge)), and across it falls as a bell to a thousandth at the last open line, the level at which Kijak and Gil
//   read the edge. No eye sees radio: what is drawn is that light scattered evenly by a thin even dust that ends at
//   Beam Reach, as a lighthouse's beam is seen in haze, in Beam Color. Along a ray of impact parameter b a length is
//   r^2 dphi / b (its angular momentum, which gravity keeps), so the r^2 leaves the sum.
//
// Three simplifications, on the operator's standing word (09.12.2026), taken 25.12.2026:
// - The dipole is a static one, its last open line the aligned star's, and the height's own speed is taken at its first
//   order. Left out: the turning field's sweep back near the light cylinder and the cap's shape at a tilt. It stops
//   holding where r_em nears R_LC, under some 10 ms (0.45 of it at 1.4 ms; 0.008 at a second). Nature's: the open
//   lines of the retarded vacuum dipole or of a force-free field solved for each tilt, a table and its read a step.
// - The light's delays are the straight way's: Shapiro's is left out, some r_s (ln(r / R) + 1) / R_LC of a turn's
//   radian, 0.2 rad at 1.4 ms and under 0.001 from 0.3 s up. Nature's: the time summed along the march and the
//   radial ray's beside it, a logarithm a step.
// - A second hole neither hides nor bends the beams, and growing space's own pull does not bend them (the camera that
//   moves with it is). It stops holding with a second hole before the beams, or within some r_s of them. Nature's: the
//   march through the pair's field, some 1 000 us a frame (docs/composite_cost.md, the echo round a pair).
//
// Lengths are in the star's own radius, as Surface Bend draws it, unless a name says otherwise; `well` is r_s / R.

import { holeFrame, seenAtHole } from './camera_pose'
import { NO_PULSAR } from './scene_measure'
import { GAUSS_16_AT, GAUSS_16_WEIGHT } from './quadrature'
import { readSceneColor, type SceneColor } from './scene_color'
import { SCREEN_GAMMA } from './shift_light'
import { dipoleLean, dipoleRadial } from './star_surface'
import { DEGREE, LIGHT_KM_S, PULSAR_RS_KM } from './units'
import { declareRows, type UniformRows } from './uniform_rows'
import type { SimulationSettings } from './simulation_presets'

// Kijak and Gil's height at a pulsar of a second braking at 1e-15, in km, and its powers of the period and of its
// growth
const HEIGHT_KM = 400
const HEIGHT_PERIOD = 0.3
const HEIGHT_BRAKING = 0.07
// Gauss at the pole for each root of a second: a dipole's braking of a star of 10 km and 1e45 g cm^2
const BRAKING_GAUSS = 6.4e19
// The highest the radio leaves, in light cylinders: there the last open line of a dipole runs level, square to its axis,
// and past it turns back
const LEVEL = 2 / 3
// The share of its middle's light a beam has at its last open line
const EDGE_LIGHT = 1000
// How far out the light is given by Radio Beams, in star radii: its middle, seen from the side, is as bright as Beam
// Color there at 1
const LIT_AT = 10
// The most steps the march takes: at a period of a second some 20 a pixel, 60 through a beam; under 5 ms, where the
// beams wind round the star again and again, all of them, which leaves the sum 2% off
const BEAM_STEPS = 64
// The edge a beam has at least, in pixels of the screen: its bell's half width is then half a pixel, the least the
// pixels show as an even line
const BEAM_PIXELS = 1.9
// Reaches out from the star past which the dust sends no light (its share there 0.002)
const BEAM_OUT = 2.5

// The beams' packed uniforms, declared in the programs with a neutron star (NEUTRON_STAR)
export const BEAM_ROWS = {
  // Their light (0 = none), 1 / the light cylinder's radius, below 0 where the star turns against its spin, the height
  // the radio leaves at and how far out the dust that shows them reaches
  beam: ['light', 'lag', 'height', 'reach'],
  // Past that height, the edge: the cosine and sine of the angle it heads to, the closest its straight line passes the
  // star's middle; under it, sin^2 of the edge over the distance far from the star (F(r_s / R_LC) / R_LC)
  beamEdge: ['cos', 'sin', 'bend', 'open'],
  // The star: r_s over its radius for its field, whatever Surface Bend draws, and the camera's distance
  beamStar: ['well', 'camera']
} as const satisfies UniformRows

/** The beams' shape round a star, laid by layBeamShape. */
export interface BeamShape {
  // 1 / the light cylinder's radius, a turn against the spin below 0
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

/** The light cylinder's radius of a star of `period` seconds, `well` deep, in its radii: c P / 2 pi. */
export const lightCylinder = (period: number, well: number) => LIGHT_KM_S * period / (2 * Math.PI) * well / PULSAR_RS_KM

/** The height a pulsar's radio leaves at (Kijak and Gil 2003), km: its period, seconds, and its dipole's 10^gauss. */
export function emissionHeight (period: number, logGauss: number) {
  const braking = (10 ** logGauss / BRAKING_GAUSS) ** 2 / period
  return HEIGHT_KM * (braking / 1e-15) ** HEIGHT_BRAKING * period ** HEIGHT_PERIOD
}

/**
 * How far round the star a ray turns from `from` radii out to far away, in radians, one that leaves there at the
 * angle `lean` from the radius as the static observer sees it: the null geodesic, integral of du / sqrt(1 / b^2 - u^2
 * + well u^3) from 0 to 1 / from.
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
 * How far round the star's axis past its pole, in radians, a beam is seen `r` radii out by a camera `camera` radii
 * off, at a place whose angle at the star's middle from the line to the camera has the cosine `toward`: the lead of
 * its light over the light of the surface under it, less what the beam trails. The GLSL twin is beamTurn.
 */
export function beamTurn (r: number, toward: number, camera: number, shape: BeamShape) {
  const lead = (at: number) => at * (2 * camera * toward - at) / (camera + Math.sqrt(Math.max(camera * camera + at * at - 2 * camera * at * toward, 0)))
  const beyond = Math.max(r - shape.height, 0)
  return shape.lag * (lead(r) - lead(1) - beyond * beyond / r)
}

/**
 * The square of the way (a chord of the unit sphere) from the direction `x`, `y`, `z` to the beam's axis as it is seen
 * `r` radii out, the north beam's with `pole` 1 and the south's with -1; the rest beamShare's arguments. Each is taken
 * to its own axis: 4 less the other's is the difference of two near numbers, a float's rounding of a narrow beam's edge.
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
 * The light a ray of the camera gathers from both beams, before their brightness: `right`, `up` the way across the
 * picture it passes the star's middle, `sine` and `cosine` its angle from the star's direction as a static camera
 * there sees it, `depth` how deep the star's gravity bends it (Surface Bend's share of the well), `beam` Beaming,
 * `blur` the square of the width a pixel spreads it to. The GLSL twin is beamLight, whose comments tell its steps;
 * `fine` cuts them for a law that holds both to the sum.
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

// The beams' own GLSL, joined after the lens's (cameraRay) in the programs with a neutron star
export const PULSAR_UNIFORMS = `${declareRows(BEAM_ROWS)}
  uniform vec3 u_beamColor;      // the colour a pulsar's radio beams are drawn in`

export const PULSAR_GLSL = `#ifdef NEUTRON_STAR
  // 2 (1 - cos) of the angle of a beam's edge from its axis r star radii out (pulsar_beam.ts): under the height the
  // radio leaves at, the last open line of the star's dipole, whose radial field its gravity raises F times (Wasserman
  // and Shapiro, dipoleRadial in star_surface.ts, by its series where the closed form is a small difference); over it,
  // the straight line on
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

  // The lead of light from r out over light from the star's middle, toward the cosine of its angle at the star from the
  // line to the camera
  float beamLead (float r, float toward) {
    float d = u_beamStar_camera;
    return r * (2.0 * d * toward - r) / (d + sqrt(max(d * d + r * r - 2.0 * d * r * toward, 0.0)));
  }

  // How far round the axis past its pole a beam is seen r out: the lead of its light over that of the surface under it,
  // less what the beam trails since its light left the height, as light and turned on by the height's own speed
  float beamTurn (float r, float toward) {
    float beyond = max(r - u_beam_height, 0.0);
    return u_beam_lag * (beamLead(r, toward) - beamLead(1.0, toward) - beyond * beyond / r);
  }

  // The light a ray gathers from both beams, before their brightness. "across" is the way over the picture it passes
  // the star's middle (right, up), sine and cosine its angle from the star's direction as a static camera there sees it;
  // "spin" the axis the star turns about and "magnet" its magnetic north pole, both right, up and toward the camera as
  // seen from the star. The ray is the null geodesic of the star's gravity as Surface Bend draws it, u = 1 / r and v its
  // slope along phi / b, phi the angle round the star and b its impact parameter, by which a ray at the star's middle
  // is no special case: u'' = b^2 (1.5 well u^2 - u), the straight part turned whole a step and the pull a kick at its
  // two ends. A length along it is r^2 of that measure, which the light's thinning by 1 / r^2 takes. A step is a third
  // of the beam's edge inside one, and as far as the nearer one can come outside, by the rate the ray and the beam's
  // own turn along it move against each other; it ends on the star's surface, or where the dust does. A beam thinner
  // than a pixel is drawn as wide as one ("blur", the square of that width at the star, in its radii), its light over
  // that width, so it runs whole and as bright as it covers
  float beamLight (vec2 across, float sine, float cosine, float blur, vec3 spin, vec3 magnet) {
    float d = u_beamStar_camera;
    float well = u_neutronBend_depth;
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
      // The place's way from the star, and from it to each beam's axis
      vec3 way = vec3(s * across, c);
      vec3 axis = still + cos(turn) * first + sin(turn) * second;
      float north = dot(way - axis, way - axis);
      float south = dot(way + axis, way + axis);
      float width = beamWidth(r) + blur * u * u;
      float light = (exp2(-EDGE_STOPS * north / width) + exp2(-EDGE_STOPS * south / width)) / width *
        exp(-(r / u_beam_reach) * (r / u_beam_reach)) * pow(1.0 - well * u, 0.5 * u_particleBeam);
      total += 0.5 * (light + last) * dt;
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

  // The light of a pulsar's two beams at a point of the picture: along the camera's ray through it, or, while the camera
  // moves with the growth, along the static camera's that takes its path (neutronPlace). All the camera sees comes in
  // bluer by its own climb out of the holes' wells
  vec3 pulsarBeams (vec2 devicePx, float px) {
    vec3 ray = normalize(cameraRay(devicePx));
    vec3 seen = vec3(dot(ray, u_holeRight), -dot(ray, u_holeDown), dot(ray, u_holeAhead));
    if (u_neutronCamera_carry > 0.0) seen = normalize(vec3(seen.xy, seen.z + u_neutronCamera_carry));
    float sine = length(seen.xy);
    float pixel = BEAM_PIXELS * px * u_beamStar_camera / (u_skyLens_focal * u_pixelRatio);
    float light = beamLight(seen.xy / max(sine, 0.000001), sine, seen.z, pixel * pixel, u_neutronSpin, u_neutronMagnet);
    return screenLight(u_beamColor) * (u_beam_light * light * shiftLight(u_cameraClimb, u_particleBeam));
  }
#endif`.replace(/BEAM_STEPS/g, String(BEAM_STEPS))
  .replace(/BEAM_OUT/g, BEAM_OUT.toFixed(1))
  .replace(/BEAM_PIXELS/g, BEAM_PIXELS.toFixed(1))
  .replace(/EDGE_STOPS/g, Math.log2(EDGE_LIGHT).toFixed(8))

// What the beams hand the composite (CompositeSettings of particle_renderer.ts holds it)
export interface BeamLaid {
  // The factor their light is drawn by (0: none), their shape, how far out the dust that shows them reaches, the
  // camera's distance and their colour, the screen's numbers
  beamLight: number
  beamShape: BeamShape
  beamReach: number
  beamCamera: number
  beamColor: SceneColor
}

/**
 * What measure() says of a frame's beams (PulsarMeasure of scene_measure.ts): their shape, and the share of its
 * middle's light the nearer sends the camera, its axes seen as the composite sees them, along the line to the star.
 */
export function measurePulsar (
  composite: BeamLaid & { holeX: number, holeY: number, neutronSpin: Float64Array, neutronMagnet: Float64Array },
  settings: { focal: number, vanishX: number, vanishY: number }
) {
  if (!(composite.beamLight > 0)) return NO_PULSAR
  const looks = new Float64Array(9)
  const spin = new Float64Array(3)
  const magnet = new Float64Array(3)
  holeFrame(composite.holeX - settings.vanishX, composite.holeY - settings.vanishY, settings.focal, looks)
  seenAtHole(looks, composite.neutronSpin, spin)
  seenAtHole(looks, composite.neutronMagnet, magnet)
  const shape = composite.beamShape
  return {
    cylinder: 1 / Math.abs(shape.lag),
    height: shape.height,
    opening: shape.opening / DEGREE,
    flux: Math.abs(beamShare(0, 0, 1, composite.beamCamera, composite.beamCamera, spin, magnet, shape))
  }
}

/**
 * Lays a frame's radio beams, once its neutron star is laid (layNeutronFace): `well` how deep the surface lies (0: no
 * star shown), `depth` as Surface Bend draws it, `starSeen` its rim in shadow radii and `reachSeen` the rim's impact
 * parameter over the camera's distance (neutronReach).
 */
export function layPulsarBeams (composite: BeamLaid, state: SimulationSettings, well: number, depth: number, starSeen: number, reachSeen: number) {
  composite.beamLight = 0
  if (!(state.neutronBeam > 0) || !(well > 0) || !(reachSeen > 0)) return
  const shape = layBeamShape(state.neutronPeriod, state.neutronField, state.neutronBeamHeight, well, state.neutronTurn, composite.beamShape)
  // The star's radius as it is drawn, in shadow radii: its rim's, less what its gravity widens it by
  const drawn = Math.sqrt(1 - depth)
  composite.beamReach = Math.max(state.neutronBeamReach / (starSeen * drawn), 0.01)
  composite.beamCamera = 1 / (reachSeen * drawn)
  // The middle seen from the side LIT_AT out gathers sqrt(pi / ln(EDGE_LIGHT)) / (r edge) of the sum
  composite.beamLight = state.neutronBeam ** SCREEN_GAMMA * LIT_AT * Math.sqrt(beamWidth(LIT_AT, shape) * Math.log(EDGE_LIGHT) / Math.PI)
  readSceneColor(composite.beamColor, state.neutronBeamColor)
}
