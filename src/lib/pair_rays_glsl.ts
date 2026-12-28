// Light round a pair of holes as the card follows it, back from the camera to the sky or into a hole: the text of the pass
// that lays a pair's rays (pair_rays_pass.ts). Laws: docs/scene/pair_light.md.
//
// - The metric is the pair's own (pair_metric.ts), each hole heard from its retarded moment everywhere, as the hole
//   moving on evenly from where it stood then: the field scripts/laws/pair_direct.mjs follows its reference through.
// - The state is the place and the momentum with its index down, dx / dl = g^-1 p and dp / dl = d(g U U / 2) / dx, so no
//   rate of the metric is asked for: light's own clock comes from its being null.
// - Each hole's part of the metric is its still field between two boosts, so g U U and its slope are worked out in the
//   hole's own frame: Schwarzschild's of rank two (its well, and its stretch along the radius), or Kerr's (PAIR_SPINS).
//   A hole that turns carries the field of the velocity it had when it is heard, and the slope takes that moment's too.
// - What the two share, the product of their wells and the terms of pairLapse, is laid along the line between them as it
//   stood when each is heard.
// Lengths in the main hole's r_s, time in r_s / c, places from the camera along its right, down and ahead.
import { CRITICAL_IMPACT } from './units'
import { lightFlowGlsl, lightHanded, lightHolesGlsl } from './pair_light_field'

/** The rows of u_pairRays, a vec4 each */
export const PAIR_RAYS = {
  // The pair's centre; the camera's moment, the pair as it stands being at 0
  centre: 0,
  // The way to the second hole from the main one at the moment 0, and the turn, radians a unit of time
  across: 1,
  // A quarter of a turn on, and how fast the fourth power of the gap falls by the pair's waves, a share of it a unit of
  // time: 0 for a pair on its circle
  ahead: 2,
  // Each hole's place along that way from the centre, and their r_s
  holes: 3,
  // How near each hole takes all light that comes in, and how near it the way a ray passes is told (pairRay)
  reach: 4,
  // The momentum of the light a camera at rest sees along a way: a row each of its product with the way, the rest in w
  camera: 5,
  // Each hole's spin, chi along its axis, and the nearest a distance from it is taken
  spins: 8,
  // Of a pair that closes (closingRun of pair_rays.ts): how much its top speed holds the closing back, the Orbit Floor as a
  // share of the gap at 0, the moment the two are one, and what the floor adds to the angle
  closes: 10,
  length: 11
} as const

const row = (at: number) => `u_pairRays[${at}]`

export interface PairRaySteps {
  /** A step, as a share of the distance from the nearer hole */
  share: number
  /** How much longer a step is, a share of itself for each r_s off */
  grows: number
  /** Radians the pair turns at most in a step, however far off: its beat, stepped over, leaves pixels, not tenths of one */
  turns: number
  /** Steps at most: a touching pair of quick turn takes some 80, and 117 at the most */
  most: number
  /** The same of a pair that closes, whose last turns are the quickest: some 220 where the two meet */
  mostClosing: number
  /**
   * How far from either hole, in the main one's r_s, the rest of the bend is taken in closed form: by the coarse table's
   * rays, 0.1 px off on the median, and by a pixel's own, 0.3 px off, which stand among the shadows' edges
   */
  far: number
  farOwn: number
}

// Newton's rounds on the gap of a pair that closes: a card's float is reached in 3 from where a round starts
const GAP_ROUNDS = 3

export const PAIR_RAY_STEPS: PairRaySteps = { share: 0.3, grows: 0.02, turns: 0.5, most: 160, mostClosing: 320, far: 300, farOwn: 150 }

// How much of its r_s a hole is held to be hard, which a step is a share of the way to
const HARD = '0.75'

// The field's flow (pair_light_field.ts) along the picture's rays: the pair on its circle, or closing by its clock
const rayFlow = (spun: boolean) => lightFlowGlsl(spun, {
  head: `  // The velocity of light at "place" and "time" with the momentum "p", by its parameter, and the slope "push" its
  // momentum follows; "lags" pairRayHeard's, "near" the distance from each hole in its own frame. Where "tells" is true
  // "about1" and "about2" are how it goes about each (pairRayAbout)
  vec4 pairRayFlow (vec3 place, float time, vec3 p, bool tells, inout vec2 lags, out vec3 push, out vec2 near, inout vec4 about1, inout vec4 about2) {
    vec4 holes = ${row(PAIR_RAYS.holes)};
    vec3 y = place - ${row(PAIR_RAYS.centre)}.xyz;`,
  heard: `    pairRayHeard(y, time, holes.x, lags.x, delays.x, from1, speed1, fall1, later1, line1, runs1);
    pairRayHeard(y, time, holes.y, lags.y, delays.y, from2, speed2, fall2, later2, line2, runs2);`,
  spins: [`${row(PAIR_RAYS.spins)}`, `${row(PAIR_RAYS.spins + 1)}`],
  tail: `    if (tells) {
      about1 = pairRayAbout(ticks, going, speed1, ${lightHanded(spun, 1)});
      about2 = pairRayAbout(ticks, going, speed2, ${lightHanded(spun, 2)});
    }
`
})

// Where a pair that closes stands, in pairRayHeard: it keeps its clock's law (companion.ts: Peters' closing held below its
// top speed, Kepler's turn held at the Orbit Floor), all by the gap at 0: a = 1 - d with d ((2 - d) (1 + a a) + q) = K t,
// by Newton's rounds; its angle the integral of the turn over it, in closed form, no small K under a division. Past the
// moment the two are one each goes on evenly
const CLOSING_RUN = `    float closing = ${row(PAIR_RAYS.ahead)}.w;
    vec4 closes = ${row(PAIR_RAYS.closes)};
    float past = max(time - delay - closes.z, 0.0);
    float when = time - delay - past;
    float ran = closing * when;
    // From above the root, which each part alone stands past
    float whole = 1.0 + closes.x - ran;
    gap = min(sqrt(sqrt(max(whole, 0.0))), closes.x > 0.0 ? whole / closes.x : 1.0e9);
    float d = 1.0 - gap;
    for (int i = 0; i < ${GAP_ROUNDS}; i++) {
      d -= (d * ((2.0 - d) * (1.0 + gap * gap) + closes.x) - ran) / (4.0 * gap * gap * gap + closes.x);
      gap = 1.0 - d;
    }
    float root = sqrt(gap);
    float kepler = rate * (closes.y > 1.0 ? closes.y * sqrt(closes.y) : 1.0);
    narrows = -closing / (gap * (4.0 * gap * gap * gap + closes.x));
    float swings;
    if (gap > closes.y) {
      rate = kepler / (gap * root);
      angle = kepler * when * (1.6 * (1.0 + root + gap + gap * root + gap * gap) + 2.0 * closes.x / root) / ((1.0 + root) * ((2.0 - d) * (1.0 + gap * gap) + closes.x)) +
        (closes.y > 1.0 ? closes.w : 0.0);
      swings = 0.5 * narrows * rate;
    } else {
      rate = kepler / (closes.y * sqrt(closes.y));
      angle = rate * when - (closes.y > 1.0 ? 0.0 : closes.w);
      swings = 2.0 * narrows * rate;
    }
    float falls = -12.0 * gap * gap * gap * gap / closing * narrows * narrows * narrows;
`

/** The pass's text. `spun`: a hole of the pair spins; `closing`: the pair closes, which no circle's rays are asked */
export const pairRaysGlsl = (spun = false, closing = false, { share, grows, turns, most, mostClosing }: PairRaySteps = PAIR_RAY_STEPS) => `  uniform vec4 u_pairRays[${PAIR_RAYS.length}];

  // The hole "round" along the pair's line from its centre, heard at "y" from that centre at "time": "from" the place
  // as from the hole moved on evenly since, "speed" the hole's as it stood then and "fall" its rate, "later" how the
  // moment heard moves with the place, "line" the pair's then, from the main hole to the second, over the gap it has at
  // 0, and "runs" its rate. "delay" the light's from the hole, "lag" how much longer that is than from the centre: near
  // it as it comes in.
  // Of a pair that closes, CLOSING_RUN. Twin: closingRun of pair_rays.ts
  void pairRayHeard (vec3 y, float time, float round, inout float lag, out float delay, out vec3 from, out vec3 speed, out vec3 fall, out vec3 later,
    out vec3 line, out vec3 runs) {
    vec3 across = ${row(PAIR_RAYS.across)}.xyz;
    vec3 ahead = ${row(PAIR_RAYS.ahead)}.xyz;
    float rate = ${row(PAIR_RAYS.across)}.w;
    float off = length(y);
    delay = off + lag;
    float angle = rate * (time - delay);
    float gap = 1.0;
    float narrows = 0.0;
${closing ? CLOSING_RUN : ''}    float c = cos(angle);
    float s = sin(angle);
    line = gap * (c * across + s * ahead);
    vec3 ahead1 = gap * (c * ahead - s * across);
    runs = rate * ahead1 + narrows * line;
${closing
    ? `    vec3 bends = swings * ahead1 - (rate * rate + falls) * line;
    if (past > 0.0) {
      line += past * runs;
      bends = vec3(0.0);
      rate = 0.0;
    }`
    : '    vec3 bends = 0.5 * narrows * rate * ahead1 - rate * rate * line;'}
    from = y - round * line;
    float there = max(length(from), 0.001);
    float more = (there - delay) / (1.0 - round * dot(from, runs) / there);
    delay += more;
    lag = delay - off;
    line += more * (0.5 * more * bends - runs);
    vec3 turned = rate * rate * runs;
    runs -= more * (bends + 0.5 * more * turned);
    bends += more * turned;
    speed = round * runs;
    fall = round * bends;
    from = y - round * line;
    later = -from / (delay - dot(from, speed));
    from -= delay * speed;
  }

${lightHolesGlsl(spun, closing)}

${rayFlow(spun)}

  // The light seen along the unit way "look", followed back: where it comes "from" (a unit way), and 0, or 1 or 2 for the
  // hole it falls into. "about1" and "about2": the way it passes each hole, a vector square to the ray's plane as long
  // as its impact parameter, in the main hole's r_s, taken where the ray comes within that hole's reach.zw or, short of
  // it, passes nearest. "tail": how far from either hole the rest of the bend is taken in closed form. "steps": how
  // many it took
  float pairRay (vec3 look, float tail, out vec3 from, out vec3 about1, out vec3 about2, out float steps) {
    vec3 centre = ${row(PAIR_RAYS.centre)}.xyz;
    vec4 holes = ${row(PAIR_RAYS.holes)};
    vec4 reach = ${row(PAIR_RAYS.reach)};
    // The critical impact of a still hole's light, 0 for a spinning one's, whose edge is no circle (kerr_shadow.ts)
    vec4 spin1 = ${row(PAIR_RAYS.spins)};
    vec4 spin2 = ${row(PAIR_RAYS.spins + 1)};
    vec2 edges = ${CRITICAL_IMPACT.toFixed(9)} * holes.zw * vec2(dot(spin1.xyz, spin1.xyz) > 0.0 ? 0.0 : 1.0, dot(spin2.xyz, spin2.xyz) > 0.0 ? 0.0 : 1.0);
    vec3 at = vec3(0.0);
    vec3 p = vec3(dot(${row(PAIR_RAYS.camera)}, vec4(look, 1.0)), dot(${row(PAIR_RAYS.camera + 1)}, vec4(look, 1.0)), dot(${row(PAIR_RAYS.camera + 2)}, vec4(look, 1.0)));
    float time = ${row(PAIR_RAYS.centre)}.w;
    vec3 stageAt = at;
    vec3 stageP = p;
    float stageTime = time;
    vec4 sumAt = vec4(0.0);
    vec3 sumP = vec3(0.0);
    float h = 0.0;
    vec4 now1 = vec4(0.0);
    vec4 now2 = vec4(0.0);
    vec4 before1 = vec4(0.0);
    vec4 before2 = vec4(0.0);
    vec2 nearBefore = vec2(1.0e9);
    vec2 passed = vec2(0.0);
    from = look;
    steps = 0.0;
    // How quickly the pair turns at its quickest: of one that closes, as the camera hears it, the latest moment of all, and
    // no quicker than its floor holds it
    float quickest = ${row(PAIR_RAYS.across)}.w;
    // Newton's first steps on the lags
    vec2 lags = vec2(0.0);
    for (int i = 0; i < 3; i++) {
      float delay; vec3 a; vec3 b; vec3 c; vec3 d; vec3 e; vec3 f;
      pairRayHeard(-centre, time, holes.x, lags.x, delay, a, b, c, d, e, f);
      pairRayHeard(-centre, time, holes.y, lags.y, delay, a, b, c, d, e, f);
    ${closing ? `  float least = clamp(${row(PAIR_RAYS.closes)}.y, 0.3, 1.0);
      quickest = min(length(f) / max(length(e), 0.001), ${row(PAIR_RAYS.across)}.w / (least * sqrt(least)));
    ` : ''}}
    int stage = 0;
    for (int i = 0; i < ${4 * (closing ? mostClosing : most)}; i++) {
      vec3 push;
      vec2 near;
      vec4 flow = pairRayFlow(stageAt, stageTime, stageP, stage == 0, lags, push, near, now1, now2);
      if (stage == 0) {
        steps += 1.0;
        if (i == 0) {
          about1 = now1.xyz;
          about2 = now2.xyz;
        } else {
          // Where the ray turns from coming nearer to going off, between this step and the last, or, of one that never does,
          // where it came within the hole's reach
          if (passed.x < 2.0 && now1.w >= 0.0 && before1.w < 0.0) {
            about1 = mix(before1.xyz, now1.xyz, before1.w / (before1.w - now1.w));
            about1 *= max(1.0, edges.x / max(length(about1), 0.001));
            passed.x = 2.0;
          } else if (passed.x == 0.0 && near.x < reach.z) {
            about1 = mix(before1.xyz, now1.xyz, clamp((nearBefore.x - reach.z) / (nearBefore.x - near.x), 0.0, 1.0));
            passed.x = 1.0;
          }
          if (passed.y < 2.0 && now2.w >= 0.0 && before2.w < 0.0) {
            about2 = mix(before2.xyz, now2.xyz, before2.w / (before2.w - now2.w));
            about2 *= max(1.0, edges.y / max(length(about2), 0.001));
            passed.y = 2.0;
          } else if (passed.y == 0.0 && near.y < reach.w) {
            about2 = mix(before2.xyz, now2.xyz, clamp((nearBefore.y - reach.w) / (nearBefore.y - near.y), 0.0, 1.0));
            passed.y = 1.0;
          }
        }
      }
      // A ray ends in a hole where any stage of its step stands within its reach: a horizon flings light that lands on it.
      // One that ends before it is by the other hole never sees that one: it goes past it far out. A still hole takes light
      // that goes past at no more than the critical impact, and lets go what goes past at no less
      vec2 left = near - reach.xy;
      if (i > 0 && min(left.x, left.y) < 0.0) {
        bool first = left.x < left.y;
        if (passed.x == 0.0) about1 = first ? before1.xyz : about1 * max(1.0, 9.0 * holes.z / max(length(about1), 0.001));
        if (passed.y == 0.0) about2 = first ? about2 * max(1.0, 9.0 * holes.w / max(length(about2), 0.001)) : before2.xyz;
        if (first && edges.x > 0.0) about1 *= min(1.0, edges.x / max(length(about1), 0.001));
        if (!first && edges.y > 0.0) about2 *= min(1.0, edges.y / max(length(about2), 0.001));
        return first ? 1.0 : 2.0;
      }
      if (stage == 0) {
        vec3 y = stageAt - centre;
        float out2 = dot(y, y);
        float quick = length(flow.xyz);
        float nearest = min(near.x, near.y);
        if (nearest > tail && dot(y, flow.xyz) > 0.7 * sqrt(out2) * quick) {
          // What is left of the pair's bend in the weak field, as one hole's at its centre: from the momentum, which
          // keeps no beat of the holes' turn, less its stretch along the radius, then (1 - cos) / b of the straight line on
          vec3 way = normalize(stageP);
          float inOff = inversesqrt(out2);
          float along = dot(y, way) * inOff;
          from = normalize(way - (y * inOff - along * way) * ((holes.z + holes.w) * inOff * (1.0 / (1.0 + along) + 0.5 * along)));
          return 0.0;
        }
        before1 = now1;
        before2 = now2;
        nearBefore = near;
        // Shorter toward a horizon, where the metric grows without end
        h = ${share.toFixed(4)} * min(near.x - ${HARD} * holes.z, near.y - ${HARD} * holes.w) * (1.0 + nearest * ${grows.toFixed(5)});
        h = min(h, ${turns.toFixed(3)} / max(quickest, 0.000001)) / quick;
        sumAt = flow;
        sumP = push;
        stageAt = at + 0.5 * h * flow.xyz;
        stageTime = time + 0.5 * h * flow.w;
        stageP = p + 0.5 * h * push;
      } else if (stage < 3) {
        float on = stage == 1 ? 0.5 * h : h;
        sumAt += 2.0 * flow;
        sumP += 2.0 * push;
        stageAt = at + on * flow.xyz;
        stageTime = time + on * flow.w;
        stageP = p + on * push;
      } else {
        at += h / 6.0 * (sumAt.xyz + flow.xyz);
        time += h / 6.0 * (sumAt.w + flow.w);
        p += h / 6.0 * (sumP + push);
        stageAt = at;
        stageTime = time;
        stageP = p;
      }
      stage = stage == 3 ? 0 : stage + 1;
    }
    return nearBefore.x / holes.z < nearBefore.y / holes.w ? 1.0 : 2.0;
  }`
