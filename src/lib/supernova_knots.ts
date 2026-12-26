// The strokes of a supernova's ejecta: the lace a remnant is seen by (Cassiopeia A's, the Crab's), a million stretches of
// thin gas laid once in the speeds they left with and drawn each frame where those have brought them.
//
// - Where they lie is what the blast's own instabilities leave. Nickel's heat blows bubbles in the ejecta, whose walls
//   run out along the radius: where the reverse shock's thin shell cuts them, crests are lit that turn and join (the zero
//   sets of noise on the sphere of directions, which each is brought to by Newton's steps).
// - Rayleigh and Taylor's fingers stand across a crest: short flames combed outward along the radius, so dense that it
//   reads as one band with a sharp inner edge and a ragged outer one. A texel is a tuft of them, a stretch of the crest
//   with its flames (their row is drawn in the fragment), STRETCHES side by side along it.
// - Between the crests hang wisps, chains of WISP grains, two from one root. A few clusters fly ahead of the rest, thrown
//   out in sheaves on two sides.
// - They lie thick about a plane, few toward its poles.
// - What each is made of follows the star's layers, oxygen without, sulphur's group within, mixed by the plumes that
//   overturned them.
// - A stroke is dark till the reverse shock reaches it, flares in oxygen's light and cools into sulphur's and
//   hydrogen's, slowed as the shocked gas is, the denser the less.
// - A pulsar's wind sweeps the gas it has overtaken into a shell round its bubble, the Crab's cage: light gas pushes
//   heavy, so the flames hang inward, and the wind's light tears it by layers, oxygen's side to the pulsar, hydrogen's away.
//
// supernova_pass.ts lays and draws them; supernova.ts gives the shocks.

import { EDGE_SPEED, REVERSE, SEDOV_FROM } from './supernova'
import { declareRows } from './uniform_rows'
import { BESIDE, SUPERNOVA_NOISE_GLSL, SUPERNOVA_ROWS, SUPERNOVA_SHAPE_GLSL, SUPERNOVA_UNPARTED_GLSL } from './supernova_glsl'

/** Texels a side of the strokes' three maps, and so the most strokes there are */
export const KNOTS_SIDE = 1024
export const KNOTS_MOST = KNOTS_SIDE * KNOTS_SIDE
// The stretches of one thread, texels side by side
const STRETCHES = 16
// The grains of one wisp
const WISP = 4
// The walls' noise, cells to a radian: wide loops, narrower ones, a finer web between; and how it drifts with the speed
const WALLS = [1.7, 3.3, 6.4]
const DRIFT = 'vec3(0.9, -0.7, 0.8)'

// Lays the strokes, a texel each: the speed its first end left with (the ejecta's edge 1; for a knot of the old ring its
// place in it) and its light; what it is made of (-1 oxygen, 1 sulphur's group), its hydrogen, how dense it is (under 0 a
// knot of the ring) and a chance, over it which walls it hangs on (0, 1, 2: WALLS); the speed its other end left with, and how high its flames stand, under 0 (0, a grain)
export const supernovaKnotsFragment = `#version 300 es
  precision highp float;
  precision highp int;
  uniform float u_salt;
  layout(location = 0) out vec4 place;
  layout(location = 1) out vec4 made;
  layout(location = 2) out vec4 ends;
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
    float z = dot(way, POLE), to = z * (0.35 + 0.65 * abs(z));
    return normalize(way - z * POLE) * sqrt(max(1.0 - to * to, 0.0)) + to * POLE;
  }
  // Noise on the sphere of directions, crumpled by finer noise and drifting with the speed, so a wall leans a little off
  // the radius: its value and its slope along the sphere
  vec4 wallAt (vec3 way, float x, float size, uint salt) {
    vec3 q = way * size + x * ${DRIFT};
    vec4 n = noised(q, 0, salt) + vec4(0.34, vec3(0.34 * 2.3)) * noised(q * 2.3 + 1.7, 0, salt + 1u) + vec4(0.13, vec3(0.13 * 5.3)) * noised(q * 5.3 + 4.9, 0, salt + 2u);
    return vec4(n.x, n.yzw - way * dot(n.yzw, way));
  }
  // Brings a direction to the wall where that noise is "level", "share" of the way a step
  void gather (inout vec3 way, float x, float size, float level, float share, uint salt) {
    vec4 n = wallAt(way, x, size, salt);
    vec3 move = (n.x - level) * n.yzw / (dot(n.yzw, n.yzw) + 0.08);
    way = normalize(way - share * move * min(1.0, 0.35 / max(length(move), 1e-4)) / size);
  }

  void main () {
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
    bool crest = whose.x < 0.76;
    bool loose = whose.x > 0.965;
    // Two wisps share a root; a chain along a crest has one of its own
    uint root = crest ? chain : 8000000u + index / ${2 * WISP}u, wisp = index / ${WISP}u, grain = index % ${WISP}u;
    vec4 r0 = chance(uvec4(root, salt, 5u, 0u));
    vec4 r1 = chance(uvec4(root, salt, 6u, 0u));
    vec4 r2 = chance(uvec4(root, salt, 8u, 0u));
    // The speed it left with: most in the shell between the core and the envelope
    float x = r0.w < 0.92 ? 0.36 + 0.54 * r1.x : 0.36 * pow(r1.x, 0.5);
    vec3 way = anyThrown(r0.yz);
    int kind = r1.y < 0.62 ? 0 : (r1.y < 0.90 ? 1 : 2);
    float size = float[3](${WALLS.join(', ')})[kind];
    uint wall = salt + 11u + 10u * uint(size);
    vec3 from, to;
    float first, last;
    float ahead = 1.0;
    // How ragged the crest is here: a sharp lip in places, a wide comb in others
    float ragged = 0.15 + 1.5 * smoothstep(-0.05, 0.42, noised(way * 2.3 + 4.1, 0, salt + 41u).x);
    if (loose) {
      // A sheaf thrown out: seven of them, most on two sides
      float which = floor(r1.z * 7.0);
      vec4 s = chance(uvec4(uint(which), salt, 10u, 0u));
      vec3 side = normalize(vec3(which < 4.0 ? 0.86 : -0.80, which < 4.0 ? -0.38 : 0.42, 0.1) + 0.75 * (s.xyz - 0.5));
      vec3 off = spread(r2);
      way = normalize(side + (0.024 + 0.045 * s.w * s.w) * off + 0.06 * off.x * normalize(cross(side, s.zxy - 0.5)));
      x = 0.86;
      ahead = 0.90 + 0.12 * s.w + 0.24 * r1.w * r1.w;
    } else {
      for (int i = 0; i < 5; i++) gather(way, x, size, 0.0, 0.9, wall);
      way = normalize(way + (crest ? 0.0018 : 0.0090) * ragged * spread(r2));
    }
    float light;
    if (crest) {
      // Along the crest from where the chain starts, a grain a step
      float level = wallAt(way, x, size, wall).x;
      float run = (0.0040 + 0.0045 * r1.z) * (r1.w < 0.5 ? 1.0 : -1.0);
      for (uint i = 0u; i <= k; i++) {
        from = way;
        vec3 on = cross(way, normalize(wallAt(way, x, size, wall).yzw + 1e-4)) + 0.30 * cross(way, noised(way * 23.0 + 2.3, 0, salt + 19u).yzw);
        way = normalize(way + run * normalize(on));
        if (i % 3u == 2u) gather(way, x, size, level, 0.6, wall);
      }
      to = way;
      first = x * (1.0 + 0.060 * noised(from * 6.0 + 2.0 * whose.yzw, 0, salt + 43u).x + 0.022 * noised(from * 27.0, 0, salt + 47u).x);
      last = x * (1.0 + 0.060 * noised(to * 6.0 + 2.0 * whose.yzw, 0, salt + 43u).x + 0.022 * noised(to * 27.0, 0, salt + 47u).x);
      from *= first;
      to *= last;
      light = 0.75;
    } else {
      // Off the crest: outward, leaning with its neighbours and bent as it goes, each of the two its own way
      vec4 w0 = chance(uvec4(wisp, salt, 9u, 5u));
      float run = (loose ? 0.0016 + 0.0030 * w0.x : 0.0012 + 0.0030 * w0.x * w0.x) * (0.55 + 0.45 * ragged);
      vec3 lean = 1.2 * noised(way * 9.0 + 1.7, 0, salt + 37u).yzw + (loose ? 0.20 : 0.7) * (w0.yzw * 2.0 - 1.0);
      vec3 heading = normalize((loose ? 2.4 : 1.1) * way + 0.6 * lean);
      to = way * x;
      for (uint i = 0u; i <= grain; i++) {
        from = to;
        heading = normalize(heading + (loose ? 0.45 : 0.75) * noised(to * (loose ? 33.0 : 61.0) + 3.0 * w0.xyz * (loose ? 0.1 : 1.0), 0, salt + 53u).yzw);
        to = from + run * heading;
      }
      // It thins out toward its tip
      light = 1.0 - 0.21 * float(grain);
    }
    x = length(from);
    vec3 here = normalize(from);
    // How much there is along here: arcs that shine and arcs that are bare
    float off = dot(here, POLE);
    float arcs = 0.16 - 0.36 * smoothstep(0.10, 0.70, off * off) + 1.05 * noised(here * 0.95 + 3.3 + 0.3 * x, 0, salt + 59u).x + 0.50 * noised(here * 2.9, 0, salt + 61u).x + 0.34 * noised(here * 9.0, 0, salt + 67u).x + 0.18 * noised(here * 27.0, 0, salt + 69u).x;
    // One by one they are bright or faint, and here and there broken off
    light *= loose ? 0.10 * smoothstep(0.02, 0.30, noised(here * 13.0 + 6.1, 0, salt + 89u).x) : 0.16 * exp(8.6 * arcs);
    light *= crest ? 2.0 * exp(0.85 * spread(u1).z) * (u1.w < 0.16 ? 0.0 : 1.0) : (loose ? (r2.w < 0.55 ? 0.0 : 1.7 * exp(0.9 * spread(u1).z)) : exp(0.9 * spread(u1).z) * (u1.w < 0.24 ? 0.0 : 1.0));
    // Oxygen without, sulphur's group within, a plume at a time, and a little of its own
    float layer = 4.0 * (0.66 - x) + 7.0 * noised(here * 1.7 + 9.1, 0, salt + 71u).x + 3.0 * noised(here * 7.0, 0, salt + 73u).x + 0.9 * (r2.w - 0.5);
    place = vec4(from * ahead, min(light, crest ? 14.0 : 3.0));
    made = vec4(clamp(layer, -1.0, 1.0), loose ? 1.0 : 0.7 * smoothstep(0.40, 0.66, noised(here * 3.1 + 5.5, 0, salt + 79u).x), loose ? 0.9 : 0.4 * r2.z * r2.z, min(u0.x, 0.9999) + float(kind));
    // How high the flames stand here, under 0; 0, a grain
    ends = vec4(to * ahead, crest ? -(0.007 + 0.028 * smoothstep(-0.25, 0.45, noised(here * 3.7 + 7.7, 0, salt + 83u).x) + 0.020 * u1.y * u1.y) : 0.0);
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
  // Its light and what a part of its flames shine in beside; half its length and its width, or under 0 the flames in a
  // tuft; its chance; the side of the middle it is on
  flat out vec3 v_light;
  flat out vec3 v_beside;
  flat out vec2 v_half;
  flat out float v_chance;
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
  vec3 flownTo (vec3 speed, float dense, float size, out float since, out float deep) {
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
    } else if (u_snWind_light > 0.0) {
      // The bubble bulges between the threads that hold it
      float bubble = u_snWind_reach * (1.0 + 0.10 * sin(dot(along, vec3(4.1, -5.3, 3.2)) + 1.7 * sin(dot(along, vec3(-3.6, 2.4, 5.1)))) + 0.05 * sin(dot(along, vec3(-9.3, 7.2, 8.4))));
      deep = r / bubble;
      if (deep < 1.0) {
        // Swept, a wall that leaned with the speed is folded onto one thread
        float swept = smoothstep(0.0, 0.25, u_snWind_light);
        r = mix(r, bubble * (1.0 - 0.30 * (1.0 - deep)), swept);
        along = normalize(along + 0.85 * swept * (x - 0.6) / size * ${DRIFT});
      }
    } else if (u_snLight_glow > 0.0) {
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

  void main () {
    ivec2 texel = ivec2(gl_InstanceID % ${KNOTS_SIDE}, gl_InstanceID / ${KNOTS_SIDE});
    vec4 place = texelFetch(u_snMaps, ivec3(texel, 0), 0);
    vec4 made = texelFetch(u_snMaps, ivec3(texel, 1), 0);
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    v_light = vec3(0.0);
    v_at = vec2(0.0);
    v_half = vec2(1.0);
    v_beside = vec3(0.0);
    v_chance = 0.0;
    v_near = 0.0;
    vec3 at, to;
    vec3 light, beside = vec3(0.0);
    float high = 0.0;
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
      size *= 1.3;
    } else {
      vec4 ends = texelFetch(u_snMaps, ivec3(texel, 2), 0);
      float x = length(place.xyz);
      float walls = float[3](${WALLS.join(', ')})[int(made.w)];
      made.w = fract(made.w);
      float since, sinceTo, deep, deepTo;
      at = flownTo(place.xyz, made.z, walls, since, deep);
      to = flownTo(ends.xyz, made.z, walls, sinceTo, deepTo);
      // The sweep carries a grain, it does not draw it out
      if (deep < 1.0 && ends.w == 0.0) to = at + (to - at) * min(x * u_snShock_edge / max(length(at), 1e-3), 1.0);
      // Oxygen flares first and dies first; sulphur's group and hydrogen shine on as the knot cools
      float flash = since < 0.0 ? 0.0 : 0.25 + 0.75 * smoothstep(0.0, 0.10, since);
      float early = flash * exp(-since * mix(14.0, 1.6, made.z));
      float late = flash * (1.0 - exp(-since * 14.0)) * exp(-since * mix(9.0, 0.62, made.z));
      float oxygen = smoothstep(0.55, -0.75, made.x);
      float sulphur = smoothstep(-0.55, 0.75, made.x);
      light = u_snOxygen * (1.5 * oxygen * early + 0.7 * oxygen * late) + u_snSulphur * (1.8 * sulphur * late + 0.8 * sulphur * early);
      // Some gas is hydrogen's, the star's own wind that the shock overtook
      light = mix(light, u_snHydrogen * (1.2 * (early + late)), made.y);
      // Beside them, just struck and hottest, iron's lines and the light of the shock itself, and the other layer's gas
      beside = u_snSmoke * u_snSmoke * (3.4 * early) + 0.40 * (u_snOxygen * early + u_snSulphur * late);
      // The shock combs them outward, the wind inward; gas neither has met has none yet
      high = -ends.w * u_snKnots.w * (deep < 1.0 ? -1.0 : smoothstep(-0.001, 0.03, since));
      // Once the reverse shock is through them all the ejecta cool and mix away, within one or two of the shocks' own times;
      // the shock's own sheets are what is left to see
      float shining = u_snStage_shocked * (1.0 - 0.98 * smoothstep(1.0, 2.5, u_snWind_age));
      // The sheaves are what a lopsided blast threw out
      if (made.z > 0.85) shining *= min(u_snWind_lopsided, 1.0);
      light *= shining;
      beside *= shining;
      // The decays' and the pulsar's light on what no shock has met yet
      vec3 cold = mix(vec3(1.0, 0.42, 0.14), vec3(1.0, 0.16, 0.06), smoothstep(0.2, 0.7, x));
      // and where the blast swept the envelope up, the walls' outer edges: a web round the glow
      light += cold * (0.075 * smoothstep(0.70, 0.88, x) * u_snLight_glow * step(since, 0.0) * mix(1.0, 0.5, made.z));
      if (u_snWind_light > 0.0) {
        // The nearer the pulsar the more its light tears the atoms: oxygen's lines, sulphur's behind them, hydrogen's outside
        // It is spent on a wall's face, so a thick one shines little more than a thin one
        float lit = u_snWind_light * 0.10 * inversesqrt(max(place.w, 0.02)) * (deep < 1.0 ? 1.0 : exp(-5.0 * (min(deep, 2.0) - 1.0))) * step(since, 0.0);
        float torn = deep + 0.22 * made.x + 0.18 * (fract(made.w * 5.17) - 0.5);
        float inside = smoothstep(0.66, 0.34, torn), outside = smoothstep(0.48, 0.80, torn);
        light += lit * (inside * u_snOxygen + max(1.0 - inside - outside, 0.0) * u_snSulphur + outside * u_snHydrogen);
        beside += lit * (0.5 * u_snSulphur + 0.5 * u_snHydrogen);
      }
      // The fireball hides what lies in it and behind it
      if (u_snLight_photosphere > 0.02) light *= smoothstep(u_snLight_photosphere, u_snLight_photosphere + 0.12, x);
      // Several lines of a stroke fall in one filter: none is of one pure colour
      if (since >= 0.0) light = mix(light, beside, 0.05 + 0.25 * fract(made.w * 3.37));
      light *= place.w;
      beside = since < 0.0 && deep > 1.5 ? light : beside * place.w;
      size *= 0.6 + 0.9 * fract(made.w * 7.31);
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
    vec2 spot;
    float spread_;
    if (high != 0.0) {
      // A tuft: its foot is the stretch of the crest, its flames lean with their neighbours off the radius
      vec3 up = normalize(at);
      vec3 lean = sin(up.yzx * 17.0 + 2.1 * sin(up.zxy * 11.0) + vec3(0.7, 2.9, 5.1));
      // and each by itself a little more
      lean += 1.9 * (fract(made.w * vec3(13.7, 29.3, 61.1)) - 0.5);
      vec3 tip = p + high * normalize(up + 0.38 * lean);
      vec3 seenTip = vec3(dot(tip, u_snRight), dot(tip, u_snDown), dot(tip, u_snAhead));
      if (seenTip.z < 0.02) return;
      vec2 rise = u_snView.xy + seenTip.xy * (u_snView_focal / seenTip.z) - px;
      // Seen from above the flames are a line along the crest, a pixel wide at least
      vec2 side = vec2(-dir.y, dir.x);
      float across = dot(rise, side);
      rise += side * ((across < 0.0 ? -1.0 : 1.0) * max(1.3 - abs(across), 0.0));
      float foot = max(length_, 0.6);
      if (foot > 400.0 || length(rise) > 900.0) return;
      // A little over its neighbours at both ends, so the row has no seam
      vec2 on = 0.5 * corner + 0.5;
      spot = px - 0.5 * dir + on.x * dir * (foot + 1.0) + (1.25 * on.y - 0.12) * rise;
      v_at = vec2(on.x * (foot + 1.0) - 0.5, 1.25 * on.y - 0.12);
      v_half = vec2(foot, -max(length(rise), 1.3));
      spread_ = 0.42 * foot * max(abs(dot(rise, side)), 1.3);
    } else {
      // Never thinner than a pixel, its light the same; one seen end on is a point of as much light
      float wide = max(size * scale, 0.50);
      float half_ = max(0.5 * length_, 0.35 * wide);
      // One the camera all but touches is a haze it is inside of, not a blot over the picture
      light *= smoothstep(26.0, 7.0, wide);
      if (wide > 26.0 || half_ > 4000.0) return;
      v_at = corner * vec2(half_ + 2.0 * wide, 2.0 * wide);
      v_half = vec2(half_, wide);
      spot = px + 0.5 * run + v_at.x * dir + v_at.y * vec2(-dir.y, dir.x);
      spread_ = wide * half_;
    }
    gl_Position = vec4(2.0 * spot.x / u_snTarget.x - 1.0, 1.0 - 2.0 * spot.y / u_snTarget.y, 0.0, 1.0);
    // On the near side, or beside the middle, as the march parts them
    vec3 sight = normalize(p);
    float behind = dot(at, sight);
    v_near = behind < ${BESIDE.toFixed(1)} * length(at - sight * behind) + unparted() ? 1.0 : 0.0;
    float much = u_snKnots.y * scale * scale / spread_ * u_snStage_bright;
    v_light = light * much;
    v_beside = beside * much;
    v_chance = made.w;
  }
`

export const supernovaKnotFragment = `#version 300 es
  precision highp float;
  in vec2 v_at;
  flat in vec3 v_light;
  flat in vec3 v_beside;
  flat in vec2 v_half;
  flat in float v_chance;
  flat in float v_near;
  layout(location = 0) out vec4 far;
  layout(location = 1) out vec4 near;
  float some (float n) { return fract(sin(n * 12.9898 + v_chance * 78.233) * 43758.5453); }
  // A flame at its place in the row: a chain of grains a pixel and a half wide from the crest to its own height, brightest
  // at its foot
  vec3 flame (float n, float x, float up) {
    float tall = 0.25 + 0.75 * some(n + 0.31);
    float off = x - (n + 0.5 + 0.7 * (some(n + 0.77) - 0.5)) * 1.7 - 1.6 * (some(n + 0.13) - 0.5) * up;
    float bright = some(n + 0.59);
    // Their feet are not in rank
    up -= 0.24 * some(n + 0.67) * some(n + 0.05);
    // Its grains, some three pixels each, some of them missing
    float place = up * -v_half.y / 3.2 + 7.0 * some(n + 0.43), grain = floor(place);
    float grains = mix(some(grain + 17.0 * n + 0.21), some(grain + 1.0 + 17.0 * n + 0.21), smoothstep(0.55, 1.0, place - grain));
    float body = smoothstep(-0.10, 0.03, up) * exp(-2.6 * max(up, 0.0) / tall) * smoothstep(tall, 0.55 * tall, up);
    body *= mix(1.0, 3.2 * grains * grains, smoothstep(0.02, 0.15, up));
    return mix(v_light, v_beside, step(0.48, some(n + 0.91))) * (body * exp(-1.9 * off * off) * (0.36 + 1.9 * bright * bright * bright));
  }
  void main () {
    vec3 light;
    if (v_half.y < 0.0) {
      float n = floor(v_at.x / 1.7);
      light = 2.3 * (flame(n - 1.0, v_at.x, v_at.y) + flame(n, v_at.x, v_at.y) + flame(n + 1.0, v_at.x, v_at.y));
      light *= smoothstep(-0.5, 0.5, v_at.x) * smoothstep(v_half.x + 0.5, v_half.x - 0.5, v_at.x);
    } else {
      // A round brush drawn from end to end: two grains of a chain meet with neither a gap nor a bead
      vec2 at = v_at / v_half.y;
      float over = v_half.x / v_half.y;
      light = v_light * (0.5 * (tanh(1.2 * (at.x + over)) - tanh(1.2 * (at.x - over))) * exp(-at.y * at.y));
    }
    far = vec4(light * (1.0 - v_near), 0.0);
    near = vec4(light * v_near, 0.0);
  }
`
