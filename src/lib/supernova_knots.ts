// The strokes of a supernova's ejecta: the lace a remnant is seen by (Cassiopeia A's, the Crab's), a million short needles
// and threads of thin gas laid once in the speeds they left with and drawn each frame where those have brought them.
//
// - Where they lie is what the blast's own instabilities leave. Nickel's heat blows bubbles in the ejecta, whose walls
//   run out along the radius: the reverse shock's thin shell cuts them, and what it has just met is lit along crests that
//   turn and join (the zero sets of noise on the sphere of directions, which each stroke is brought to by Newton's steps).
// - A needle is a clump the shock has drawn out along the radius, its foot toward the middle: a few hundredths of the
//   radius long at most, straight, leaning with its neighbours. So many stand on a wall that they read as its fringe.
// - A thread is STRETCHES strokes end to end along a crest, curling as it goes. Mist is the gas struck this moment, too thin
//   to clump, a soft blot. A few clusters fly ahead of the rest, thrown out in sheaves on two sides.
// - They lie thick about a plane, few toward its poles.
// - What each is made of follows the star's layers, oxygen without, sulphur's group within, mixed by the plumes that
//   overturned them.
// - A stroke is dark till the reverse shock reaches it, flares in the shock's own light, shines in oxygen's and cools
//   through sulphur's to nothing within a tenth or two of the remnant's age, so the lit gas is a thin shell and its colours
//   stand in order across it: the shock's inside, sulphur's at the tips.
// - A pulsar's wind sweeps the gas it has overtaken into a shell round its bubble, the Crab's cage: light gas pushes
//   heavy, so the needles hang inward, and the wind's light tears it by layers, oxygen's side to the pulsar, hydrogen's away.
//
// supernova_pass.ts lays and draws them; supernova.ts gives the shocks.

import { EDGE_SPEED, REVERSE, SEDOV_FROM } from './supernova'
import { declareRows } from './uniform_rows'
import { BESIDE, SUPERNOVA_NOISE_GLSL, SUPERNOVA_ROWS, SUPERNOVA_SHAPE_GLSL, SUPERNOVA_UNPARTED_GLSL } from './supernova_glsl'

/** Texels a side of the strokes' three maps, and so the most strokes there are */
export const KNOTS_SIDE = 1024
export const KNOTS_MOST = KNOTS_SIDE * KNOTS_SIDE
/** The maps a stroke is read from, a layer each */
export const KNOTS_MAPS = 3
// The strokes of one thread, texels side by side
const STRETCHES = 16
// The walls' noise, cells to a radian: wide loops, narrower ones, a finer web between; and how it drifts with the speed
const WALLS = [1.3, 2.2, 4.8]
// How far the widest walls keep to the plane the ejecta lie about: they are one wall along it, bent by its noise
const LEVEL = 1.5
const DRIFT = 'vec3(0.9, -0.7, 0.8)'

// Lays the strokes, a texel each: the speed its first end left with (the ejecta's edge 1; for a knot of the old ring its
// place in it) and its light; what it is made of (-1 oxygen, 1 sulphur's group), its hydrogen, how dense it is (under 0 a
// knot of the ring) and a chance, over it which walls it hangs on (0, 1, 2: WALLS); the speed a thread's other end left
// with, or the way a needle leans off its neighbours', and what it is: under 0 a needle, how long; 0 a stretch of a thread;
// over 0 mist, how wide.
// A map a draw, "u_slice" the one: several targets at once would be compiled again at the first draw (startProgram)
export const supernovaKnotsFragment = `#version 300 es
  precision highp float;
  precision highp int;
  uniform float u_slice;
  uniform float u_salt;
  out vec4 laid;
${SUPERNOVA_NOISE_GLSL}
  const float TAU = 6.28318530718;
  vec3 anyWay (vec2 u) {
    float z = 2.0 * u.x - 1.0;
    float s = sqrt(max(1.0 - z * z, 0.0));
    return vec3(s * cos(TAU * u.y), s * sin(TAU * u.y), z);
  }
  // A normal deviate, three at once
  vec3 spread (vec4 u) {
    float a = sqrt(-2.0 * log(max(u.x, 1e-6))), b = sqrt(-2.0 * log(max(u.z, 1e-6)));
    return vec3(a * cos(TAU * u.y), a * sin(TAU * u.y), b * cos(TAU * u.w));
  }
  // The ejecta lie thick about a plane, as Cassiopeia A's do, and little is thrown to its poles: seen from there, a ring
  // round a dark middle
  const vec3 POLE = vec3(0.3012, -0.2410, 0.9226);
  vec3 anyThrown (vec2 u) {
    vec3 way = anyWay(u);
    float z = dot(way, POLE), to = z * (0.24 + 0.76 * z * z);
    return normalize(way - z * POLE) * sqrt(max(1.0 - to * to, 0.0)) + to * POLE;
  }
  // Noise on the sphere of directions, crumpled by finer noise and drifting with the speed, so a wall leans a little off
  // the radius: its value and its slope along the sphere
  vec4 wallAt (vec3 way, float x, float size, float level, uint salt) {
    vec3 q = way * size + x * ${DRIFT};
    vec4 n = noised(q, 0, salt) + vec4(0.34, vec3(0.34 * 2.3)) * noised(q * 2.3 + 1.7, 0, salt + 1u) + vec4(0.13, vec3(0.13 * 5.3)) * noised(q * 5.3 + 4.9, 0, salt + 2u);
    n += vec4(level * dot(way, POLE), level / size * POLE);
    return vec4(n.x, n.yzw - way * dot(n.yzw, way));
  }
  void lay (out vec4 place, out vec4 made, out vec4 ends) {
    uint index = uint(gl_FragCoord.x) + uint(gl_FragCoord.y) * ${KNOTS_SIDE}u;
    uint salt = uint(u_salt) + 211u;
    uint chain = index / ${STRETCHES}u, k = index % ${STRETCHES}u;
    vec4 whose = chance(uvec4(chain, salt, 7u, 1u));
    vec4 u0 = chance(uvec4(index, salt, 1u, 0u));
    vec4 u1 = chance(uvec4(index, salt, 2u, 0u));
    vec4 u2 = chance(uvec4(index, salt, 3u, 0u));
    vec4 u3 = chance(uvec4(index, salt, 4u, 0u));
    if (whose.x < 0.05) {
      // The old ring of the star's own wind: beads along it, and two fainter rings above and below
      float which = u0.y < 0.72 ? 0.0 : (u0.y < 0.86 ? 1.0 : -1.0);
      float turn = u0.z;
      float bead = (floor(turn * 31.0) + 0.5) / 31.0;
      vec4 b = chance(uvec4(uint(bead * 31.0), salt, 9u, uint(which + 2.0)));
      bool beaded = u0.w < 0.62 && which == 0.0;
      if (beaded) turn = bead + (b.x - 0.5) * 0.024 + (0.0015 + 0.0040 * b.w) * spread(u1).x;
      vec3 off = spread(u2) * (beaded ? 0.012 : 0.022);
      float radius = which == 0.0 ? 1.0 - (beaded ? 0.03 + 0.06 * b.y * u1.w : 0.0) : 1.85;
      place = vec4((radius + off.x) * cos(TAU * turn), (radius + off.y) * sin(TAU * turn), which * 1.5 + off.z, beaded ? 0.10 + 1.1 * b.z * b.z * b.z : (which == 0.0 ? 0.20 : 0.16));
      made = vec4(beaded ? 0.0 : 0.6, 0.5, -1.0, u3.x);
      ends = vec4(place.xyz, 0.0);
      return;
    }
    bool thread = whose.x < 0.34;
    bool mist = whose.x > 0.925 && whose.x < 0.975;
    bool loose = whose.x >= 0.975;
    // A thread's stretches share a root; a needle has one of its own
    uint root = thread ? chain : 8000000u + index;
    vec4 r0 = chance(uvec4(root, salt, 5u, 0u));
    vec4 r1 = chance(uvec4(root, salt, 6u, 0u));
    vec4 r2 = chance(uvec4(root, salt, 8u, 0u));
    float x = 0.24 + 0.68 * r1.x;
    vec3 way = anyThrown(r0.yz);
    int kind = r1.y < 0.46 ? 0 : (r1.y < 0.84 ? 1 : 2);
    float size = float[3](${WALLS.join(', ')})[kind];
    float level = kind == 0 ? ${LEVEL.toFixed(1)} : 0.0;
    uint wall = salt + 11u + 10u * uint(size);
    float ahead = 1.0;
    if (loose) {
      // A sheaf thrown out: seven of them, most on two sides
      vec4 s = chance(uvec4(uint(r1.z * 7.0), salt, 10u, 0u));
      vec3 side = normalize(vec3(r1.z < 0.57 ? 0.86 : -0.80, r1.z < 0.57 ? -0.38 : 0.42, 0.1) + 0.75 * (s.xyz - 0.5));
      vec3 off = spread(r2);
      way = normalize(side + (0.05 + 0.06 * s.w) * off + 0.10 * off.x * normalize(cross(side, s.zxy - 0.5)));
      x = 0.86;
      ahead = 0.90 + 0.12 * s.w + 0.24 * r1.w * r1.w;
    }
    // How ragged the crest is here: a sharp line in places, a wide fringe in others
    float ragged = smoothstep(-0.30, 0.40, noised(way * 2.3 + 4.1, 0, salt + 41u).x);
    // To the wall, then along its crest from where the thread starts
    int steps = loose ? 0 : (thread ? 5 + int(k) + 1 : 5);
    float run = 0.0042 * (0.6 + r2.w) * (r1.w < 0.5 ? 1.0 : -1.0);
    vec3 from = way;
    for (int i = 0; i < steps; i++) {
      vec4 n = wallAt(way, x, size, level, wall);
      if (i < 5) {
        // Newton's step to where the noise is 0
        vec3 move = n.x * n.yzw / (dot(n.yzw, n.yzw) + 0.08);
        way = normalize(way - 0.9 * move * min(1.0, 0.35 / max(length(move), 1e-4)) / size);
        if (i == 4) way = normalize(way + (thread ? 0.004 + 0.010 * ragged : 0.003 + (kind == 0 ? 0.024 : 0.007) * ragged * ragged) * spread(thread ? r2 : u2));
        from = way;
      } else {
        from = way;
        vec3 curl = noised(way * 30.0 + 1.5 * whose.yzw, 0, salt + 19u).yzw;
        way = normalize(way + run * normalize(cross(way, normalize(n.yzw + 1e-4)) + 0.9 * cross(way, curl)));
      }
    }
    vec3 here = from;
    // How much there is along here: arcs that shine and arcs that are bare
    float off = dot(here, POLE);
    float arcs = (kind == 0 ? 0.19 : 0.16) - 0.30 * smoothstep(0.15, 0.80, off * off) + 1.15 * noised(here * 1.1 + 3.3 + 0.3 * x, 0, salt + 59u).x + 0.65 * noised(here * 2.9, 0, salt + 61u).x + 0.42 * noised(here * 8.0 + 2.0 * x, 0, salt + 67u).x + 0.30 * noised(here * 25.0 + 6.0 * x, 0, salt + 69u).x;
    // Few stand alone, threads least of all: a lone stroke reads as confetti
    float beside = smoothstep(thread ? 0.18 : -0.04, thread ? 0.46 : 0.30, arcs);
    // The rest gather in tufts with dark between
    arcs += 0.34 * noised(here * 58.0 + 5.0 * x, 0, salt + 75u).x + 0.30 * noised(here * 19.0 + 9.0 * x, 0, salt + 76u).x;
    float light = 0.22 * beside * exp(7.4 * min(arcs, 0.24));
    light *= exp((thread ? 0.5 : 0.95) * spread(thread ? r2 : u3).z);
    if (mist) light = min(light, 1.2);
    // A sheaf is wisps, where a noise is near 0
    float wisp = noised(here * 9.0 + 6.1, 0, salt + 89u).x + 0.45 * noised(here * 27.0, 0, salt + 90u).x;
    if (loose) light = 0.26 * exp(-wisp * wisp * 900.0) * smoothstep(-0.05, 0.35, noised(here * 5.0 + 2.2, 0, salt + 88u).x) * exp(0.9 * spread(u3).z);
    // A thread thins out at both its ends
    if (thread) light *= 0.8 * exp(3.0 * noised(here * 75.0, 0, salt + 77u).x) * smoothstep(-0.5, 4.0, float(k)) * smoothstep(${STRETCHES}.5, ${STRETCHES - 4}.0, float(k) + 1.0);
    // Oxygen without, sulphur's group within, a plume at a time, and a little of its own
    float layer = 3.0 * (0.60 - x) + 7.0 * noised(here * 1.7 + 9.1, 0, salt + 71u).x + 2.6 * noised(here * 7.0, 0, salt + 73u).x + 0.9 * (r2.y - 0.5);
    float wobble = thread ? 1.0 + 0.05 * noised(here * 6.0 + 2.0 * whose.yzw, 0, salt + 43u).x : 1.0;
    float wobbleTo = thread ? 1.0 + 0.05 * noised(way * 6.0 + 2.0 * whose.yzw, 0, salt + 43u).x : 1.0;
    place = vec4(from * (x * ahead * wobble), min(light, 14.0));
    made = vec4(clamp(layer, -1.0, 1.0), loose ? 1.0 : 0.7 * smoothstep(0.44, 0.70, noised(here * 3.1 + 5.5, 0, salt + 79u).x), loose ? 0.9 : 0.4 * u1.z * u1.z, min(thread ? whose.y : u1.x, 0.9999) + float(kind));
    ends = thread ? vec4(way * (x * ahead * wobbleTo), 0.0) :
      vec4(2.0 * u0.xyz - 1.0, mist ? 0.018 + 0.026 * u1.y : -(0.006 + 0.024 * u1.y * u1.y * u1.y) * (0.75 + 0.7 * ragged));
  }
  void main () {
    vec4 place, made, ends;
    lay(place, made, ends);
    laid = u_slice < 0.5 ? place : (u_slice < 1.5 ? made : ends);
  }
`

// Draws them: a quad each round the stretch between its ends, no vertex handed over, lit in two targets by the side of
// the middle it stands on
export const supernovaKnotVertex = `#version 300 es
  precision highp float;
  precision highp int;
  uniform highp sampler2DArray u_snMaps;
${declareRows(SUPERNOVA_ROWS)}
  uniform vec3 u_snRight;
  uniform vec3 u_snDown;
  uniform vec3 u_snAhead;
  uniform vec3 u_snHydrogen;
  uniform vec3 u_snOxygen;
  uniform vec3 u_snSulphur;
  uniform vec3 u_snSmoke;
  // The texels drawn, each one's light, how thick a grain is (the shock's radius), how high the flames against nature's
  uniform vec4 u_snKnots;
  // The ring's light, its radius over the shock's, and the way its axis points (turned about the line of sight's across)
  uniform vec4 u_snRing;
  uniform vec2 u_snTarget;
  out vec2 v_at;
  // Its light at its tip and at its foot; half its length and its width, pixels; what it is: 0 a stretch of a thread, 1 a
  // needle, 2 mist; the side of the middle it is on
  flat out vec3 v_light;
  flat out vec3 v_foot;
  flat out vec2 v_half;
  flat out float v_what;
  flat out float v_near;
${SUPERNOVA_SHAPE_GLSL}
${SUPERNOVA_UNPARTED_GLSL}
  // When the reverse shock met what left at "x" of the edge's speed, in the shocks' own time: Truelove and McKee's
  // reverse shock turned round, in closed form while the ejecta lead, by four of Newton's steps after
  float metAt (float x) {
    float early = pow(max(pow(${(REVERSE.pace / EDGE_SPEED).toFixed(7)} / max(x, 1e-3), 1.5) - 1.0, 0.0) / ${REVERSE.early}, 0.6666667);
    if (early < ${SEDOV_FROM}) return max(early, 1e-4);
    float t = 0.8;
    for (int i = 0; i < 4; i++) t += (${REVERSE.late} - ${REVERSE.slows} * t - ${REVERSE.turns} * log(t) - ${EDGE_SPEED.toFixed(7)} * x) / (${REVERSE.slows} + ${REVERSE.turns} / t);
    return t;
  }

  // Where gas that left at "speed" is, in the shock's radii, "since" how long ago the reverse shock met it (under 0: not
  // yet), "deep" how far out in the shell a pulsar's wind sweeps it into, 1 its outer side (over 1: not swept)
  vec3 flownTo (vec3 speed, float dense, float size, float own, out float since, out float deep) {
    float x = length(speed);
    vec3 along = speed / max(x, 1e-4);
    float free_ = x * u_snShock_edge;
    float r = free_;
    since = -1.0;
    deep = 2.0;
    float turned = reverseOf(along);
    if (free_ > turned) {
      float room = max(u_snShock_contact - turned, 0.02);
      float held = turned + room * (1.0 - exp(-(free_ - turned) / room));
      r = mix(held, min(free_, 1.0 + 0.5 * max(free_ - 1.0, 0.0)), (dense > 0.85 ? 1.0 : 0.55 * dense) * (1.0 - u_snShock_aged));
      since = max(log(u_snWind_age / metAt(x)), 0.0);
    }
    if (u_snWind_light > 0.0) {
      // The bubble bulges between the threads that hold it
      float bubble = u_snWind_reach * (1.0 + 0.10 * sin(dot(along, vec3(4.1, -5.3, 3.2)) + 1.7 * sin(dot(along, vec3(-3.6, 2.4, 5.1)))) + 0.05 * sin(dot(along, vec3(-9.3, 7.2, 8.4))));
      deep = r / bubble;
      if (since >= 0.0) deep = max(deep, 1.0);
      if (deep < 1.0) {
        // Swept, a wall that leaned with the speed is folded onto one thread
        float swept = smoothstep(0.0, 0.25, u_snWind_light);
        r = mix(r, bubble * (1.0 - 0.34 * (1.0 - deep) + 0.05 * own * own * deep), swept);
        along = normalize(along + 0.85 * swept * (x - 0.6) / size * ${DRIFT});
      }
    } else if (u_snLight_glow > 0.0 && since < 0.0) {
      // In the decays' light the walls are seen by their edges, so they do not lean yet
      along = normalize(along + 0.85 * min(20.0 * u_snLight_glow, 1.0) * (x - 0.75) / size * ${DRIFT});
    }
    // The bubbles push the shell out here and leave it behind there
    r *= 1.0 + 0.055 * smoothstep(0.0, 0.05, since) * (sin(dot(along, vec3(5.1, -3.7, 2.9)) + 1.9 * sin(dot(along, vec3(-2.6, 4.4, 3.1)))) + 0.6 * sin(dot(along, vec3(-7.3, -5.2, 6.4)) + 1.4 * sin(dot(along, vec3(6.0, 3.0, -8.0)))));
    // An old remnant's gas has been turned over: its threads swirl across the radius too
    vec3 swirl = sin(along.zxy * 9.0 + 2.6 * sin(along.yzx * 6.0) + vec3(0.4, 2.1, 4.3)) + 0.55 * sin(along.yzx * 21.0 + 2.0 * sin(along.zxy * 15.0));
    along = normalize(along + 0.075 * smoothstep(0.6, 4.0, u_snWind_age) * smoothstep(0.1, 0.6, r) * swirl);
    return along * (r * shapeOf(along));
  }

  // Through the outer skin of the shell a wind sweeps up, 0 to 1: what lies there blows out, a long thin fluff. "own", a
  // chance
  float skinOf (float deep, float own) {
    float skin = 0.62 + 0.3 * own;
    return deep < 1.0 ? smoothstep(skin - 0.05, skin + 0.05, deep) : 0.0;
  }
  // How a needle stands, over its laid length: the shock combs it outward, the wind inward and through the skin outward;
  // gas neither has met has none yet
  float stands (float deep, float since, float own) {
    return deep < 1.0 ? mix(-1.0, 2.4, skinOf(deep, own)) : smoothstep(-0.001, 0.03, since);
  }

  void main () {
    ivec2 texel = ivec2(gl_InstanceID % ${KNOTS_SIDE}, gl_InstanceID / ${KNOTS_SIDE});
    vec4 place = texelFetch(u_snMaps, ivec3(texel, 0), 0);
    vec4 made = texelFetch(u_snMaps, ivec3(texel, 1), 0);
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    v_light = vec3(0.0);
    v_foot = vec3(0.0);
    v_at = vec2(0.0);
    v_half = vec2(1.0);
    v_what = 0.0;
    v_near = 0.0;
    vec3 at, to;
    vec3 light, foot;
    float size = u_snKnots.z;
    if (made.z < 0.0) {
      if (u_snRing.x <= 0.0) return;
      float c = cos(u_snRing.z), s = sin(u_snRing.z), ct = cos(u_snRing.w), st = sin(u_snRing.w);
      vec3 p = place.xyz;
      p = vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
      p = vec3(ct * p.x + st * p.z, p.y, -st * p.x + ct * p.z);
      at = p * u_snRing.y;
      to = at;
      // Lit faintly by the flash, then bead by bead as the shock runs into it, and spent once it is past
      float inner = abs(place.z) < 0.7 ? 1.0 : 0.0;
      float met = (1.0 - u_snRing.y * length(place.xyz)) / max(u_snRing.y, 0.05) + 0.10 * (made.w - 0.5);
      float struck = inner * smoothstep(-0.10, 0.06, met) * exp(-max(met, 0.0) * 2.2);
      light = mix(u_snHydrogen, u_snSulphur, 0.35) * 0.55 * place.w * exp(-max(met, 0.0) * 3.0) +
        struck * place.w * 7.0 * mix(vec3(1.0, 0.80, 0.52), vec3(1.0, 0.45, 0.22), clamp(met * 2.5 + made.w * 0.4, 0.0, 1.0));
      light *= u_snRing.x * 0.32;
      foot = light;
      size *= 1.3;
    } else {
      vec4 ends = texelFetch(u_snMaps, ivec3(texel, 2), 0);
      float x = length(place.xyz);
      float walls = float[3](${WALLS.join(', ')})[int(made.w)];
      made.w = fract(made.w);
      float since, deep;
      at = flownTo(place.xyz, made.z, walls, made.w, since, deep);
      if (ends.w == 0.0) {
        float sinceTo, deepTo;
        to = flownTo(ends.xyz, made.z, walls, made.w, sinceTo, deepTo);
        // A stretch the shock has met at one end alone joins two places far apart where a wind has swept the other
        if (u_snWind_light > 0.0 && (since < 0.0) != (sinceTo < 0.0)) return;
        if (distance(at, to) > 0.03) return;
      } else if (ends.w < 0.0) {
        // A needle leans off the radius with its neighbours, and a little its own way
        vec3 up = normalize(at);
        vec3 lean = sin(up.yzx * 17.0 + 2.1 * sin(up.zxy * 11.0) + vec3(0.7, 2.9, 5.1)) + 0.8 * sin(up.zxy * 57.0 + 1.7 * sin(up.yzx * 31.0));
        to = at - ends.w * u_snKnots.w * stands(deep, since, made.w) * normalize(up + 0.34 * lean + 0.55 * ends.xyz);
        v_what = 1.0;
      } else {
        // Mist shines while the shock is on it alone
        if (since < 0.0 || since > 0.2) return;
        to = at;
        size = ends.w;
        v_what = 2.0;
      }
      // The shock's own light on what it has just struck, oxygen's while it is hot, sulphur's as it cools; the denser it is
      // the longer it shines
      float flash = since < 0.0 ? 0.0 : smoothstep(0.0, 0.02, since);
      float hot = exp(-max(since, 0.0) * 24.0);
      float cooled = smoothstep(0.02, 0.20, since) - 0.5;
      float shines = flash * exp(-max(since, 0.0) * mix(14.0, made.z > 0.85 ? 0.4 : 7.0, min(made.z * 2.5, 1.0)));
      float sulphur = clamp(0.5 + 0.62 * made.x + 0.75 * cooled, 0.0, 1.0);
      vec3 struck = 5.5 * u_snSmoke * u_snSmoke;
      vec3 lines = mix(1.25 * u_snOxygen, 1.35 * u_snSulphur, sulphur);
      // Some gas is hydrogen's, the star's own wind that the shock overtook
      lines = mix(lines, 1.3 * u_snHydrogen, made.y);
      if (v_what > 1.5) {
        light = 12.0 * flash * hot * struck;
        foot = light;
      } else {
        // Several lines of a stroke fall in one filter: none is of one pure colour, and the foot is the whiter end
        light = shines * mix(lines, struck, 0.55 * hot);
        foot = shines * mix(mix(lines, 1.15 * (u_snOxygen + 0.35 * u_snSulphur + 0.5 * u_snSmoke), 0.28), struck, 0.8 * hot);
        light = mix(light, shines * 1.2 * u_snSulphur, 0.45 * (1.0 - made.y));
      }
      // Once the reverse shock is through them all the ejecta cool and mix away, within one or two of the shocks' own times;
      // the shock's own sheets are what is left to see
      float shining = u_snStage_shocked * (1.0 - 0.98 * smoothstep(1.0, 2.5, u_snWind_age));
      // The sheaves are what a lopsided blast threw out
      if (made.z > 0.85) shining *= smoothstep(0.55, 1.0, u_snWind_lopsided);
      light *= shining;
      foot *= shining;
      // The decays' and the pulsar's light on what no shock has met yet
      vec3 cold = mix(vec3(1.0, 0.42, 0.14), vec3(1.0, 0.16, 0.06), smoothstep(0.2, 0.7, x));
      // and where the blast swept the envelope up, the walls' outer edges: a web round the glow
      cold *= 0.075 * smoothstep(0.70, 0.88, x) * u_snLight_glow * step(since, 0.0) * mix(1.0, 0.5, made.z);
      light += cold;
      foot += cold;
      if (u_snWind_light > 0.0) {
        // The nearer the pulsar the more its light tears the atoms: oxygen's lines, sulphur's behind them, hydrogen's outside
        // It is spent on a wall's face, so a thick one shines little more than a thin one
        // and the one wall that lies all along the ejecta's plane, which the sweep folds onto itself, no more than the rest
        float lit = u_snWind_light * (walls < ${(WALLS[0] + 0.1).toFixed(1)} ? 0.020 : 0.090) * pow(max(place.w, 0.02), -0.36) * mix(1.0, 0.55, skinOf(deep, made.w)) * (deep < 1.0 ? 1.0 : exp(-7.0 * (min(deep, 2.0) - 1.0)));
        float torn = deep + 0.22 * made.x + 0.18 * (fract(made.w * 5.17) - 0.5);
        float inside = smoothstep(0.66, 0.34, torn), outside = smoothstep(0.48, 0.80, torn);
        vec3 wind = lit * (inside * u_snOxygen + max(1.0 - inside - outside, 0.0) * u_snSulphur + outside * u_snHydrogen);
        light += wind;
        foot += wind;
      }
      // The fireball hides what lies in it and behind it
      if (u_snLight_depth > 0.0) {
        float bare = mix(1.0, smoothstep(u_snLight_photosphere, u_snLight_photosphere + 0.12, x), smoothstep(0.0, 0.08, u_snLight_depth));
        light *= bare;
        foot *= bare;
      }
      light *= place.w;
      foot *= place.w;
      // A thread is finer than a needle
      if (v_what < 1.5) size *= (v_what < 0.5 ? 0.62 : 1.0) * (0.6 + 0.9 * fract(made.w * 7.31));
    }
    if (dot(light, light) < 1e-9) return;
    vec3 p = at + u_snPlace.xyz, q = to + u_snPlace.xyz;
    vec3 seen = vec3(dot(p, u_snRight), dot(p, u_snDown), dot(p, u_snAhead));
    vec3 seenTo = vec3(dot(q, u_snRight), dot(q, u_snDown), dot(q, u_snAhead));
    if (seen.z < 0.02 || seenTo.z < 0.02) return;
    float scale = u_snView_focal / seen.z;
    vec2 px = u_snView.xy + seen.xy * scale;
    vec2 run = u_snView.xy + seenTo.xy * (u_snView_focal / seenTo.z) - px;
    float length_ = length(run);
    vec2 dir = length_ > 1e-3 ? run / length_ : vec2(1.0, 0.0);
    vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
    // Never thinner than a pixel, its light the same; one seen end on is a point of as much light
    float wide = max(size * scale, 0.55);
    float half_ = max(0.5 * length_, 0.35 * wide);
    // One the camera all but touches is a haze it is inside of, not a blot over the picture
    float most = v_what > 1.5 ? 160.0 : 26.0;
    if (wide > most || half_ > 4000.0) return;
    v_at = corner * vec2(half_ + 2.0 * wide, 2.0 * wide);
    v_half = vec2(half_, wide);
    vec2 spot = px + 0.5 * run + v_at.x * dir + v_at.y * vec2(-dir.y, dir.x);
    gl_Position = vec4(2.0 * spot.x / u_snTarget.x - 1.0, 1.0 - 2.0 * spot.y / u_snTarget.y, 0.0, 1.0);
    // On the near side, or beside the middle, as the march parts them
    vec3 sight = normalize(p);
    float behind = dot(at, sight);
    v_near = behind < ${BESIDE.toFixed(1)} * length(at - sight * behind) + unparted() ? 1.0 : 0.0;
    // The same light whatever its size on the picture. A needle seen end on hides most of its own light behind its foot, or
    // those that point at the camera stand among the rest as beads
    float lies = v_what == 1.0 ? max(half_, 0.35 * distance(at, to) * scale) : half_;
    float much = u_snKnots.y * scale * scale / (wide * (lies + 0.6 * wide)) * u_snStage_bright * smoothstep(most, 0.27 * most, wide);
    v_light = light * much;
    v_foot = foot * much;
  }
`

export const supernovaKnotFragment = `#version 300 es
  precision highp float;
  in vec2 v_at;
  flat in vec3 v_light;
  flat in vec3 v_foot;
  flat in vec2 v_half;
  flat in float v_what;
  flat in float v_near;
  layout(location = 0) out vec4 far;
  layout(location = 1) out vec4 near;
  void main () {
    // A round brush drawn from end to end: two stretches of a thread meet with neither a gap nor a bead
    vec2 at = v_at / v_half.y;
    float over = v_half.x / v_half.y;
    float along = clamp(0.5 + 0.5 * v_at.x / v_half.x, 0.0, 1.0);
    // A needle is bright and sharp at its foot and thins out to its tip
    float needle = v_what == 1.0 ? 1.0 : 0.0;
    float thin = mix(1.0, 1.0 + 0.8 * along, needle);
    float brush = 0.5 * (tanh(1.6 * (at.x + over)) - tanh(1.6 * (at.x - over))) * exp(-at.y * at.y * thin * thin);
    vec3 light = mix(v_foot, v_light, smoothstep(0.0, 0.8, along)) * (brush * mix(1.0, 1.7 * exp(-1.5 * along), needle));
    far = vec4(light * (1.0 - v_near), 0.0);
    near = vec4(light * v_near, 0.0);
  }
`
