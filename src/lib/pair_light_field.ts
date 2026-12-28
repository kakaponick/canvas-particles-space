// The field of two holes as light takes it: the metric of pair_metric.ts, each hole heard from its retarded moment
// everywhere, and the flow of light's place and momentum through it by Hamilton's equations. One text, read by the rays
// the picture is laid by (pair_rays_glsl.ts) and by a blast's echo round the pair (blast_echo_moving.ts); how a hole's
// moment is found is its reader's own. Laws: docs/scene/pair_light.md.
//
// - A reader hands the field, for each hole, what its place hears of it: "from" the place as from the hole moved on
//   evenly since, "speed" the hole's then and "fall" its rate, "later" how the moment heard moves with the place, "line"
//   the pair's then and "runs" its rate, and the light's "delay" from it.
// - Nothing here knows the pair's orbit, its clock or how fast the light runs beside the world's.
// Lengths in the main hole's r_s, time in r_s / c.

// One hole's still field as light takes it, Kerr's
export const LIGHT_KERR_GLSL = `  // pairKerr's field of one hole, each distance's inverse taken once and multiplied: four divisions where pairKerr's
  // text writes some twenty, a division the card's slowest arithmetic
  void lightKerr (vec3 from, float size, float least, vec3 spin, out vec3 n, out float r, out vec3 kerr, out vec3 m, out vec3 lapse,
    out vec4 parts, out vec4 byR, out vec4 byJ) {
    float placed = max(length(from), 0.000001);
    n = from * (1.0 / placed);
    r = max(placed, least);
    float inR = 1.0 / r;
    kerr = 0.5 * size * spin;
    float j = r * dot(n, kerr);
    float a2 = dot(kerr, kerr);
    float rr = r * r;
    float inRR = inR * inR;
    float inR4 = inRR * inRR;
    float jj = j * j;
    float sigma = rr + jj * inRR;
    float inSigma = 1.0 / sigma;
    float delta = rr - size * r + a2;
    float sigmaR = 2.0 * r - 2.0 * jj * inRR * inR;
    float sigmaJ = 2.0 * j * inRR;
    float h = size * r * inSigma;
    float hR = (size - h * sigmaR) * inSigma;
    float hJ = -h * sigmaJ * inSigma;
    float inDelta = inRR / delta;
    float g = (size * r - a2) * inDelta;
    float gR = (size - g * ((2.0 * r - size) * rr + 2.0 * r * delta)) * inDelta;
    float phi = size * inSigma * inR;
    m = cross(kerr, n) * r;
    lapse = vec3(1.0 - h, -hR, -hJ);
    parts = vec4(sigma * g, jj * inR4, (1.0 + h) * inR4, phi);
    byR = vec4(sigmaR * g + sigma * gR, -4.0 * jj * inR4 * inR, hR * inR4 - 4.0 * (1.0 + h) * inR4 * inR, -phi * (sigma + r * sigmaR) * inSigma * inR);
    byJ = vec4(sigmaJ * g, 2.0 * j * inR4, hJ * inR4, -phi * sigmaJ * inSigma);
  }`

// What a hole's field is where the light stands, handed from pairRayHole to pairRayPush: the types and names, each
// hole's with its number after it
const KEPT = {
  still: [['vec3', 'n'], ['float', 'r'], ['vec4', 'boost'], ['vec2', 'wells'], ['vec4', 'stretch']],
  spun: [['vec3', 'n'], ['float', 'r'], ['vec4', 'boost'], ['vec3', 'kerr'], ['vec3', 'whirl'], ['vec3', 'lapse'], ['vec4', 'parts'], ['vec4', 'byR'], ['vec4', 'byJ']]
} as const
const declared = (spun: boolean, hole: number) => KEPT[spun ? 'spun' : 'still'].map(([type, name]) => `${type} ${name}${hole};`).join(' ')
export const lightHanded = (spun: boolean, hole: number) => KEPT[spun ? 'spun' : 'still'].map(([, name]) => `${name}${hole}`).join(', ')
const named = (spun: boolean) => KEPT[spun ? 'spun' : 'still'].map(([, name]) => name).join(', ')
const taken = (spun: boolean, how: string) => KEPT[spun ? 'spun' : 'still'].map(([type, name]) => `${how}${type} ${name}`).join(', ')

// A hole's field: laid into the metric, and its push on the light. "own0" and "own" are the light's velocity in the
// hole's frame, and their changes "turned0" and "turned" what the hole's fall makes of them
const STILL_HOLE = `  // The part of a hole's field at "from" it, moving at "speed", added to the metric: "n" and "r" in its own frame,
  // "boost" gamma, kappa, gamma^2 and n . v, "wells" q = s / r and P = s / (r - s), "stretch" the way P lies along (its
  // time's part x). Returns its own part of -g_00
  float pairRayHole (vec3 from, vec3 speed, float size, vec4 spin, inout vec3 shift, inout vec3 even, inout vec3 odd, ${taken(false, 'out ')}) {
    float squared = 1.0 / (1.0 - dot(speed, speed));
    float gamma = sqrt(squared);
    float kappa = squared / (gamma + 1.0);
    vec3 own = from + kappa * dot(speed, from) * speed;
    r = length(own);
    n = own / r;
    r = max(r, spin.w);
    float along = dot(speed, n);
    boost = vec4(gamma, kappa, squared, along);
    wells = size / vec2(r, r - size);
    stretch = vec4(-gamma * along, n + kappa * along * speed);
    float wide = wells.x * squared;
    vec3 a = wells.y * stretch.yzw;
    vec3 b = wide * speed;
    shift += a * stretch.x - b;
    even += a * stretch.yzw + b * speed;
    odd += a * stretch.zwy + b * speed.yzx;
    return wide + wells.y * stretch.x * stretch.x;
  }

  // The slope in a hole's own frame of half its part of g U U, U ("own0", "own"), and into "changes" what that half
  // changes by as U does by ("turned0", "turned")
  vec3 pairRayStill (float own0, vec3 own, float turned0, vec3 turned, ${taken(false, '')}, out float changes) {
    float inR = 1.0 / r;
    float outward = dot(n, own);
    float across = wells.y * inR;
    // P' = -P^2 / s, and s = q r
    float slopes = 0.5 * wells.y * wells.y / (wells.x * r) + across;
    changes = wells.x * own0 * turned0 + wells.y * outward * dot(n, turned);
    return n * (-0.5 * wells.x * inR * own0 * own0 - outward * outward * slopes) + own * (outward * across);
  }

  // The energy and the momentum light going along "own" in the hole's frame has were the hole alone, back in time; the
  // momentum's stretch along the radius left out, which turns nothing
  vec4 pairRayHeld (vec3 own, ${taken(false, '')}) {
    float outward = dot(n, own);
    return vec4(-sqrt((1.0 - wells.x) * (dot(own, own) + wells.y * outward * outward)), own);
  }`

const SPUN_HOLE = `${LIGHT_KERR_GLSL}

  // The part of a spinning hole's field at "from" it, moving at "speed", added to the metric: "n" and "r" in its own
  // frame, "boost" gamma, kappa, gamma^2 and n . v, the rest lightKerr's. Returns its own part of -g_00
  float pairRayHole (vec3 from, vec3 speed, float size, vec4 spin, inout vec3 shift, inout vec3 even, inout vec3 odd, ${taken(true, 'out ')}) {
    float squared = 1.0 / (1.0 - dot(speed, speed));
    float gamma = sqrt(squared);
    float kappa = squared / (gamma + 1.0);
    lightKerr(from + kappa * dot(speed, from) * speed, size, spin.w, spin.xyz, n, r, kerr, whirl, lapse, parts, byR, byJ);
    float along = dot(speed, n);
    float round = dot(speed, whirl);
    boost = vec4(gamma, kappa, squared, along);
    vec4 k = vec4(-gamma * along, n + kappa * along * speed);
    vec4 l = vec4(-gamma * round, whirl + kappa * round * speed);
    float wide = (1.0 - lapse.x + parts.y) * squared;
    vec3 a = parts.x * k.yzw;
    vec3 b = wide * speed;
    vec3 c = parts.z * l.yzw + (parts.w * gamma) * speed;
    vec3 d = (parts.w * gamma) * l.yzw;
    shift += a * k.x - b + l.yzw * (parts.z * l.x - parts.w * gamma) + speed * (parts.w * gamma * l.x);
    even += a * k.yzw + b * speed + c * l.yzw + d * speed + parts.y;
    odd += a * k.zwy + b * speed.yzx + c * l.zwy + d * speed.yzx;
    return wide - parts.y + parts.x * k.x * k.x + parts.z * l.x * l.x - 2.0 * parts.w * gamma * l.x;
  }

  // The slope in a hole's own frame of half its part of g U U, U ("own0", "own"), and into "changes" what that half
  // changes by as U does by ("turned0", "turned")
  vec3 pairRayStill (float own0, vec3 own, float turned0, vec3 turned, ${taken(true, '')}, out float changes) {
    float outward = dot(n, own);
    float round = dot(whirl, own);
    float whole = dot(own, own);
    float carried = parts.z * round - own0 * parts.w;
    changes = ((1.0 - lapse.x) * own0 - parts.w * round) * turned0 + parts.x * outward * dot(n, turned) + parts.y * dot(own, turned) + carried * dot(whirl, turned);
    float byRadius = 0.5 * (-lapse.y * own0 * own0 + byR.x * outward * outward + byR.y * whole + byR.z * round * round) - own0 * byR.w * round;
    float bySpin = 0.5 * (-lapse.z * own0 * own0 + byJ.x * outward * outward + byJ.y * whole + byJ.z * round * round) - own0 * byJ.w * round;
    float across = parts.x * outward / r;
    return n * (byRadius - across * outward) + kerr * bySpin + own * across + carried * cross(own, kerr);
  }

  // The energy and the momentum light going along "own" in the hole's frame has were the hole alone, back in time; the
  // momentum's stretch along the radius left out, which turns nothing
  vec4 pairRayHeld (vec3 own, ${taken(true, '')}) {
    float round = dot(whirl, own);
    float outward = dot(n, own);
    float leans = parts.w * round;
    float own0 = (-leans - sqrt(leans * leans + lapse.x * (dot(own, own) * (1.0 + parts.y) + parts.x * outward * outward + parts.z * round * round))) / lapse.x;
    return vec4(lapse.x * own0 + parts.w * round, own * (1.0 + parts.y) + whirl * (parts.z * round - parts.w * own0));
  }`

const push = (spun: boolean, closes: boolean) => `  // One hole's push on light of the four-velocity (time, going): the slope of its half of g U U, by the place and by the
  // moment the hole is heard at. "held" the slope of its own part of -g_00
  vec3 pairRayPush (float time, vec3 going, vec3 from, vec3 speed, vec3 fall, vec3 later, float delay, ${taken(spun, '')}, out vec3 held) {
    float runs = dot(speed, going);
    float changes;
    float changed;
${closes ? `    // How gamma and kappa change as the hole's speed does
    vec2 grows = boost.x * boost.z * dot(speed, fall) * vec2(1.0, boost.x * (boost.x + 2.0) / ((boost.x + 1.0) * (boost.x + 1.0)));
` : ''}    // The hole falls, so it is heard from a place and at a velocity that change with the moment
    vec3 slope = pairRayStill(boost.x * (time - runs), going + (boost.y * runs - boost.x * time) * speed, -boost.x * dot(fall, going)${closes ? ' + grows.x * (time - runs)' : ''},
      boost.y * (dot(fall, going) * speed + runs * fall) - boost.x * time * fall${closes ? ' + (grows.y * runs - grows.x * time) * speed' : ''}, ${named(spun)}, changes);
    held = 2.0 * pairRayStill(boost.x, -boost.x * speed, ${closes ? 'grows.x' : '0.0'}, -boost.x * fall${closes ? ' - grows.x * speed' : ''}, ${named(spun)}, changed);
    vec3 carried = boost.y * (dot(fall, from) * speed + dot(speed, from) * fall)${closes ? ' + grows.y * dot(speed, from) * speed' : ''};
    changes += dot(slope, carried);
    changed = 2.0 * changed + dot(held, carried);
    slope += boost.y * dot(speed, slope) * speed;
    held += boost.y * dot(speed, held) * speed;
    held += (changed - delay * dot(fall, held)) * later;
    return slope + (changes - delay * dot(fall, slope)) * later;
  }

  // How light of the four-velocity (time, going) goes about a hole: r times its momentum across the radius over its
  // energy, in the hole's frame, a vector square to its plane as long as its impact parameter; and its way outward. The
  // energy is what light going that way has beside the hole alone: in the other's well every clock and length is another,
  // and by the energy it has far off a shadow's edge stood 4 px out at Distance 8
  vec4 pairRayAbout (float time, vec3 going, vec3 speed, ${taken(spun, '')}) {
    float runs = dot(speed, going);
    vec3 own = going + (boost.y * runs - boost.x * time) * speed;
    vec4 has = pairRayHeld(own, ${named(spun)});
    return vec4(cross(n * r, has.yzw) / has.x, dot(n, own));
  }`

/** What a reader of the field writes of its own: the flow's signature up to the pair it reads, how each hole is heard, the
 * two holes' spins (chi along each axis, the nearest a distance from it is taken) and what follows the flow's last line */
export interface LightFlowText {
  head: string
  heard: string
  spins: readonly [string, string]
  tail: string
}
/**
 * pairRayFlow: the velocity of light by its parameter and its clock's rate, back in time, and into "push" the slope its
 * momentum "p" follows, "near" the distance from each hole in its own frame. "head" names "p", "holes" (each one's place
 * along the line and its r_s) and the outs; "heard" lays the numbers with 1 and 2 after them and "delays"
 */
export const lightFlowGlsl = (spun: boolean, { head, heard, spins, tail }: LightFlowText) => `${head}
    vec3 from1; vec3 speed1; vec3 fall1; vec3 line1; vec3 runs1; vec3 later1; ${declared(spun, 1)}
    vec3 from2; vec3 speed2; vec3 fall2; vec3 line2; vec3 runs2; vec3 later2; ${declared(spun, 2)}
    vec2 delays;
${heard}
    // The metric: the shift, the space's rows ("even" xx, yy, zz and "odd" xy, yz, zx) and each hole's part of -g_00
    vec3 shift = vec3(0.0);
    vec3 even = vec3(1.0);
    vec3 odd = vec3(0.0);
    vec2 held;
    held.x = pairRayHole(from1, speed1, holes.z, ${spins[0]}, shift, even, odd, ${lightHanded(spun, 1)});
    held.y = pairRayHole(from2, speed2, holes.w, ${spins[1]}, shift, even, odd, ${lightHanded(spun, 2)});
    near = vec2(r1, r2);
    // What the two share of it
    float in1 = inversesqrt(dot(from1, from1));
    float in2 = inversesqrt(dot(from2, from2));
    vec3 m1 = from1 * in1;
    vec3 m2 = from2 * in2;
    // The line between them as it stood when each is heard, by its nearness
    float nearer = delays.y * delays.y / dot(delays, delays);
    vec3 line = mix(line2, line1, nearer);
    vec3 moves = (delays.x * delays.y * 2.0 / (dot(delays, delays) * dot(delays, delays))) * (delays.y * later1 - delays.x * later2);
    float inLine = inversesqrt(dot(line, line));
    float inGap = inLine / (holes.y - holes.x);
    line *= inLine;
    float across = 0.5 * holes.z * holes.w;
    float k = dot(m1, m2);
    vec2 squares = vec2(in1 * in1, in2 * in2);
    float both = squares.x + squares.y;
    vec2 lies = vec2(-dot(line, m1), dot(line, m2));
    float lapse = (1.0 - held.x) * (1.0 - held.y) + across * (inGap * (in1 + in2) - k * both + dot(lies, squares));
    // The space solved for the shift and the momentum: "even" xx, yy, zz and "odd" xy, yz, zx
    vec3 cEven = even.yzx * even.zxy - odd.yzx * odd.yzx;
    vec3 cOdd = odd.yzx * odd.zxy - odd * even.zxy;
    float whole = 1.0 / (even.x * cEven.x + odd.x * cOdd.x + odd.z * cOdd.z);
    vec3 leans = whole * (cEven * shift + cOdd * shift.yzx + cOdd.zxy * shift.zxy);
    vec3 going = whole * (cEven * p + cOdd * p.yzx + cOdd.zxy * p.zxy);
    float ticks = -sqrt(max(dot(p, going), 0.0) / max(lapse + dot(shift, leans), 0.000001));
    going -= leans * ticks;
    // The slope of g U U / 2
    vec3 held1;
    vec3 held2;
    push = pairRayPush(ticks, going, from1, speed1, fall1, later1, delays.x, ${lightHanded(spun, 1)}, held1) +
      pairRayPush(ticks, going, from2, speed2, fall2, later2, delays.y, ${lightHanded(spun, 2)}, held2);
    vec3 shared1 = m1 * (squares.x * (2.0 * k * in1 - inGap) - 3.0 * lies.x * squares.x * in1 + k * both * in1) - m2 * (both * in1) - line * (squares.x * in1);
    vec3 shared2 = m2 * (squares.y * (2.0 * k * in2 - inGap) - 3.0 * lies.y * squares.y * in2 + k * both * in2) - m1 * (both * in2) + line * (squares.y * in2);
    vec3 shared = shared1 + shared2 - delays.x * dot(fall1, shared1) * later1 - delays.y * dot(fall2, shared2) * later2;
    // What they share follows that line too: its slope by the line, and the line's by the place
    vec3 lined = m2 * squares.y - m1 * squares.x;
    lined = inLine * (lined - (dot(lined, line) + inGap * (in1 + in2)) * line);
    shared += nearer * dot(lined, runs1) * later1 + (1.0 - nearer) * dot(lined, runs2) * later2 + dot(lined, line1 - line2) * moves;
    push -= 0.5 * ticks * ticks * (held.y * held1 + held.x * held2 + across * shared);
${tail}    return vec4(going, ticks);
  }`
/**
 * The functions it calls. `closes`: the holes' speeds change along their paths, as on a circle they do not, and gamma with
 * them; the picture's rays leave that out, 0.003 r_s of a place on the sheet at Inspiral 1 round the closest pair and 0.5
 * some 6 r_s / c before a merger at Inspiral 30 (pair_rays.ts holds their simplification)
 */
export const lightHolesGlsl = (spun: boolean, closes = false) => `${spun ? SPUN_HOLE : STILL_HOLE}

${push(spun, closes)}`

// The same field in TypeScript, for the main thread's own rays and the laws: Kerr's own field for either hole, at no spin
// Schwarzschild's. Twin: lightFlowGlsl's text with PAIR_SPINS' hole; scripts/mirrors/rows.mjs holds the two together
// ("pairRayFlow"), scripts/laws/echo.mjs both to the metric of pair_metric.ts in differences.

/**
 * What a place hears of the pair, three numbers a hole and the main one's first: the place from the hole as from one moved
 * on evenly since it is heard, the hole's velocity then and its rate, how the moment heard moves with the place, the line
 * from the main hole to the second then and its rate; then the light's delay from each, their r_s, their spins (chi along
 * the axis) and the nearest a distance from each is taken
 */
export const LIGHT_HEARD = { from: 0, speeds: 6, falls: 12, later: 18, lines: 24, runs: 30, delays: 36, sizes: 38, spins: 40, floors: 46, length: 48 } as const
/** Light's flow: its velocity by its parameter and its clock's rate, the slope its momentum follows, the holes' distances */
export const LIGHT_FLOW = { going: 0, ticks: 3, push: 4, near: 7, length: 9 } as const

// A hole's own field where the light stands (pairRayHole): n, r, gamma, kappa, n . v, J, the whirl, the lapse with its two
// slopes, the space's parts and their slopes by r and by J . x
const O = { n: 0, r: 3, gamma: 4, kappa: 5, along: 6, kerr: 7, whirl: 10, lapse: 13, parts: 16, byR: 20, byJ: 24, length: 28 } as const
const owns = [new Float64Array(O.length), new Float64Array(O.length)]
const shift = new Float64Array(3)
const even = new Float64Array(3)
const odd = new Float64Array(3)
const held = new Float64Array(2)
// What the two share: 1 / the distances, the ways from each, the line and 1 over it, k, the squares, their sum, the ways
// along the line, the line's share heard with the main hole, the metric's lapse; and the space's inverse, "even" and "odd"
const near1 = new Float64Array(3)
const near2 = new Float64Array(3)
const between = new Float64Array(3)
let in1 = 0
let in2 = 0
let inGap = 0
let nearness = 0
let lapse = 0
const solveEven = new Float64Array(3)
const solveOdd = new Float64Array(3)
const slope = new Float64Array(3)
const heldSlope = new Float64Array(3)
const heldSlopes = new Float64Array(6)
const pushes = new Float64Array(3)
const lined = new Float64Array(3)

function layOwn (heard: ArrayLike<number>, a: number) {
  const o = owns[a]
  const i = 3 * a
  const H = LIGHT_HEARD
  const vx = heard[H.speeds + i]
  const vy = heard[H.speeds + i + 1]
  const vz = heard[H.speeds + i + 2]
  const squared = 1 / (1 - (vx * vx + vy * vy + vz * vz))
  const gamma = Math.sqrt(squared)
  const kappa = squared / (gamma + 1)
  const lean = kappa * (vx * heard[H.from + i] + vy * heard[H.from + i + 1] + vz * heard[H.from + i + 2])
  const x = heard[H.from + i] + lean * vx
  const y = heard[H.from + i + 1] + lean * vy
  const z = heard[H.from + i + 2] + lean * vz
  const size = heard[H.sizes + a]
  const placed = Math.max(Math.sqrt(x * x + y * y + z * z), 1e-6)
  const nx = x / placed
  const ny = y / placed
  const nz = z / placed
  const r = Math.max(placed, heard[H.floors + a])
  const jx = 0.5 * size * heard[H.spins + i]
  const jy = 0.5 * size * heard[H.spins + i + 1]
  const jz = 0.5 * size * heard[H.spins + i + 2]
  const j = r * (nx * jx + ny * jy + nz * jz)
  const a2 = jx * jx + jy * jy + jz * jz
  const inR = 1 / r
  const rr = r * r
  const inRR = inR * inR
  const inR4 = inRR * inRR
  const jj = j * j
  const sigma = rr + jj * inRR
  const inSigma = 1 / sigma
  const delta = rr - size * r + a2
  const sigmaR = 2 * r - 2 * jj * inRR * inR
  const sigmaJ = 2 * j * inRR
  const h = size * r * inSigma
  const hR = (size - h * sigmaR) * inSigma
  const hJ = -h * sigmaJ * inSigma
  const inDelta = inRR / delta
  const g = (size * r - a2) * inDelta
  const gR = (size - g * ((2 * r - size) * rr + 2 * r * delta)) * inDelta
  const phi = size * inSigma * inR
  const mx = (jy * nz - jz * ny) * r
  const my = (jz * nx - jx * nz) * r
  const mz = (jx * ny - jy * nx) * r
  const p0 = sigma * g
  const p1 = jj * inR4
  const p2 = (1 + h) * inR4
  o[O.n] = nx
  o[O.n + 1] = ny
  o[O.n + 2] = nz
  o[O.r] = r
  o[O.gamma] = gamma
  o[O.kappa] = kappa
  o[O.kerr] = jx
  o[O.kerr + 1] = jy
  o[O.kerr + 2] = jz
  o[O.whirl] = mx
  o[O.whirl + 1] = my
  o[O.whirl + 2] = mz
  o[O.lapse] = 1 - h
  o[O.lapse + 1] = -hR
  o[O.lapse + 2] = -hJ
  o[O.parts] = p0
  o[O.parts + 1] = p1
  o[O.parts + 2] = p2
  o[O.parts + 3] = phi
  o[O.byR] = sigmaR * g + sigma * gR
  o[O.byR + 1] = -4 * jj * inR4 * inR
  o[O.byR + 2] = hR * inR4 - 4 * (1 + h) * inR4 * inR
  o[O.byR + 3] = -phi * (sigma + r * sigmaR) * inSigma * inR
  o[O.byJ] = sigmaJ * g
  o[O.byJ + 1] = 2 * j * inR4
  o[O.byJ + 2] = hJ * inR4
  o[O.byJ + 3] = -phi * sigmaJ * inSigma
  const along = vx * nx + vy * ny + vz * nz
  const round = vx * mx + vy * my + vz * mz
  o[O.along] = along
  const k0 = -gamma * along
  const l0 = -gamma * round
  const wide = (h + p1) * squared
  const whirls = phi * gamma
  for (let c = 0; c < 3; c++) {
    const d = (c + 1) % 3
    const v = heard[H.speeds + i + c]
    const w = heard[H.speeds + i + d]
    const k = o[O.n + c] + kappa * along * v
    const l = o[O.whirl + c] + kappa * round * v
    const kNext = o[O.n + d] + kappa * along * w
    const lNext = o[O.whirl + d] + kappa * round * w
    shift[c] += p0 * k * k0 - wide * v + l * (p2 * l0 - whirls) + v * whirls * l0
    even[c] += p0 * k * k + wide * v * v + (p2 * l + whirls * v) * l + whirls * l * v + p1
    odd[c] += p0 * k * kNext + wide * v * w + (p2 * l + whirls * v) * lNext + whirls * l * w
  }
  held[a] = wide - p1 + p0 * k0 * k0 + p2 * l0 * l0 - 2 * whirls * l0
}

// The metric where the light stands, by what it hears
function layMetric (heard: ArrayLike<number>) {
  const H = LIGHT_HEARD
  shift.fill(0)
  even.fill(1)
  odd.fill(0)
  layOwn(heard, 0)
  layOwn(heard, 1)
  in1 = 1 / Math.sqrt(heard[H.from] ** 2 + heard[H.from + 1] ** 2 + heard[H.from + 2] ** 2)
  in2 = 1 / Math.sqrt(heard[H.from + 3] ** 2 + heard[H.from + 4] ** 2 + heard[H.from + 5] ** 2)
  const d1 = heard[H.delays]
  const d2 = heard[H.delays + 1]
  nearness = d2 * d2 / (d1 * d1 + d2 * d2)
  let gap = 0
  for (let c = 0; c < 3; c++) {
    near1[c] = heard[H.from + c] * in1
    near2[c] = heard[H.from + 3 + c] * in2
    between[c] = nearness * heard[H.lines + c] + (1 - nearness) * heard[H.lines + 3 + c]
    gap += between[c] * between[c]
  }
  inGap = 1 / Math.sqrt(gap)
  let k = 0
  let lies = 0
  for (let c = 0; c < 3; c++) {
    between[c] *= inGap
    k += near1[c] * near2[c]
    lies += between[c] * (near2[c] * in2 * in2 - near1[c] * in1 * in1)
  }
  const across = 0.5 * heard[H.sizes] * heard[H.sizes + 1]
  lapse = (1 - held[0]) * (1 - held[1]) + across * (inGap * (in1 + in2) - k * (in1 * in1 + in2 * in2) + lies)
}

/** The metric at a place by what it hears, laid out as pairMetric's (pair_metric.ts), into `out` */
export function lightMetric (heard: ArrayLike<number>, out: Float64Array | number[]) {
  layMetric(heard)
  out[0] = -lapse
  for (let c = 0; c < 3; c++) out[1 + c] = shift[c]
  out[4] = even[0]
  out[5] = odd[0]
  out[6] = odd[2]
  out[7] = even[1]
  out[8] = odd[1]
  out[9] = even[2]
}

/**
 * The momentum, its index down, of light moving at (x, y, z) by its parameter back in time: null, its clock the root that
 * runs back; into `out`
 */
export function lightMomentum (heard: ArrayLike<number>, x: number, y: number, z: number, out: Float64Array) {
  layMetric(heard)
  const px = even[0] * x + odd[0] * y + odd[2] * z
  const py = odd[0] * x + even[1] * y + odd[1] * z
  const pz = odd[2] * x + odd[1] * y + even[2] * z
  const leans = shift[0] * x + shift[1] * y + shift[2] * z
  const whole = x * px + y * py + z * pz
  const root = Math.sqrt(Math.max(leans * leans + lapse * whole, 0))
  const ticks = leans > 0 ? -whole / (leans + root) : (leans - root) / Math.max(lapse, 1e-6)
  out[0] = px + shift[0] * ticks
  out[1] = py + shift[1] * ticks
  out[2] = pz + shift[2] * ticks
}

// The slope in a hole's own frame of half its part of g U U into `slope`; returns what that half changes by as U does
function stillSlope (o: Float64Array, u0: number, x: number, y: number, z: number, t0: number, tx: number, ty: number, tz: number) {
  const nx = o[O.n]
  const ny = o[O.n + 1]
  const nz = o[O.n + 2]
  const mx = o[O.whirl]
  const my = o[O.whirl + 1]
  const mz = o[O.whirl + 2]
  const outward = nx * x + ny * y + nz * z
  const round = mx * x + my * y + mz * z
  const whole = x * x + y * y + z * z
  const p0 = o[O.parts]
  const p1 = o[O.parts + 1]
  const phi = o[O.parts + 3]
  const carried = o[O.parts + 2] * round - u0 * phi
  const byRadius = 0.5 * (-o[O.lapse + 1] * u0 * u0 + o[O.byR] * outward * outward + o[O.byR + 1] * whole + o[O.byR + 2] * round * round) - u0 * o[O.byR + 3] * round
  const bySpin = 0.5 * (-o[O.lapse + 2] * u0 * u0 + o[O.byJ] * outward * outward + o[O.byJ + 1] * whole + o[O.byJ + 2] * round * round) - u0 * o[O.byJ + 3] * round
  const across = p0 * outward / o[O.r]
  const inward = byRadius - across * outward
  const jx = o[O.kerr]
  const jy = o[O.kerr + 1]
  const jz = o[O.kerr + 2]
  slope[0] = nx * inward + jx * bySpin + x * across + carried * (y * jz - z * jy)
  slope[1] = ny * inward + jy * bySpin + y * across + carried * (z * jx - x * jz)
  slope[2] = nz * inward + jz * bySpin + z * across + carried * (x * jy - y * jx)
  return ((1 - o[O.lapse]) * u0 - phi * round) * t0 + p0 * outward * (nx * tx + ny * ty + nz * tz) + p1 * (x * tx + y * ty + z * tz) +
    carried * (mx * tx + my * ty + mz * tz)
}

// One hole's push on light of the four-velocity (time, x, y, z), added to `pushes`; the slope of its own part of -g_00
// into `heldSlopes`
function pushOf (heard: ArrayLike<number>, a: number, time: number, x: number, y: number, z: number) {
  const H = LIGHT_HEARD
  const o = owns[a]
  const i = 3 * a
  const gamma = o[O.gamma]
  const kappa = o[O.kappa]
  const vx = heard[H.speeds + i]
  const vy = heard[H.speeds + i + 1]
  const vz = heard[H.speeds + i + 2]
  const wx = heard[H.falls + i]
  const wy = heard[H.falls + i + 1]
  const wz = heard[H.falls + i + 2]
  const fx = heard[H.from + i]
  const fy = heard[H.from + i + 1]
  const fz = heard[H.from + i + 2]
  const delay = heard[H.delays + a]
  const runs = vx * x + vy * y + vz * z
  const falls = wx * x + wy * y + wz * z
  const bent = kappa * runs - gamma * time
  // How gamma and kappa change as the hole's speed does
  const grows = gamma ** 3 * (vx * wx + vy * wy + vz * wz)
  const kappaGrows = grows * gamma * (gamma + 2) / (gamma + 1) ** 2
  const along = kappa * falls + kappaGrows * runs - grows * time
  let changes = stillSlope(o, gamma * (time - runs), x + bent * vx, y + bent * vy, z + bent * vz, grows * (time - runs) - gamma * falls,
    along * vx + bent * wx, along * vy + bent * wy, along * vz + bent * wz)
  const sx = slope[0]
  const sy = slope[1]
  const sz = slope[2]
  let changed = 2 * stillSlope(o, gamma, -gamma * vx, -gamma * vy, -gamma * vz, grows, -gamma * wx - grows * vx, -gamma * wy - grows * vy, -gamma * wz - grows * vz)
  for (let c = 0; c < 3; c++) heldSlope[c] = 2 * slope[c]
  const vf = vx * fx + vy * fy + vz * fz
  const wf = wx * fx + wy * fy + wz * fz
  const carried = kappa * wf + kappaGrows * vf
  const cx = carried * vx + kappa * vf * wx
  const cy = carried * vy + kappa * vf * wy
  const cz = carried * vz + kappa * vf * wz
  changes += sx * cx + sy * cy + sz * cz
  changed += heldSlope[0] * cx + heldSlope[1] * cy + heldSlope[2] * cz
  const s = kappa * (vx * sx + vy * sy + vz * sz)
  const h = kappa * (vx * heldSlope[0] + vy * heldSlope[1] + vz * heldSlope[2])
  const px = sx + s * vx
  const py = sy + s * vy
  const pz = sz + s * vz
  const hx = heldSlope[0] + h * vx
  const hy = heldSlope[1] + h * vy
  const hz = heldSlope[2] + h * vz
  const late = changes - delay * (wx * px + wy * py + wz * pz)
  const lateHeld = changed - delay * (wx * hx + wy * hy + wz * hz)
  pushes[0] += px + late * heard[H.later + i]
  pushes[1] += py + late * heard[H.later + i + 1]
  pushes[2] += pz + late * heard[H.later + i + 2]
  heldSlopes[i] = hx + lateHeld * heard[H.later + i]
  heldSlopes[i + 1] = hy + lateHeld * heard[H.later + i + 1]
  heldSlopes[i + 2] = hz + lateHeld * heard[H.later + i + 2]
}

/** Light's flow back in time with the momentum `p`, by what its place hears, into `out` (LIGHT_FLOW). Allocates nothing */
export function lightFlow (heard: ArrayLike<number>, p: ArrayLike<number>, out: Float64Array) {
  const H = LIGHT_HEARD
  const F = LIGHT_FLOW
  layMetric(heard)
  let whole = 0
  for (let c = 0; c < 3; c++) {
    const d = (c + 1) % 3
    const e = (c + 2) % 3
    solveEven[c] = even[d] * even[e] - odd[d] * odd[d]
    solveOdd[c] = odd[d] * odd[e] - odd[c] * even[e]
  }
  whole = 1 / (even[0] * solveEven[0] + odd[0] * solveOdd[0] + odd[2] * solveOdd[2])
  let along = 0
  let leaning = 0
  for (let c = 0; c < 3; c++) {
    const d = (c + 1) % 3
    const e = (c + 2) % 3
    out[F.going + c] = whole * (solveEven[c] * p[c] + solveOdd[c] * p[d] + solveOdd[e] * p[e])
    slope[c] = whole * (solveEven[c] * shift[c] + solveOdd[c] * shift[d] + solveOdd[e] * shift[e])
    along += p[c] * out[F.going + c]
    leaning += shift[c] * slope[c]
  }
  const ticks = -Math.sqrt(Math.max(along, 0) / Math.max(lapse + leaning, 1e-6))
  for (let c = 0; c < 3; c++) out[F.going + c] -= slope[c] * ticks
  out[F.ticks] = ticks
  pushes.fill(0)
  const x = out[F.going]
  const y = out[F.going + 1]
  const z = out[F.going + 2]
  pushOf(heard, 0, ticks, x, y, z)
  pushOf(heard, 1, ticks, x, y, z)
  const s1 = in1 * in1
  const s2 = in2 * in2
  const both = s1 + s2
  let k = 0
  let lies1 = 0
  let lies2 = 0
  for (let c = 0; c < 3; c++) {
    k += near1[c] * near2[c]
    lies1 -= between[c] * near1[c]
    lies2 += between[c] * near2[c]
  }
  let fallen1 = 0
  let fallen2 = 0
  let leans = 0
  let ran1 = 0
  let ran2 = 0
  let parted = 0
  const own1 = s1 * (2 * k * in1 - inGap) - 3 * lies1 * s1 * in1 + k * both * in1
  const own2 = s2 * (2 * k * in2 - inGap) - 3 * lies2 * s2 * in2 + k * both * in2
  for (let c = 0; c < 3; c++) {
    fallen1 += heard[H.falls + c] * (near1[c] * own1 - near2[c] * both * in1 - between[c] * s1 * in1)
    fallen2 += heard[H.falls + 3 + c] * (near2[c] * own2 - near1[c] * both * in2 + between[c] * s2 * in2)
    lined[c] = near2[c] * s2 - near1[c] * s1
    leans += lined[c] * between[c]
  }
  for (let c = 0; c < 3; c++) {
    lined[c] = inGap * (lined[c] - (leans + inGap * (in1 + in2)) * between[c])
    ran1 += lined[c] * heard[H.runs + c]
    ran2 += lined[c] * heard[H.runs + 3 + c]
    parted += lined[c] * (heard[H.lines + c] - heard[H.lines + 3 + c])
  }
  const d1 = heard[H.delays]
  const d2 = heard[H.delays + 1]
  const square = d1 * d1 + d2 * d2
  const moves = 2 * d1 * d2 / (square * square)
  const across = 0.5 * heard[H.sizes] * heard[H.sizes + 1]
  for (let c = 0; c < 3; c++) {
    const later1 = heard[H.later + c]
    const later2 = heard[H.later + 3 + c]
    const shared = near1[c] * own1 - near2[c] * both * in1 - between[c] * s1 * in1 + near2[c] * own2 - near1[c] * both * in2 + between[c] * s2 * in2 -
      d1 * fallen1 * later1 - d2 * fallen2 * later2 +
      nearness * ran1 * later1 + (1 - nearness) * ran2 * later2 + parted * moves * (d2 * later1 - d1 * later2)
    out[F.push + c] = pushes[c] - 0.5 * ticks * ticks * (held[1] * heldSlopes[c] + held[0] * heldSlopes[3 + c] + across * shared)
  }
  out[F.near] = owns[0][O.r]
  out[F.near + 1] = owns[1][O.r]
}
