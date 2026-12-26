// The knots of a supernova's ejecta: the dense clumps and hairs a remnant is seen by (Cassiopeia A's, the Crab's),
// a million points laid once in the speeds they left with and drawn each frame where those have brought them.
//
// - Where they lie is what the blast's own instabilities leave. Nickel's heat blows bubbles in the ejecta, whose
//   walls gather the rest into a foam (the zero sets of broad noise, which each knot is brought to by Newton's
//   steps); where two walls meet runs a thread; Rayleigh and Taylor's fingers draw the threads' knots out along the
//   radius into hairs; and turbulence bends it all, less at each smaller size.
// - What each is made of follows the star's layers, oxygen without, sulphur's group within, mixed by the plumes that
//   overturned them.
// - A knot is dark till the reverse shock reaches it, flares in oxygen's light and cools into sulphur's and
//   hydrogen's, slowed as the shocked gas is, the denser the less.
//
// supernova_pass.ts lays and draws them; supernova.ts gives the shocks.

import { EDGE_SPEED, REVERSE, SEDOV_FROM } from './supernova'
import { declareRows } from './uniform_rows'
import { BESIDE, SUPERNOVA_NOISE_GLSL, SUPERNOVA_ROWS, SUPERNOVA_SHAPE_GLSL, SUPERNOVA_UNPARTED_GLSL } from './supernova_glsl'

/** Texels a side of the knots' two maps, and so the most knots there are */
export const KNOTS_SIDE = 1024
export const KNOTS_MOST = KNOTS_SIDE * KNOTS_SIDE

// Lays the knots, a texel each: the speed it left with (the ejecta's edge 1; a knot of the old ring its place in it) and its light, then what
// it is made of (-1 oxygen, 1 sulphur's group), its hydrogen, how dense it is (under 0 a knot of the ring) and a chance
export const supernovaKnotsFragment = `#version 300 es
  precision highp float;
  precision highp int;
  uniform float u_salt;
  layout(location = 0) out vec4 place;
  layout(location = 1) out vec4 made;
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
  // Brings a place to the surface where noise of "size" is "level", "share" of the way a step
  void gather (inout vec3 p, float size, float level, float share, uint salt) {
    vec4 n = noised(p * size, 0, salt);
    vec3 move = (n.x - level) * n.yzw / (dot(n.yzw, n.yzw) + 0.06);
    float far_ = length(move);
    p -= share * move * min(1.0, 0.45 / max(far_, 1e-4)) / size;
  }
  // A turning flow of noise, which bends without gathering
  vec3 bend (vec3 p, float size, uint salt) {
    vec3 a = noised(p * size, 0, salt).yzw;
    vec3 b = noised(p * size + 7.7, 0, salt + 3u).yzw;
    return cross(a, b) / size;
  }

  void main () {
    uint index = uint(gl_FragCoord.x) + uint(gl_FragCoord.y) * ${KNOTS_SIDE}u;
    uint salt = uint(u_salt) + 211u;
    vec4 u0 = chance(uvec4(index, salt, 1u, 0u));
    vec4 u1 = chance(uvec4(index, salt, 2u, 0u));
    vec4 u2 = chance(uvec4(index, salt, 3u, 0u));
    vec4 u3 = chance(uvec4(index, salt, 4u, 0u));
    if (u0.x < 0.05) {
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
      return;
    }
    // Where it starts: most in the shell between the core and the envelope, some in the core
    vec3 way = anyWay(u0.yz);
    float speed = u0.w < 0.86 ? 0.42 + 0.46 * pow(u1.x, 0.8) : 0.42 * pow(u1.x, 0.5);
    vec3 p = way * speed;
    // The bubbles' walls, then the threads where they meet, then fibres and knots along those
    float kind = u1.y;
    for (int i = 0; i < 3; i++) gather(p, 2.2, 0.02, 0.85, salt + 11u);
    if (kind < 0.72) for (int i = 0; i < 3; i++) {
      gather(p, 3.4, 0.0, 0.9, salt + 13u);
      gather(p, 2.2, 0.02, 0.7, salt + 11u);
    }
    p += 0.055 * bend(p, 2.6, salt + 19u) + 0.05 * bend(p, 6.0, salt + 23u);
    if (kind < 0.85) for (int i = 0; i < 2; i++) gather(p, 13.0, 0.0, 0.8, salt + 29u);
    float clump = 0.0;
    if (kind < 0.46) {
      for (int i = 0; i < 2; i++) gather(p, 41.0, 0.05, 0.75, salt + 31u);
      for (int i = 0; i < 2; i++) gather(p, 47.0, -0.05, 0.75, salt + 37u);
      clump = 1.0;
    }
    // Rayleigh and Taylor's hairs: drawn out along the radius, outward more than in
    float hair = kind < 0.16 ? 0.9 : (kind < 0.46 ? 0.30 : 0.10);
    float drawn = (u2.x * u2.x - 0.12) * hair * (0.02 + 0.13 * smoothstep(-0.1, 0.4, noised(p * 4.0, 0, salt + 41u).x));
    p *= 1.0 + drawn;
    p += 0.030 * bend(p, 17.0, salt + 43u) * (0.35 + abs(drawn) * 6.0);
    p += spread(u3) * (kind < 0.85 ? 0.0016 + 0.012 * pow(u2.y, 4.0) : 0.012 + 0.03 * u2.y * u2.y);
    // A few run ahead of all the rest
    if (u2.z < 0.035) p *= 1.0 + 0.28 * u2.w * u2.w;
    float x = length(p);
    // How much there is along here: arcs that shine and arcs that are bare
    float arcs = noised(p * 1.55 + 3.3, 0, salt + 47u).x + 0.5 * noised(p * 3.6, 0, salt + 53u).x + 0.35 * noised(p * 9.0, 0, salt + 59u).x;
    float light = 0.8 * exp(5.6 * arcs + 1.05 * spread(u1).z) * (kind < 0.85 ? 1.0 : 0.30) * mix(1.0, 1.2, clump);
    float layer = 5.0 * (0.62 - x) + 5.5 * noised(p * 2.3 + 9.1, 0, salt + 61u).x + 2.4 * noised(p * 7.0, 0, salt + 67u).x;
    place = vec4(p, min(light, 7.0));
    made = vec4(clamp(layer, -1.0, 1.0), smoothstep(0.62, 0.95, x + 0.3 * arcs), clump * (0.45 + 0.55 * u3.w) , u3.x);
  }
`

// Draws them: a quad each, no vertex handed over, lit in two targets by the side of the middle it stands on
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
  // The knots drawn, each one's light, its size (the shock's radius), how far its hair is drawn out
  uniform vec4 u_snKnots;
  // The ring's light, its radius over the shock's, and the way its axis points (turned about the line of sight's across)
  uniform vec4 u_snRing;
  uniform vec2 u_snTarget;
  out vec3 v_light;
  out vec2 v_at;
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

  void main () {
    ivec2 texel = ivec2(gl_InstanceID % ${KNOTS_SIDE}, gl_InstanceID / ${KNOTS_SIDE});
    vec4 place = texelFetch(u_snMaps, ivec3(texel, 0), 0);
    vec4 made = texelFetch(u_snMaps, ivec3(texel, 1), 0);
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    v_light = vec3(0.0);
    v_at = vec2(0.0);
    v_near = 0.0;
    vec3 at, along;
    vec3 light;
    float size = u_snKnots.z;
    float drawnOut = 0.0;
    if (made.z < 0.0) {
      if (u_snRing.x <= 0.0) return;
      float c = cos(u_snRing.z), s = sin(u_snRing.z), ct = cos(u_snRing.w), st = sin(u_snRing.w);
      vec3 p = place.xyz;
      p = vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
      p = vec3(ct * p.x + st * p.z, p.y, -st * p.x + ct * p.z);
      at = p * u_snRing.y;
      along = normalize(at);
      // Lit faintly by the flash, then bead by bead as the shock runs into it, and spent once it is past
      float inner = abs(place.z) < 0.7 ? 1.0 : 0.0;
      float met = (1.0 - u_snRing.y * length(place.xyz)) / max(u_snRing.y, 0.05) + 0.10 * (made.w - 0.5);
      float struck = inner * smoothstep(-0.10, 0.06, met) * exp(-max(met, 0.0) * 2.2);
      light = mix(u_snHydrogen, u_snSulphur, 0.35) * 0.55 * place.w * exp(-max(met, 0.0) * 3.0) +
        struck * place.w * 7.0 * mix(vec3(1.0, 0.80, 0.52), vec3(1.0, 0.45, 0.22), clamp(met * 2.5 + made.w * 0.4, 0.0, 1.0));
      light *= u_snRing.x * 3.0;
      size *= 1.3;
    } else {
      float x = length(place.xyz);
      along = place.xyz / max(x, 1e-4);
      float free_ = x * u_snShock_edge;
      float r = free_;
      float since = -1.0;
      float turned = reverseOf(along);
      if (free_ > turned) {
        float room = max(u_snShock_contact - turned, 0.02);
        float held = turned + room * (1.0 - exp(-(free_ - turned) / room));
        // Where the held gas gathers its fingers reach back in, a stretch of the shell together
        float finger = 0.5 + 0.5 * sin(dot(along, vec3(13.0, -9.0, 7.0)) + 2.2 * sin(dot(along, vec3(-6.0, 11.0, 8.0))) + 1.7 * sin(dot(along, vec3(17.0, 5.0, -12.0))));
        held -= room * (0.15 * finger * finger + 0.05 * made.w * made.w) * smoothstep(0.35, 1.0, (held - turned) / room);
        r = mix(held, min(free_, 1.0 + 0.05 * made.w), 0.32 * made.z * (1.0 - u_snShock_aged));
        since = max(log(u_snWind_age / metAt(x)), 0.0);
      }
      // An old remnant's gas has been turned over: its threads swirl across the radius too
      vec3 swirl = sin(along.zxy * 9.0 + 2.6 * sin(along.yzx * 6.0) + vec3(0.4, 2.1, 4.3)) + 0.55 * sin(along.yzx * 21.0 + 2.0 * sin(along.zxy * 15.0));
      along = normalize(along + 0.075 * smoothstep(0.6, 4.0, u_snWind_age) * smoothstep(0.1, 0.6, r) * swirl);
      at = along * (r * shapeOf(along));
      // Oxygen flares first and dies first; sulphur's group and hydrogen shine on as the knot cools
      float flash = since < 0.0 ? 0.0 : 0.25 + 0.75 * smoothstep(0.0, 0.10, since);
      float early = flash * exp(-since * mix(3.0, 1.6, made.z));
      float late = flash * (1.0 - exp(-since * 3.5)) * exp(-since * mix(1.5, 0.62, made.z));
      float oxygen = smoothstep(0.55, -0.75, made.x);
      float sulphur = smoothstep(-0.55, 0.75, made.x);
      light = u_snOxygen * (1.7 * oxygen * early + 0.35 * oxygen * late) + u_snSulphur * (1.5 * sulphur * late + 0.5 * sulphur * early) +
        u_snHydrogen * (0.5 * made.y * (early + late));
      // Once the reverse shock is through them all the ejecta cool and mix away, within one or two of the shocks' own times;
      // the shock's own sheets are what is left to see
      light *= u_snStage_shocked * (1.0 - 0.98 * smoothstep(1.0, 2.5, u_snWind_age));
      // The decays' and the pulsar's light on what no shock has met yet
      vec3 cold = mix(vec3(1.0, 0.42, 0.14), vec3(1.0, 0.16, 0.06), smoothstep(0.2, 0.7, x));
      light += cold * (0.10 * u_snLight_glow * step(since, 0.0) * mix(1.0, 0.5, made.z));
      if (u_snWind_light > 0.0) {
        float lit = u_snWind_light * exp(-max(r / u_snWind_reach - 0.8, 0.0) * 2.0);
        light += lit * (oxygen * u_snOxygen * 0.35 + sulphur * u_snSulphur * 0.5 + 0.2 * u_snHydrogen);
      }
      // The fireball hides what lies in it and behind it
      if (u_snLight_photosphere > 0.02) light *= smoothstep(u_snLight_photosphere, u_snLight_photosphere + 0.12, x);
      light *= place.w;
      // Many lines beside the one that leads: a knot is never one pure colour
      light = mix(vec3(dot(light, vec3(0.30, 0.55, 0.15))), light, 0.84);
      drawnOut = u_snKnots.w * (0.4 + 1.2 * made.w) * mix(0.5, 1.0, made.z);
      size *= 0.6 + 0.9 * fract(made.w * 7.31);
    }
    if (dot(light, light) < 1e-9) return;
    vec3 p = at + u_snPlace.xyz;
    vec3 seen = vec3(dot(p, u_snRight), dot(p, u_snDown), dot(p, u_snAhead));
    if (seen.z < 0.02) return;
    float scale = u_snView_focal / seen.z;
    vec2 px = u_snView.xy + seen.xy * scale;
    vec3 q = p + along * 0.01;
    vec3 seenOut = vec3(dot(q, u_snRight), dot(q, u_snDown), dot(q, u_snAhead));
    vec2 out_ = u_snView.xy + seenOut.xy * (u_snView_focal / seenOut.z) - px;
    float slant = length(out_) / (0.01 * scale);
    vec2 dir = slant > 1e-3 ? normalize(out_) : vec2(1.0, 0.0);
    // Never thinner than a pixel, its light the same: a knot far off is a point, one near is a blot
    float wide = max(size * scale, 0.62);
    float long_ = max(size * scale * (1.0 + drawnOut * min(slant, 1.0)), wide);
    // One the camera all but touches is a haze it is inside of, not a blot over the picture
    light *= smoothstep(26.0, 7.0, wide);
    if (wide > 26.0) return;
    vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
    vec2 spot = px + (corner.x * long_ * dir + corner.y * wide * vec2(-dir.y, dir.x)) * 2.2;
    gl_Position = vec4(2.0 * spot.x / u_snTarget.x - 1.0, 1.0 - 2.0 * spot.y / u_snTarget.y, 0.0, 1.0);
    v_at = corner * 2.2;
    // On the near side, or beside the middle, as the march parts them
    vec3 sight = normalize(p);
    float behind = dot(at, sight);
    v_near = behind < ${BESIDE.toFixed(1)} * length(at - sight * behind) + unparted() ? 1.0 : 0.0;
    v_light = light * (u_snKnots.y * scale * scale / (wide * long_) * u_snStage_bright);
  }
`

export const supernovaKnotFragment = `#version 300 es
  precision highp float;
  in vec3 v_light;
  in vec2 v_at;
  flat in float v_near;
  layout(location = 0) out vec4 far;
  layout(location = 1) out vec4 near;
  void main () {
    vec3 light = v_light * exp(-dot(v_at, v_at));
    far = vec4(light * (1.0 - v_near), 0.0);
    near = vec4(light * v_near, 0.0);
  }
`
