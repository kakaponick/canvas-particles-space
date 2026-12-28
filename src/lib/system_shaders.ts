// How a star system's bodies are drawn (system_pass.ts runs it, system_light.ts lays its numbers): each an opaque ball,
// at each of a hole's two images, its faces lit.
//
// - The ball is a lattice of points on it, each carried to where the hole's rays show it (imageShift of behind_glsl.ts, as
//   the field's matter is). The lattice is cut by half planes about the line from the camera through the hole's middle,
//   the one line a hole draws out into a ring: every half plane has its own points on it, so a body behind the hole is
//   drawn out whole and no triangle ever crosses the shadow. One that line misses is cut about the line beside it that
//   touches the ball.
// - A pixel's ray passes the body's middle at a distance no point along the ray changes, and the lattice hands every
//   pixel a point of its ray and the way the light leaves there. So the limb, the normal and the pixel's share of the disc
//   are the ball's own, however coarse the lattice is; a body thinner on the picture than a pixel is drawn that wide with
//   its share of the light.
// - A star's face is a black body seen to an optical depth of one: Eddington's grey atmosphere, T^4 = T_eff^4 (3/4 mu +
//   1/2) at the cosine mu from its zenith, so its limb is darker and redder. Its grain and spots are its convection's,
//   which fade from 6200 K to none at 8200.
// - A world gives back the light of every star of the system, 1 / d^2, over its horizon as much of the star's disc as
//   stands there (starOver) and is not covered by another body (discsOver): its terminator, its phases and its eclipses.
//   Simplifications, taken as recommended (the operator's standing word of 09.12.2026, 26.12.2026):
//   1. It leaves out the light worlds throw on each other and the disc's and the field's, for which Fill Light stands.
//      It stops holding on a night side near a large lit world. Nature's would cost a sum over the other worlds' lit
//      discs in every pixel, as much again as the stars'.
//   2. It leaves out the hole's bend of a star's light on its way to a world. It stops holding where the hole stands
//      between the two within some 5 r_s of the line, where the world would be lit from a ring round it, brighter.
//      Nature's would cost the image's solve for each star and pixel, some 20 of the field's a pixel.
//   3. It leaves out how a star's limb is darker than its middle: a penumbra counts the disc's covered share, each part
//      as bright. It stops holding in a penumbra, by 2 % of the star's light at most, and where only a thin crescent of
//      the limb still shines, which gives half of what is counted. Nature's would cost the limb's law summed over the
//      covered part, some 8 points of it a pixel in a penumbra.
//   4. Of two bodies before one star each takes its share of what the other leaves, wherever they overlap. It stops
//      holding where two penumbras fall on one place. Nature's would cost the area three discs share, in closed form.
//   5. The light that falls on a world past the world's own bend of it comes in at Beloborodov's closed form (2002), cos a = u +
//      (1 - u) cos psi, psi the star's angle from the zenith afar and u the world's Schwarzschild radius over its own. It
//      leaves out 0.002 of that cosine on a world of 5 of its Schwarzschild radii, 0.01 at 3. It stops holding on a dark
//      body denser than that. Nature's would cost faceTurn solved backward, some three rounds of it a star and pixel.
// - A body's own mass bends the light of its face (faceTurn), so a dense one is seen larger than it is and round its limb.
//
// Lengths are in the system's unit, r_s of the main hole before it grew, in the camera's frame (right, down, ahead).
import { BEHIND_GLSL } from './behind_glsl'
import { PER_WHITE, STAR_WHITE } from './black_body'
import { MODERN_VERTEX } from './gl_program'
import { LIGHT_TIME_GLSL } from './light_time'
import { SHIFT_GLSL } from './shift_light'
import { SYSTEM_MOST } from './star_system'
import { MOTION_LIGHT_GLSL } from './step_light'
import { LIGHT_DELAY_GLSL } from './step_retarded'
import { ORDER_GLSL, SYSTEM_SPOTS } from './system_light'
import { declareRows, type UniformRows } from './uniform_rows'
import { LEAST_CLIMB, SHADOW_RADII } from './units'

// The share of a pixel a body covers from which the pixel is the body's: what stands behind is not laid there, and the
// trails it held are taken. Half: at a body's edge as much is laid too much as is left out, and no outline shows
const HOLDS = '0.5'

export const SYSTEM_BODY_ROWS = {
  // Where its light left it, about, and the radius it is seen at; its speed, and how long ago of the light's time that place is
  bodyAt: ['place.x', 'place.y', 'place.z', 'radius'],
  bodyGoes: ['speed.x', 'speed.y', 'speed.z', 'delay'],
  // Its motion as who stands still beside it counts it, the doublings of its light's shift that are the same all over it;
  // that observer's own speed round a spinning hole, Particle Doppler
  bodyMotion: ['own.x', 'own.y', 'own.z', 'shift'],
  bodyObserver: ['turn.x', 'turn.y', 'turn.z', 'doppler'],
  // Its own well: its Schwarzschild radius over its radius, the sine from the zenith its limb's light leaves at, its radius
  // and 1 where it is drawn over another body
  bodyWell: ['deep', 'reach', 'surface', 'over'],
  // Each hole in the layer: its middle, its shadow's radius there (0: none) and its distance; and its spin's axis and chi
  bodyMain: ['centre.x', 'centre.y', 'radius', 'away'],
  bodySecond: ['centre.x', 'centre.y', 'radius', 'away'],
  bodyMainSpin: ['axis.x', 'axis.y', 'axis.z', 'chi'],
  bodySecondSpin: ['axis.x', 'axis.y', 'axis.z', 'chi'],
  // The camera: its vanishing point and its focal length in the layer, Ray Image
  bodyEye: ['vanish.x', 'vanish.y', 'focal', 'rayImage'],
  // The hole's mass over the one its shadow gives and its growth (BEHIND_GLSL), the light's time every body shares, the
  // nearest the camera sees (rayOrder)
  bodyLens: ['mass', 'growth', 'shared', 'near'],
  // Each hole's outline as shadowToward reads it
  bodyShape: ['mainSpins', 'mainTurn', 'secondSpins', 'secondTurn'],
  // How the other hole's rays show the space about each (besideMoved of behind_glsl.ts)
  bodyMainBent: ['middle', 'level', 'slope', 'curve'],
  bodySecondBent: ['middle', 'level', 'slope', 'curve'],
  // and 1 for a lattice that is flat, the disc across the ball's middle: with gas round it a ray beside a hole bends within the ball, and
  // is told by where it passes the middle, not by where it comes to the ball
  bodyBentRoom: ['main', 'second', 'flat'],
  // The lattice: half planes round the ball and points along each; 1 while the second image is drawn; 1 for a body in a
  // hole's stead, handed where its light left it
  bodyLattice: ['around', 'along', 'second', 'stead'],
  // Its face: Light times Brightness, a seed, 1 for one that goes round another world, how wet it looks
  bodyFace: ['light', 'seed', 'moon', 'wet'],
  // Its ground's colour as light, a world's, and its heat (0: a world)
  bodyGround: ['colour.r', 'colour.g', 'colour.b', 'heat'],
  // Fill Light, Detail, Beaming, 1 for one that stands behind what the composite draws at the centre
  bodyLook: ['fill', 'detail', 'beam', 'behind']
} as const satisfies UniformRows

export const systemBodyVertexShaderSource = MODERN_VERTEX + `
  precision highp float;
  uniform vec2 u_resolution;
${declareRows(SYSTEM_BODY_ROWS)}
${BEHIND_GLSL}${LIGHT_TIME_GLSL}${LIGHT_DELAY_GLSL}${SHIFT_GLSL}
  const float LEAST_CLIMB = ${LEAST_CLIMB};
${MOTION_LIGHT_GLSL}${ORDER_GLSL}
  out vec3 v_local;    // the point of the ball it stands at, radii from its middle
  out vec3 v_way;      // the way the light that shows it leaves it
  out vec2 v_seen;     // the doublings its light is shifted by, the share of the pixel's light it holds
  // Where the straight projection is drawn: the pixel from each hole's middle, its shadow's radius that way and how far
  // behind the hole the point stands
  out vec4 v_main;
  out vec4 v_second;

  const float MOST_WIDE = 40.0;   // the most the ball is drawn larger than it is, so an image a hair thick holds a pixel's width
  const float RIM = 1.25;         // how far past the ball's edge its lattice reaches, pixels

  // Where the ball's middle was when the light of this image the camera sees now left it: the place it was taken at,
  // carried on by its speed over what is left of the light's time (lightDelay), two of the light's times and the secant
  vec3 leftAt (vec4 hole, vec3 eye, bool other) {
    vec3 place = u_bodyAt_place;
    vec3 speed = u_bodyGoes_speed;
    if (dot(speed, speed) <= 0.0) return place;
    float seed = 0.0;
    float s0 = u_bodyGoes_delay;
    float s1 = lightDelay(place, hole, eye, 1.0, other, seed) - u_bodyLens_shared;
    float s2 = lightDelay(place - speed * (s1 - s0), hole, eye, 1.0, other, seed) - u_bodyLens_shared;
    float slope = abs(s1 - s0) > 0.0001 ? clamp((s2 - s1) / (s1 - s0), -0.9, 0.9) : 0.0;
    return place - speed * ((s2 - slope * s1) / (1.0 - slope) - s0);
  }

  // A stretch of the ball beside a hole is shorter along the radius than who stands still there measures it: the way out from
  // the hole, and how much of the stretch along it is lost, below 0 (none: no hole)
  vec4 held (vec3 centre, vec4 hole, vec3 eye) {
    if (hole.z <= 0.0) return vec4(0.0);
    vec3 from = centre - vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w);
    float away = length(from);
    float size = hole.z * hole.w / (eye.z * ${SHADOW_RADII.toFixed(8)});
    return vec4(from / max(away, 0.000001), sqrt(max(1.0 - size / max(away, size * 1.01), 0.0)) - 1.0);
  }
  vec3 shrunk (vec3 offset, vec4 one, vec4 two) {
    return offset + one.xyz * (one.w * dot(offset, one.xyz)) + two.xyz * (two.w * dot(offset, two.xyz));
  }
  // What shrunk makes "offset" of: one hole's share taken back, then the other's (Sherman and Morrison)
  vec3 unshrunk (vec3 offset, vec4 one, vec4 two) {
    float back = one.w / (1.0 + one.w);
    vec3 first = offset - one.xyz * (back * dot(offset, one.xyz));
    vec3 other = two.xyz - one.xyz * (back * dot(two.xyz, one.xyz));
    return first - other * (two.w * dot(first, two.xyz) / (1.0 + two.w * dot(other, two.xyz)));
  }

  // A body no hole's rays move: the cone of the camera's rays that meet it, each point of the lattice a ray, so a pixel has its
  // own ray whole and the camera may come as near as the surface. A point of the ball is the camera's own place from its middle,
  // which every ray passes through; its depth is where the ray meets the ball
  void straightCone (vec3 centre, float radius, vec3 eye) {
    float away = length(centre);
    vec3 along = centre / away;
    vec3 first = normalize(cross(along, abs(along.x) < 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
    vec3 aside = cross(along, first);
    int row = int(u_bodyLattice_along) + 1;
    float turn = 6.2831853 * float(gl_VertexID / row) / u_bodyLattice_around;
    // A round of straight sides holds the whole of a circle as much smaller
    float wide = asin(min(radius / away, 1.0)) / cos(3.14159265 / u_bodyLattice_around) + 2.0 * RIM / eye.z;
    float angle = min(wide, 1.55) * float(gl_VertexID % row) / u_bodyLattice_along;
    vec3 ray = along * cos(angle) + (first * cos(turn) + aside * sin(turn)) * sin(angle);
    // One that never comes to the picture is held at its side, as far out as no frame reaches
    ray.z = max(ray.z, 0.05);
    vec3 to = ray / ray.z;
    ray = normalize(ray);
    float near = dot(centre, ray);
    float under = max(radius * radius - max(away * away - near * near, 0.0), 0.0);
    v_local = -centre / radius;
    v_way = -to;
    v_seen = vec2(u_bodyMotion_shift + u_bodyObserver_doppler * (motionShift(u_bodyMotion_own, -ray) + framed(u_bodyObserver_turn, -ray)), 1.0);
    v_main = v_second = vec4(0.0, 0.0, 0.0, -1.0);
    gl_Position = vec4((eye.xy + eye.z * to.xy) / u_resolution * 2.0 - 1.0, rayOrder((near - sqrt(under)) * ray.z, u_bodyLens_near), 1.0);
  }

  void main () {
    imageMass = u_bodyLens_mass > 0.0 ? u_bodyLens_mass : 1.0;
    imageGrowth = u_bodyLens_growth;
    imagePaired = u_bodyMain_radius > 0.0 && u_bodySecond_radius > 0.0 ? 1.0 : 0.0;
    bool other = u_bodyLattice_second > 0.5;
    vec3 eye = vec3(u_bodyEye_vanish, u_bodyEye_focal);
    float image = u_bodyEye_rayImage;
    vec4 one = vec4(u_bodyMain_centre, u_bodyMain_radius, u_bodyMain_away);
    vec4 two = vec4(u_bodySecond_centre, u_bodySecond_radius, u_bodySecond_away);
    float radius = u_bodyAt_radius;
    // The hole whose image it is: the one it stands nearer in that hole's own radii
    vec2 about = eye.xy + eye.z * u_bodyAt_place.xy / u_bodyAt_place.z;
    bool ofMain = two.z <= 0.0 || (one.z > 0.0 && imagedBy(about, u_bodyAt_place.z, one, two, eye) == 0);
    vec4 hole = ofMain ? one : two;
    vec2 spin = ofMain ? vec2(u_bodyShape_mainSpins, u_bodyShape_mainTurn) : vec2(u_bodyShape_secondSpins, u_bodyShape_secondTurn);
    vec4 kerr = ofMain ? vec4(u_bodyMainSpin_axis, u_bodyMainSpin_chi) : vec4(u_bodySecondSpin_axis, u_bodySecondSpin_chi);
    imageKerr = imageGrowth == 0.0 && hole.z > 0.0 ? kerr : vec4(0.0);
    vec3 centre = leftAt(hole, eye, other);
    if (one.z <= 0.0 && two.z <= 0.0) {
      straightCone(centre, radius, eye);
      return;
    }
    vec3 holeAt = vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w);
    bool bent = hole.z > 0.0 && image > 0.0;

    // How thin its image is, in pixels, by the rays' stretch at its middle, and so how much larger its lattice is
    // drawn: the pixels at its edge lie in it whole
    vec2 middle = eye.xy + eye.z * centre.xy / centre.z;
    float wide = radius * eye.z / abs(centre.z);
    float thin = wide;
    float seed = 0.0;
    float stretch;
    vec3 way;
    if (bent) {
      vec2 moved = imageShift(middle, centre.z, hole, eye, spin, other, seed, true, stretch, way);
      vec2 across = middle - hole.xy;
      thin = wide * min(abs(stretch), length(across + moved) / max(length(across), 0.001));
      if (!other) thin = mix(wide, min(thin, 4.0 * wide), image);
    }
    float room = hole.z > 0.0 ? 0.6 * length(centre - holeAt) / radius : MOST_WIDE;
    float larger = clamp(1.05 + RIM / max(thin, 0.0001), 1.0, max(min(MOST_WIDE, room), 1.2));
    float shown = other ? image * smoothstep(0.5 * RIM, RIM, thin * (larger - 1.0) + thin) : 1.0;
    float ball = radius * larger;

    // The lattice: about the line through the hole's middle, or beside it the line that touches the ball. It is laid on the ball
    // as who stands there measures it, about the line that the holes' shortening takes to the camera's own: laid about the
    // camera's, its points on the line would be drawn off it, and its triangles across the shadow
    vec4 heldOne = held(centre, one, eye);
    vec4 heldTwo = held(centre, two, eye);
    vec3 through = normalize(bent ? holeAt : centre);
    vec3 along = normalize(unshrunk(through, heldOne, heldTwo));
    vec3 beside = unshrunk(centre - through * dot(centre, through), heldOne, heldTwo);
    beside -= along * dot(beside, along);
    float off = length(beside);
    vec3 first = off > 0.0001 * ball ? beside / off : normalize(cross(along, abs(along.x) < 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
    vec3 aside = cross(along, first);
    bool pierced = off < ball;
    off = min(off, ball);
    int row = int(u_bodyLattice_along) + 1;
    float turn = 6.2831853 * float(gl_VertexID / row) / u_bodyLattice_around;
    float part = float(gl_VertexID % row) / u_bodyLattice_along;
    // The way this half plane leaves the line, evenly round the ball's own middle
    vec2 rim = vec2(off + ball * cos(turn), ball * sin(turn));
    rim = length(rim) > 0.00001 * ball ? normalize(rim) : vec2(0.0, 1.0);
    // The circle the half plane cuts the ball in, and the arc of it on its side of the line
    float middleOut = off * rim.x;
    float circle = sqrt(max(ball * ball - off * off + middleOut * middleOut, 0.0));
    float reach = circle > 0.0 ? acos(clamp(-middleOut / circle, -1.0, 1.0)) : 0.0;
    float angle = mix(-reach, reach, part);
    // A point on the line itself stands a hair to its half plane's side, which says where on the ring it lies. With no
    // ring all of them stand on the line: a hair apart they left a hole in the middle of the face
    float hair = bent ? 0.15 * abs(centre.z) / eye.z : 0.0;
    float out1 = middleOut + circle * cos(angle);
    if (pierced) out1 = part > 0.0 && part < 1.0 ? max(out1, hair) : hair;
    bool level = u_bodyBentRoom_flat > 0.5;
    if (level) out1 = mix(pierced ? hair : middleOut - circle, middleOut + circle, part);
    out1 = max(out1, 0.0);
    vec3 offset = first * (rim.x * out1 - off) + aside * (rim.y * out1) + along * (level ? 0.0 : circle * sin(angle));
    vec3 place = centre + shrunk(offset, heldOne, heldTwo);

    vec2 at = eye.xy + eye.z * place.xy / place.z;
    vec3 straight = -place / max(length(place), 0.000001) * (place.z < 0.0 ? -1.0 : 1.0);
    way = straight;
    vec2 seen = at;
    if (bent) {
      vec2 moved = imageShift(at, place.z, hole, eye, spin, other, seed, true, stretch, way);
      // Both holes carry each image: its own one's rays first, and beside that hole the other's see it where they show it
      vec4 far = ofMain ? two : one;
      if (!other) {
        if (far.z > 0.0) {
          vec3 past;
          float bare;
          float none = 0.0;
          vec2 own = moved * ownSpace(fromHole(at, place.z, hole, eye).xyz, hole, far, eye);
          moved += imageShift(at + own, imageAway(at, own, place.z, hole, eye), far, eye, ofMain ? vec2(u_bodyShape_secondSpins, u_bodyShape_secondTurn) : vec2(u_bodyShape_mainSpins, u_bodyShape_mainTurn),
            false, none, false, bare, past);
        }
        moved *= image;
        way = normalize(mix(straight, way, image));
      }
      seen += moved;
      vec2 map;
      if (other && far.z > 0.0) seen += besideMoved(seen, far, eye, ofMain ? u_bodyMainBent : u_bodySecondBent, ofMain ? u_bodyBentRoom_main : u_bodyBentRoom_second, map);
      // The two images meet on the ring: each reaches a hair past it
      if (pierced && out1 <= hair) {
        vec2 from = seen - hole.xy;
        seen += normalize(from) * (other ? 0.35 : -0.35);
      }
    }
    vec3 leaves = way;
    if (bent && imageKerr.w > 0.0) leaves = kerrLeaving(at, place.z, seen, hole, eye, imageKerr, way);
    v_local = offset / radius;
    v_way = way;
    v_seen = vec2(u_bodyMotion_shift + u_bodyObserver_doppler * (motionShift(u_bodyMotion_own, leaves) + framed(u_bodyObserver_turn, leaves)), shown);
    v_main = vec4(seen - one.xy, shadowToward(seen - one.xy, one.z, vec2(u_bodyShape_mainSpins, u_bodyShape_mainTurn)), one.z > 0.0 ? place.z - one.w : -1.0);
    v_second = vec4(seen - two.xy, shadowToward(seen - two.xy, two.z, vec2(u_bodyShape_secondSpins, u_bodyShape_secondTurn)), two.z > 0.0 ? place.z - two.w : -1.0);
    float order = other ? roundOrder(place - holeAt, holeAt) : rayOrder(place.z, u_bodyLens_near);
    gl_Position = vec4(seen / u_resolution * 2.0 - 1.0, order, 1.0);
  }
`

export const SYSTEM_SKY_GLSL = `  // The light a star's disc of the angular radius of the sine "sine" lays on a ground whose zenith stands from its
  // middle at the angle of the cosine "cosine", 1 for the whole star overhead: the integral of cos over the part of the
  // disc above the horizon, over pi sine^2
  float starOver (float cosine, float sine) {
    if (cosine >= sine) return cosine;
    if (cosine <= -sine) return 0.0;
    if (sine < 0.05) {
      // A small one is flat, and a card's arc tangent too coarse for the whole sum
      float high = cosine / sine;
      float wide = sqrt(1.0 - high * high);
      return sine * 0.31830989 * (high * (acos(-high) + high * wide) + 0.66666667 * wide * wide * wide);
    }
    float across = sqrt(max(1.0 - cosine * cosine, 0.000001));
    float x = sqrt(max(1.0 / (sine * sine) - 1.0, 0.0));
    float y = clamp(-x * cosine / across, -1.0, 1.0);
    float root = sqrt(max(1.0 - y * y, 0.0));
    float area = (cosine * acos(y) - x * across * root) * sine * sine + atan(across * root, x);
    return max(area / (3.14159265 * sine * sine), 0.0);
  }

  // The share of a disc of the radius "star" that another of the radius "other" covers, their middles "apart"
  float discsOver (float star, float other, float apart) {
    if (apart >= star + other) return 0.0;
    if (apart <= abs(star - other)) return other >= star ? 1.0 : (other * other) / (star * star);
    float a = acos(clamp((apart * apart + star * star - other * other) / (2.0 * apart * star), -1.0, 1.0));
    float b = acos(clamp((apart * apart + other * other - star * star) / (2.0 * apart * other), -1.0, 1.0));
    float kite = 0.5 * sqrt(max((star + other - apart) * (apart + star - other) * (apart + other - star) * (apart + star + other), 0.0));
    return clamp((star * star * a + other * other * b - kite) / (3.14159265 * star * star), 0.0, 1.0);
  }
`

const SYSTEM_FACE_GLSL = `  // How far round the ball from the middle of its seen face a ray left its ground, radians: one that left at the sine
  // "leaves" and the cosine "up" from the zenith and reached a far eye past the bend of the ball's own mass, "deep" its
  // Schwarzschild radius over the ball's. It is the ray's path over x = sqrt(1 - R / r), 2 leaves / sqrt(1 - deep) times the
  // integral of x / sqrt(up^2 + leaves^2 x^2 (2 - x^2 - w (1 - x^2)^2)), w = deep / (1 - deep): what gathers at the limb is
  // taken whole, and six points of Gauss give the rest, to 1e-5 of a radian from 2.2 of its Schwarzschild radii up and 5e-4 at
  // 1.6. Inside its photon sphere the face comes again and again toward its rim, where they follow it to 0.02 of a radian over
  // the inner 0.97 of it at 1.25
  float faceTurn (float leaves, float up, float deep) {
    const vec3 AT = vec3(0.0337652429, 0.1693953068, 0.3806904070);
    const vec3 WEIGHT = vec3(0.0856622462, 0.1803807865, 0.2339569673);
    float w = deep / (1.0 - deep);
    float up2 = up * up;
    float leaves2 = leaves * leaves;
    float limb = max(2.0 - w, 0.0) * leaves2;
    float sum = 1.0 / max(sqrt(up2 + limb) + up, 0.0001);
    for (int k = 0; k < 2; k++) {
      vec3 x = k == 0 ? AT : 1.0 - AT;
      vec3 xx = x * x;
      vec3 under = 1.0 - xx;
      vec3 whole = inversesqrt(max(up2 + leaves2 * xx * (2.0 - xx - w * under * under), vec3(0.000000001)));
      sum += dot(WEIGHT * x, whole - inversesqrt(max(up2 + limb * xx, vec3(0.000000001))));
    }
    return 2.0 * leaves * inversesqrt(1.0 - deep) * sum;
  }
`

/** What the fragment shader of a body's face begins with, whatever the face: what it is handed, and the light's laws */
export const BODY_FACE_GLSL = `#version 300 es
  precision highp float;
  precision highp int;
${declareRows(SYSTEM_BODY_ROWS)}
  in vec3 v_local;
  in vec3 v_way;
  in vec2 v_seen;
  in vec4 v_main;
  in vec4 v_second;
  layout(location = 0) out vec4 light;   // its light, below 0 for one that stands behind what is drawn at the centre, and the pixel's share it covers
  layout(location = 1) out vec4 parted;  // that share while it stands behind, and the share, for the beams of a neutron star

  const float LEAST = 0.75;   // the least a body is drawn wide, pixels of its radius
  const float MOST = 60000.0; // what a half float holds
  const float HOLDS = ${HOLDS};   // the share of a pixel from which it is the body's

${SHIFT_GLSL}${SYSTEM_FACE_GLSL}
  // The way light goes past who stands still as one who moves at v, a share of light's speed, sees it go (aberration)
  vec3 carriedWay (vec3 way, vec3 v) {
    float vv = min(dot(v, v), 0.98);
    if (vv <= 0.0) return way;
    float gamma = inversesqrt(1.0 - vv);
    return normalize(way / gamma - v + v * (gamma / (gamma + 1.0) * dot(way, v)));
  }

  // The share of a pixel a hole's shadow leaves of what stands behind the hole: from its middle, the shadow's radius
  // that way, how far behind
  float besideShadow (vec4 hole) {
    if (hole.w <= 0.0) return 1.0;
    return clamp(length(hole.xy) - hole.z + 0.5, 0.0, 1.0);
  }

  // How fast the body goes by who stands still beside it, a share of light's: one in a hole's stead is handed no speed,
  // since where it stood is known
  vec3 bodyGoes () {
    return u_bodyLattice_stead > 0.5 ? u_bodyMotion_own * inversesqrt(1.0 + dot(u_bodyMotion_own, u_bodyMotion_own)) : u_bodyGoes_speed;
  }
`

/**
 * main of every face, first: the way its light goes ("way"), how far off its middle the pixel's ray passes it, over its radius ("aside"),
 * how fast that changes across the picture ("most") and the light spread thin ("share"). `swell`: how many of its radii the
 * lattice's ball is, for a face with gas round it
 */
export const bodyAsideMain = (swell = '') => `    vec3 way = normalize(v_way);
    float toward = dot(v_local, way);
    // How far off the ball's middle this pixel's ray passes it, and how fast that changes across the picture
    vec3 aside = (v_local - way * toward)${swell && ` * ${swell}`};
    vec3 ex = dFdx(aside);
    vec3 ey = dFdy(aside);
    float xx = dot(ex, ex);
    float xy = dot(ex, ey);
    float yy = dot(ey, ey);
    float spread = sqrt(max(0.25 * (xx - yy) * (xx - yy) + xy * xy, 0.0));
    float most = 0.5 * (xx + yy) + spread;
    float least = max(0.5 * (xx + yy) - spread, 0.0);
    float share = v_seen.y;
    // Thinner than a pixel one way or both: drawn that wide, its light spread over it
    if (most * LEAST * LEAST > 1.0) {
      vec2 turn = abs(xy) > 0.0000001 * most ? normalize(vec2(xy, most - xx)) : (xx >= yy ? vec2(1.0, 0.0) : vec2(0.0, 1.0));
      vec3 thin = (ex * turn.x + ey * turn.y) * inversesqrt(most);
      float first = 1.0 / (LEAST * sqrt(most));
      float second = min(1.0 / (LEAST * sqrt(max(least, 0.0000001))), 1.0);
      float on = dot(aside, thin);
      aside = (aside - thin * on) * second + thin * (on * first);
      share *= first * second;
    }
`

/** main of every face, all of its pixels still drawn: "way", "aside" and "share" as above, how far from its middle ("rim") and the pixel's share it covers ("cover") */
export const BODY_RIM_MAIN = bodyAsideMain() + `    float rim = length(aside);
    float edge = length(vec2(dFdx(rim), dFdy(rim)));
    float cover = clamp((1.0 - rim) / max(edge, 0.000001) + 0.5, 0.0, 1.0);
    if (u_bodyEye_rayImage < 1.0) cover *= mix(besideShadow(v_main) * besideShadow(v_second), 1.0, u_bodyEye_rayImage);
`
/** and the pixels it is not in left out: what needs the card's differences between pixels (dFdx) goes before it */
export const BODY_CUT_MAIN = `    if (toward < 0.0 || cover <= 0.0) discard;
`
export const BODY_EDGE_MAIN = BODY_RIM_MAIN + BODY_CUT_MAIN

/**
 * Where a ray that passes a body by "aside", "rim" long, left its ground: "up" the cosine from the zenith there, the zenith "normal".
 * faceTurn is the whole turn out to a far eye: what the ray has still to turn past the camera, r_s / b (1 - cos) at first order in
 * the mass, cos of its lean there from the way out, is taken off. A body as light for its size as a star like the Sun turns it by less
 * than a twentieth of a pixel, 5e-5 of a radian, and its rays go straight
 */
const BODY_NORMAL_MAIN = `    float leaves = min(rim, 1.0) * u_bodyWell_reach;
    float up = sqrt(max(1.0 - leaves * leaves, 0.0));
    float turn = asin(leaves);
    if (u_bodyWell_deep > 0.00005) {
      float passes = leaves * inversesqrt(1.0 - u_bodyWell_deep);
      float leans = passes * u_bodyWell_surface / length(u_bodyAt_place);
      turn = faceTurn(leaves, up, u_bodyWell_deep) - u_bodyWell_deep * leans * leans / (max(passes, 0.000001) * (1.0 + sqrt(max(1.0 - leans * leans, 0.0))));
    }
    vec3 normal = aside * (sin(turn) / max(rim, 0.000001)) + way * cos(turn);
    // As it is turned in its own frame: the way its light leaves there is the one it goes past who moves with it
    vec3 own = carriedWay(way, bodyGoes());
    vec3 both = way + own;
    normal += own * (2.0 * dot(way, normal)) - both * (dot(both, normal) / (1.0 + dot(way, own)));
`

/** main of a face told place by place, after BODY_RIM_MAIN: that, and the place in the body's own directions ("at") */
export const BODY_PLACE_MAIN = BODY_NORMAL_MAIN + `    vec3 at = vec3(dot(normal, u_bodyTurn[0]), dot(normal, u_bodyTurn[1]), dot(normal, u_bodyTurn[2]));
`

/** main of every face, from the light "sent" there to the layer */
export const BODY_SENT_MAIN = `    sent = min(sent * u_bodyFace_light, vec3(MOST)) * share;
    // The edge of a face brighter than white: the composite's knee would show a pixel it half covers as white as one it
    // covers whole, a stair. It is lit so that the knee's picture of it, not its light, goes as the share it covers
    sent *= cover / (1.0 + dot(sent, LUMA) * (1.0 - cover));
    cover *= share;
    light = vec4(u_bodyLook_behind > 0.5 ? -(sent + 0.00001 * cover) : sent, cover);
    parted = vec4(u_bodyLook_behind > 0.5 ? cover : 0.0, cover, 0.0, cover);
    // A pixel under half covered stays open to what stands behind, and one over it does not: the strokes keep no share
    // (over another body the pixel is taken already, and one left out there would be a stair)
    gl_FragDepth = cover < HOLDS && u_bodyWell_over < 0.5 ? 1.0 : gl_FragCoord.z;
`

const BODY_PIXEL_GLSL = `
  // How wide a pixel is on the ground it shows, across the ray, in the body's radii, "swell" of which the lattice's ball is: it spans
  // "most" (squared) where it passes the middle, and as much less where it meets the ground as that is nearer the camera
  float bodyPixel (float most, float rim, float swell) {
    float away = length(u_bodyAt_place) * swell / u_bodyAt_radius;
    float off = min(rim * rim, 1.0);
    float near = max(sqrt(max(away * away - off, 0.0)) - sqrt(1.0 - off), 0.0) / away;
    return min(sqrt(most), 1.0 / LEAST) * near * u_bodyWell_reach * inversesqrt(1.0 - u_bodyWell_deep);
  }
`
/** For a face that asks for its ground at places of its own choosing, after bodyAsideMain: how much of it a pixel spans, and where a ray left it */
export const BODY_GROUND_GLSL = `${BODY_PIXEL_GLSL}
  // The zenith where a ray left the body's ground: "side" the way across the ray to where it passes the middle, "rim" how far off, over
  // the seen radius; "lift" the cosine from the zenith its light leaves at
  vec3 bodyGround (vec3 side, float rim, vec3 way, out float lift) {
    vec3 aside = side * rim;
${BODY_NORMAL_MAIN}    lift = up;
    return normal;
  }
`

/** What a world is lit by: the stars and the bodies before them as it sees them, and the share of a star no body covers */
export const WORLD_LIGHT_GLSL = `
  uniform vec4 u_bodyOthers[${SYSTEM_MOST}];    // the other bodies as a world sees them: the place from its middle, the radius
  uniform vec2 u_bodyShine[${SYSTEM_MOST}];     // what each star throws on it at a distance of 1, over a black body's light (0: no star), and the heat it is seen there at; the world's own place holds a sun of no list
  uniform int u_bodyCount;
  uniform int u_bodyShades;                     // a bit for each body that may stand before a star

${SYSTEM_SKY_GLSL}
  // The share of star j's disc no other body covers, seen from "ground" on the world: the star "away" off the way "to", "sine" its disc's
  float starOpen (int j, vec3 ground, vec3 to, float away, float sine) {
    float open = 1.0;
    for (int k = 0; k < u_bodyCount && open > 0.0; k++) {
      if (((u_bodyShades >> k) & 1) == 0 || k == j) continue;
      vec3 past = u_bodyOthers[k].xyz - ground;
      float near = length(past);
      if (near >= away) continue;
      float apart = 2.0 * asin(min(0.5 * length(past / near - to), 1.0));
      open *= 1.0 - discsOver(asin(sine), asin(min(u_bodyOthers[k].w / near, 1.0)), apart);
    }
    return open;
  }
`

/** Where the body's own three directions point: a plain face's second its axis, a planet's those of its map's world */
export const BODY_TURN_GLSL = `
  uniform vec3 u_bodyTurn[3];
`

export const systemBodyFragmentShaderSource = BODY_FACE_GLSL + BODY_PIXEL_GLSL + BODY_TURN_GLSL + WORLD_LIGHT_GLSL + `
  uniform vec4 u_bodySpots[${SYSTEM_SPOTS}];    // a star's spots: the way to each on the star, its radius

  // Three numbers from 0 to 1 for a cell of space, the same on every card (Jarzynski and Olano's pcg3d)
  vec3 cellOf (ivec3 cell) {
    uvec3 v = uvec3(cell + 65536) * 1664525u + 1013904223u;
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    v ^= v >> 16u;
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    return vec3(v >> 8u) / 16777215.0;
  }

  // Noise from 0 to 1 and its slopes: a cell's corners' numbers, smooth between them to the second order
  vec4 roughAt (vec3 p) {
    vec3 cell = floor(p);
    vec3 w = p - cell;
    vec3 u = w * w * w * (w * (w * 6.0 - 15.0) + 10.0);
    vec3 du = 30.0 * w * w * (w * (w - 2.0) + 1.0);
    ivec3 i = ivec3(cell);
    float a = cellOf(i).x;
    float b = cellOf(i + ivec3(1, 0, 0)).x;
    float c = cellOf(i + ivec3(0, 1, 0)).x;
    float d = cellOf(i + ivec3(1, 1, 0)).x;
    float e = cellOf(i + ivec3(0, 0, 1)).x;
    float f = cellOf(i + ivec3(1, 0, 1)).x;
    float g = cellOf(i + ivec3(0, 1, 1)).x;
    float h = cellOf(i + ivec3(1, 1, 1)).x;
    float k1 = b - a;
    float k2 = c - a;
    float k3 = e - a;
    float k4 = a - b - c + d;
    float k5 = a - c - e + g;
    float k6 = a - b - e + f;
    float k7 = b + c + e + h - a - d - f - g;
    return vec4(
      a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
      du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y));
  }

  // The noise summed over scales each half the last, those finer than the pixel ("pixel" of the body's radius) left out:
  // its mean stays a half
  vec4 roughOver (vec3 p, float pixel, int scales, float finer) {
    vec4 sum = vec4(0.5, 0.0, 0.0, 0.0);
    float size = 0.5;
    float scale = 1.0;
    for (int i = 0; i < scales; i++) {
      float kept = 1.0 - smoothstep(0.25, 0.7, scale * pixel);
      if (kept <= 0.0) break;
      vec4 rough = roughAt(p * scale + float(i) * vec3(17.3, 5.1, 9.7));
      sum += kept * size * vec4(rough.x - 0.5, rough.yzw * scale);
      size *= finer;
      scale *= 2.03;
    }
    return sum;
  }

  // Where a place stands in a field of cells, each all that is nearest one of the points strewn one to a cube of space:
  // how far it is inside the lane beside it, 0 on the lane, and a number of the cell's own, 0 to 1
  vec2 cellAt (vec3 p) {
    vec3 cube = floor(p);
    vec3 w = p - cube;
    float near = 9.0;
    float next = 9.0;
    float own = 0.5;
    for (int k = 0; k < 27; k++) {
      ivec3 beside = ivec3(k % 3, (k / 3) % 3, k / 9) - 1;
      vec3 draw = cellOf(ivec3(cube) + beside);
      vec3 to = vec3(beside) + 0.1 + 0.8 * draw - w;
      float far = dot(to, to);
      next = min(next, max(far, near));
      own = far < near ? draw.x : own;
      near = min(near, far);
    }
    return vec2(sqrt(next) - sqrt(near), own);
  }

  // The heat of a star's face at "at" on it, a share of its own, by its convection's grain and its spots; "up" the cosine
  // of its lean from the eye
  float grainOf (vec3 at, float up, float pixel) {
    // A spot is the dark middle of a field that stops the gas, and round it the half dark skirt of its threads
    float spots = 1.0;
    float still = 0.0;
    for (int k = 0; k < ${SYSTEM_SPOTS}; k++) {
      vec4 spot = u_bodySpots[k];
      vec3 aside = at - spot.xyz;
      float from = length(aside) / spot.w;
      if (from > 1.3) continue;
      float soft = pixel / spot.w;
      vec3 seed = spot.xyz * 57.0;
      float ragged = from + 0.3 * (roughOver(at * (2.2 / spot.w) + seed, 2.2 * soft, 3, 0.6).x - 0.5);
      float threads = (1.0 - smoothstep(0.02, 0.06, soft)) * (roughAt(aside * (17.0 / (max(from, 0.1) * spot.w)) + seed + 1.5 * from).x - 0.5);
      float skirt = 1.0 - smoothstep(0.86 - soft, 1.02 + soft, ragged - 0.12 * threads);
      float dark = 1.0 - smoothstep(0.4 - soft, 0.56 + soft, ragged - 0.12 * threads);
      spots *= (1.0 - (0.08 - 0.09 * threads * (1.0 - dark)) * skirt) * (1.0 - 0.26 * dark);
      still = max(still, skirt);
    }
    // Cells of rising gas, each of a heat of its own, parted by lanes where it sinks cooler. The light of such a face
    // scatters by some 3 % at 3700 K and 20 % at 6900 K (Beeck and others 2013), so as the cube of its heat, and the
    // heat behind it as the fourth power; toward the limb the lanes hide behind the cells. A cell is a 700th of the
    // Sun's radius, which no picture of a whole star shows: these are as fine as the picture holds, four pixels, and
    // never finer than nature's. One fineness gives way to the next, twice as fine, as the star comes nearer
    float deep = pow(u_bodyGround_heat * ${(1 / STAR_WHITE).toExponential(6)}, 4.0) * (1.0 - still) * smoothstep(0.0, 0.5, up);
    float grain = 0.0;
    if (deep > 0.0) {
      float level = log2(clamp(0.26 / pixel, 4.0, 700.0));
      float finer = smoothstep(0.3, 0.7, fract(level));
      for (int k = 0; k < 2; k++) {
        float share = k == 0 ? 1.0 - finer : finer;
        if (share <= 0.0) continue;
        float many = exp2(floor(level) + float(k));
        vec3 p = at * many + u_bodyFace_seed * 91.0;
        vec2 cell = cellAt(p + 0.14 * roughAt(p * 1.4).yzw);
        grain += share * (0.05 * (smoothstep(0.0, 0.6, cell.x) - 0.45) + 0.04 * (cell.y - 0.5));
      }
      // and wide patches a little brighter and darker, some cells each
      grain += 0.05 * (roughOver(at * 4.5 + u_bodyFace_seed * 61.0, 4.5 * pixel, 3, 0.6).x - 0.5);
    }
    return spots * (1.0 + deep * grain);
  }

  // A star's light toward the eye at a point whose zenith leans from it by the cosine "up"
  vec3 starFace (vec3 at, float up, float pixel, float doublings) {
    float kelvin = u_bodyGround_heat;
    float heat = pow(0.5 + 0.75 * up, 0.25);
    float rough = u_bodyLook_detail * (1.0 - smoothstep(6200.0, 8200.0, kelvin));
    if (rough > 0.0) heat *= mix(1.0, grainOf(at, up, pixel), rough);
    return shiftedHeat(kelvin * heat, doublings, u_bodyLook_beam) * ${PER_WHITE};
  }

  // A world's ground at "at" on it, its own light's share given back, and how its slope leans ("lean", in its own
  // directions): dry land with its plains and heights, or, the bluer its colour, seas, land and clouds
  vec3 groundOf (vec3 at, float up, float pixel, out vec3 lean) {
    vec3 ground = u_bodyGround_colour;
    float detail = u_bodyLook_detail;
    lean = vec3(0.0);
    if (detail <= 0.0) return ground;
    float wet = u_bodyFace_wet;
    vec3 p = at * (u_bodyFace_moon > 0.5 ? 2.6 : 1.7) + u_bodyFace_seed * 83.0;
    vec4 height = roughOver(p, 1.7 * pixel, 7, 0.55);
    float luma = dot(ground, LUMA);
    // Dry: dark plains and bright heights, the plains a little redder
    float high = smoothstep(0.36, 0.64, height.x);
    vec3 dry = mix(ground * vec3(0.52, 0.47, 0.42), ground * 1.22, high);
    // Wet: the colour is the sea's
    float land = smoothstep(0.515 - 2.0 * pixel, 0.535 + 2.0 * pixel, height.x);
    vec3 soil = luma * mix(vec3(1.05, 1.25, 0.55), vec3(2.0, 1.55, 0.95), smoothstep(0.54, 0.68, height.x));
    float cold = smoothstep(0.80, 0.90, abs(at.y) + 0.25 * (height.x - 0.5));
    vec3 damp = mix(mix(ground * 0.72, soil, land), vec3(0.75, 0.8, 0.85), cold);
    vec3 face = mix(dry, damp, wet);
    lean = height.yzw * mix(0.055, 0.02 * land, wet);
    if (wet > 0.0) {
      // Its clouds, drawn out along the parallels its turn stretches them on
      vec3 c = vec3(at.x, 1.9 * at.y, at.z) * 2.3 + u_bodyFace_seed * 29.0;
      vec4 swirl = roughOver(c, 2.3 * pixel, 3, 0.5);
      float cloud = smoothstep(0.50, 0.72, roughOver(c + 1.6 * (swirl.yzw * 0.18 + swirl.x - 0.5), 2.3 * pixel, 7, 0.58).x);
      face = mix(face, vec3(0.82), 0.92 * cloud * wet);
      lean *= 1.0 - cloud * wet;
      // and its air, blue and thickest over its limb
      face = mix(face, vec3(0.32, 0.48, 0.80), 0.55 * wet * pow(1.0 - up, 3.0));
    }
    return mix(ground, face, detail);
  }

  // The light every star of the system lays on a point of a world whose zenith is "normal", leaning as "slope" does, as
  // the camera sees it given back "doublings" bluer: a star's stays a black body's at the heat it is then seen at
  vec3 litBy (vec3 normal, vec3 slope, float doublings) {
    vec3 sum = vec3(u_bodyLook_fill * shiftLight(doublings, u_bodyLook_beam));
    vec3 ground = normal * u_bodyWell_surface;
    for (int j = 0; j < u_bodyCount; j++) {
      if (u_bodyShine[j].x <= 0.0) continue;
      vec3 to = u_bodyOthers[j].xyz - ground;
      float away = length(to);
      to /= away;
      float sine = min(u_bodyOthers[j].w / away, 0.999);
      float over = starOver(mix(dot(slope, to), 1.0, u_bodyWell_deep), sine);
      if (over <= 0.0) continue;
      over *= starOpen(j, ground, to, away, sine);
      if (over > 0.0) sum += shiftedHeat(u_bodyShine[j].y, doublings, u_bodyLook_beam) * (u_bodyShine[j].x * over / (away * away) * ${PER_WHITE});
    }
    return sum;
  }

  void main () {
${BODY_EDGE_MAIN}${BODY_PLACE_MAIN}
    float pixel = bodyPixel(most, rim, 1.0);
    vec3 sent;
    if (u_bodyGround_heat > 0.0) {
      sent = starFace(at, up, pixel, v_seen.x);
    } else {
      vec3 lean;
      vec3 ground = groundOf(at, up, pixel, lean);
      vec3 slope = u_bodyTurn[0] * lean.x + u_bodyTurn[1] * lean.y + u_bodyTurn[2] * lean.z;
      slope = normalize(normal - (slope - normal * dot(slope, normal)));
      sent = ground * litBy(normal, slope, v_seen.x);
    }
${BODY_SENT_MAIN}  }
`

/** Draws the pixels that are a body's: to mark them by the stencil, or to take what the trails hold there (system_pass.ts) */
export const systemWipeFragmentShaderSource = `#version 300 es
  precision highp float;
  uniform sampler2D u_systemLayer;
  layout(location = 0) out vec4 behind;
  layout(location = 1) out vec4 before;

  void main () {
    if (texelFetch(u_systemLayer, ivec2(gl_FragCoord.xy), 0).a < ${HOLDS}) discard;
    behind = vec4(0.0);
    before = vec4(0.0);
  }
`

// The composite's part (composite_shader.ts): the bodies' layer read where the pixel is, as the light in front of the
// holes is, and laid over the frame, one behind what stands at the centre before it, any other after it
export const SYSTEM_UNIFORMS = `  uniform float u_system;           // 1 while a star system's bodies are drawn
  uniform sampler2D u_systemLayer;  // their light, below 0 for one that stands behind what is drawn at the centre, and the share of a pixel they cover`

export const SYSTEM_GLSL = `  // The bodies of a star system at a point of the layers, through the camera's lens as what stands in front of the holes is
  vec4 systemAt (vec2 layerPx, vec2 screen) {
    vec4 bodies = texture2D(u_systemLayer, layerPx / u_resolution);
    if (u_lensFringe > 0.0) {
      vec2 split = fringeSplit(screen);
      bodies.r = texture2D(u_systemLayer, (layerPx - split) / u_resolution).r;
      bodies.b = texture2D(u_systemLayer, (layerPx + split) / u_resolution).b;
    }
    return bodies;
  }`

export const SYSTEM_FAR_MAIN = `    vec4 systemBodies = vec4(0.0);
    if (u_system > 0.0) {
      systemBodies = systemAt(layerPoint(frag), screen);
      if (systemBodies.r + systemBodies.g + systemBodies.b < 0.0) {
        color = color * (1.0 - systemBodies.a) - systemBodies.rgb * u_exposure;
        systemBodies = vec4(0.0);
      }
    }`

export const SYSTEM_NEAR_MAIN = '    if (u_system > 0.0) color = color * (1.0 - systemBodies.a) + systemBodies.rgb * u_exposure;'
