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
import { LIGHT_KERR_GLSL } from './blast_echo_moving'

/** The rows of u_pairRays, a vec4 each */
export const PAIR_RAYS = {
  // The pair's centre; the camera's moment, the pair as it stands being at 0
  centre: 0,
  // The way to the second hole from the main one at the moment 0, and the turn, radians a unit of time
  across: 1,
  // A quarter of a turn on, and how fast the fourth power of the gap falls, a share of it a unit of time
  ahead: 2,
  // Each hole's place along that way from the centre, and their r_s
  holes: 3,
  // How near each hole takes all light that comes in, and how near it the way a ray passes is told (pairRay)
  reach: 4,
  // The momentum of the light a camera at rest sees along a way: a row each of its product with the way, the rest in w
  camera: 5,
  // Each hole's spin, chi along its axis, and the nearest a distance from it is taken
  spins: 8,
  length: 10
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
  /**
   * How far from either hole, in the main one's r_s, the rest of the bend is taken in closed form: by the coarse table's
   * rays, 0.1 px off on the median, and by a pixel's own, 0.3 px off, which stand among the shadows' edges
   */
  far: number
  farOwn: number
}

export const PAIR_RAY_STEPS: PairRaySteps = { share: 0.3, grows: 0.02, turns: 0.5, most: 160, far: 300, farOwn: 150 }

// What a hole's field is where the light stands, handed from pairRayHole to pairRayPush: the types and names, each
// hole's with its number after it
const KEPT = {
  still: [['vec3', 'n'], ['float', 'r'], ['vec4', 'boost'], ['vec2', 'wells'], ['vec4', 'stretch']],
  spun: [['vec3', 'n'], ['float', 'r'], ['vec4', 'boost'], ['vec3', 'kerr'], ['vec3', 'whirl'], ['vec3', 'lapse'], ['vec4', 'parts'], ['vec4', 'byR'], ['vec4', 'byJ']]
} as const
const declared = (spun: boolean, hole: number) => KEPT[spun ? 'spun' : 'still'].map(([type, name]) => `${type} ${name}${hole};`).join(' ')
const handed = (spun: boolean, hole: number) => KEPT[spun ? 'spun' : 'still'].map(([, name]) => `${name}${hole}`).join(', ')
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

const push = (spun: boolean) => `  // One hole's push on light of the four-velocity (time, going): the slope of its half of g U U, by the place and by the
  // moment the hole is heard at. "held" the slope of its own part of -g_00
  vec3 pairRayPush (float time, vec3 going, vec3 from, vec3 speed, vec3 fall, vec3 later, float delay, ${taken(spun, '')}, out vec3 held) {
    float runs = dot(speed, going);
    float changes;
    float changed;
    // The hole falls, so it is heard from a place and at a velocity that change with the moment
    vec3 slope = pairRayStill(boost.x * (time - runs), going + (boost.y * runs - boost.x * time) * speed, -boost.x * dot(fall, going),
      boost.y * (dot(fall, going) * speed + runs * fall) - boost.x * time * fall, ${named(spun)}, changes);
    held = 2.0 * pairRayStill(boost.x, -boost.x * speed, 0.0, -boost.x * fall, ${named(spun)}, changed);
    vec3 carried = boost.y * (dot(fall, from) * speed + dot(speed, from) * fall);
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

// How much of its r_s a hole is held to be hard, which a step is a share of the way to
const HARD = '0.75'

export const pairRaysGlsl = (spun = false, { share, grows, turns, most }: PairRaySteps = PAIR_RAY_STEPS) => `  uniform vec4 u_pairRays[${PAIR_RAYS.length}];

  // The hole "round" along the pair's line from its centre, heard at "y" from that centre at "time": "from" the place
  // as from the hole moved on evenly since, "speed" the hole's as it stood then and "fall" its rate, "later" how the
  // moment heard moves with the place, "line" the pair's then, from the main hole to the second, over the gap it has at
  // 0, and "runs" its rate. "delay" the light's from the hole, "lag" how much longer that is than from the centre: near
  // it as it comes in.
  // A pair that closes falls in as its gap's fourth power falls evenly, by the waves it sends, and turns by Kepler's
  // rate for the gap: u = 1 - K t, the gap u^(1/4), the angle rate (8 / 5) (1 - u^(5/8)) / K
  void pairRayHeard (vec3 y, float time, float round, inout float lag, out float delay, out vec3 from, out vec3 speed, out vec3 fall, out vec3 later,
    out vec3 line, out vec3 runs) {
    vec3 across = ${row(PAIR_RAYS.across)}.xyz;
    vec3 ahead = ${row(PAIR_RAYS.ahead)}.xyz;
    float rate = ${row(PAIR_RAYS.across)}.w;
    float closing = ${row(PAIR_RAYS.ahead)}.w;
    float off = length(y);
    delay = off + lag;
    float angle = rate * (time - delay);
    float gap = 1.0;
    float narrows = 0.0;
    if (closing > 0.0) {
      float ran = closing * (time - delay);
      float left = max(1.0 - ran, 0.0001);
      gap = sqrt(sqrt(left));
      float paced = 1.0 / (gap * sqrt(gap));
      angle *= abs(ran) < 0.05 ? 1.0 + ran * (0.1875 + ran * (0.0859375 + ran * 0.05102539)) : 1.6 * (1.0 - left * paced) / ran;
      rate *= paced;
      narrows = -0.25 * closing / left;
    }
    float c = cos(angle);
    float s = sin(angle);
    line = gap * (c * across + s * ahead);
    vec3 ahead1 = gap * (c * ahead - s * across);
    runs = rate * ahead1 + narrows * line;
    vec3 bends = 0.5 * narrows * rate * ahead1 - rate * rate * line;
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

${spun ? SPUN_HOLE : STILL_HOLE}

${push(spun)}

  // The velocity of light at "place" and "time" with the momentum "p", by its parameter, and the slope "push" its
  // momentum follows; "lags" pairRayHeard's, "near" the distance from each hole in its own frame. Where "tells" is true
  // "about1" and "about2" are how it goes about each (pairRayAbout)
  vec4 pairRayFlow (vec3 place, float time, vec3 p, bool tells, inout vec2 lags, out vec3 push, out vec2 near, inout vec4 about1, inout vec4 about2) {
    vec4 holes = ${row(PAIR_RAYS.holes)};
    vec3 y = place - ${row(PAIR_RAYS.centre)}.xyz;
    vec3 from1; vec3 speed1; vec3 fall1; vec3 line1; vec3 runs1; vec3 later1; ${declared(spun, 1)}
    vec3 from2; vec3 speed2; vec3 fall2; vec3 line2; vec3 runs2; vec3 later2; ${declared(spun, 2)}
    vec2 delays;
    pairRayHeard(y, time, holes.x, lags.x, delays.x, from1, speed1, fall1, later1, line1, runs1);
    pairRayHeard(y, time, holes.y, lags.y, delays.y, from2, speed2, fall2, later2, line2, runs2);
    // The metric: the shift, the space's rows ("even" xx, yy, zz and "odd" xy, yz, zx) and each hole's part of -g_00
    vec3 shift = vec3(0.0);
    vec3 even = vec3(1.0);
    vec3 odd = vec3(0.0);
    vec2 held;
    held.x = pairRayHole(from1, speed1, holes.z, ${row(PAIR_RAYS.spins)}, shift, even, odd, ${handed(spun, 1)});
    held.y = pairRayHole(from2, speed2, holes.w, ${row(PAIR_RAYS.spins + 1)}, shift, even, odd, ${handed(spun, 2)});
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
    push = pairRayPush(ticks, going, from1, speed1, fall1, later1, delays.x, ${handed(spun, 1)}, held1) +
      pairRayPush(ticks, going, from2, speed2, fall2, later2, delays.y, ${handed(spun, 2)}, held2);
    vec3 shared1 = m1 * (squares.x * (2.0 * k * in1 - inGap) - 3.0 * lies.x * squares.x * in1 + k * both * in1) - m2 * (both * in1) - line * (squares.x * in1);
    vec3 shared2 = m2 * (squares.y * (2.0 * k * in2 - inGap) - 3.0 * lies.y * squares.y * in2 + k * both * in2) - m1 * (both * in2) + line * (squares.y * in2);
    vec3 shared = shared1 + shared2 - delays.x * dot(fall1, shared1) * later1 - delays.y * dot(fall2, shared2) * later2;
    // What they share follows that line too: its slope by the line, and the line's by the place
    vec3 lined = m2 * squares.y - m1 * squares.x;
    lined = inLine * (lined - (dot(lined, line) + inGap * (in1 + in2)) * line);
    shared += nearer * dot(lined, runs1) * later1 + (1.0 - nearer) * dot(lined, runs2) * later2 + dot(lined, line1 - line2) * moves;
    push -= 0.5 * ticks * ticks * (held.y * held1 + held.x * held2 + across * shared);
    if (tells) {
      about1 = pairRayAbout(ticks, going, speed1, ${handed(spun, 1)});
      about2 = pairRayAbout(ticks, going, speed2, ${handed(spun, 2)});
    }
    return vec4(going, ticks);
  }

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
    // Newton's first steps on the lags
    vec2 lags = vec2(0.0);
    for (int i = 0; i < 3; i++) {
      float delay; vec3 a; vec3 b; vec3 c; vec3 d; vec3 e; vec3 f;
      pairRayHeard(-centre, time, holes.x, lags.x, delay, a, b, c, d, e, f);
      pairRayHeard(-centre, time, holes.y, lags.y, delay, a, b, c, d, e, f);
    }
    int stage = 0;
    for (int i = 0; i < ${4 * most}; i++) {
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
        h = min(h, ${turns.toFixed(3)} / max(${row(PAIR_RAYS.across)}.w, 0.000001)) / quick;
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
