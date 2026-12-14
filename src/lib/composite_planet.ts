// The composite pass's planet drawn in the main hole's stead (Planet above 0): a show, which reads the laws'
// numbers (the camera's climb, growing space's stretch at the holes, u_holeStretch of composite_bodies.ts) and
// declares its own. How the camera sees the ball each frame is planet_turn.ts's, its map planet_map.ts's;
// composite_shader.ts joins this into the pass's fragment shader

import { declareRows, declareSent, type UniformRows } from './uniform_rows'

// The planet's packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const PLANET_ROWS = {
  // A planet in the hole's stead: its light (0 = none), its radius, the light its night keeps, its air at the
  // rim
  planet: ['light', 'radius', 'night', 'air'],
  // The planet's sun seen from the camera; the map's u at the place of it facing the camera
  planetSun: ['sun.x', 'sun.y', 'sun.z', 'facing']
} as const satisfies UniformRows

// The planet's settings the pass reads as they are (COMPOSITE_SENT of composite_shader.ts gathers them)
export const PLANET_SENT = ['planetTwilightFrom', 'planetTwilightFull'] as const

export const PLANET_UNIFORMS = `${declareRows(PLANET_ROWS)}
${declareSent(PLANET_SENT)}
  uniform vec3 u_planetX;        // the turn from a direction seen from the camera (right, up, toward it) to one on its map's world, row by row
  uniform vec3 u_planetY;
  uniform vec3 u_planetZ;
  uniform vec3 u_planetHazeColor; // the colour of its air
  uniform sampler2D u_planetMap; // its map: longitude -180..180 from left to right, latitude 90..-90 from top to bottom`

export const PLANET_GLSL = `  // A planet drawn in the hole's stead (Planet above 0), "fromHole" from its middle: a ball of the radius of
  // its surface wrapped in its map, seen from far enough that its face is a disc, lit by its sun as a matte
  // surface is, its night keeping a share of the light and its air tinting the rim where the light crosses
  // most of it. The light is worked out on the map's colours made light, as the eye adds light. The map is read in uniform control flow, every pixel alike, at the place of the ball nearest the
  // pixel (its rim for a pixel beyond it), so the GPU's level of detail holds along the limb (GLSL ES 1.00
  // under WebGL2 has no textureGrad nor derivatives to give it otherwise). It covers whatever is behind it, never lets it through: its light only dims it
  vec3 planetBody (vec3 color, vec2 fromHole, float px) {
    vec2 p = fromHole / u_planet_radius;
    float d = length(p);
    vec2 q = p / max(d, 1.0);
    vec3 n = vec3(q.x, -q.y, sqrt(max(1.0 - dot(q, q), 0.0)));
    vec3 w = vec3(dot(u_planetX, n), dot(u_planetY, n), dot(u_planetZ, n));
    // A hair off the pole's own point, where atan has no answer
    float u = atan(w.y, w.x + 1e-7) / (2.0 * PI) + 0.5;
    float v = 0.5 - asin(clamp(w.z, -1.0, 1.0)) / PI;
    // Two readings of the longitude, one cut on the far meridian and one on the near, each blended out where
    // its cut is: the GPU picks a read's level of detail from its neighbours' places, and across a cut, where
    // the place jumps a whole turn, it reads the smallest level, a dark line from a pole to the rim
    float off = fract(u - u_planetSun_facing + 0.5) - 0.5;
    float nearCut = smoothstep(0.3, 0.42, abs(off));
    vec3 farRead = texture2D(u_planetMap, vec2(u_planetSun_facing + off, v)).rgb;
    vec3 nearRead = texture2D(u_planetMap, vec2(u_planetSun_facing + fract(u - u_planetSun_facing), v)).rgb;
    vec3 ground = screenLight(mix(farRead, nearRead, nearCut));
    float sun = dot(n, u_planetSun_sun);
    vec3 light = ground * (u_planet_night + (1.0 - u_planet_night) * max(sun, 0.0));
    if (u_planet_air > 0.0) {
      // The power is a constant for the frame's time: as a uniform it cost the composite pass of a scene with
      // no planet (docs/composite_cost.md, "Constants that stay constants")
      float slant = pow(1.0 - n.z, 2.5);
      // The air glows over the band of the sun's height Twilight From to Twilight Full, the second held a hair
      // above the first where both stand at the horizon, as smoothstep needs
      float twilight = smoothstep(u_planetTwilightFrom, max(u_planetTwilightFull, u_planetTwilightFrom + 0.01), sun);
      light = mix(light, screenLight(u_planetHazeColor) * twilight, clamp(u_planet_air * slant, 0.0, 1.0));
    }
    float edge = px / u_planet_radius;
    // Planet's brightness is a share of the screen's numbers, its light that share to the gamma, and g^Beaming
    // brighter by the camera's own climb out of the holes' wells, as all light it sees, and dimmer by growing
    // space's stretch over the straight line from the place to the camera (E9, as neutronLight's: n.z its way
    // toward the camera, the stars' simplification over starLight in line_shaders.ts; nothing with no growth); its
    // colours, a map's, have no rate a doubling and stay
    float shift = u_cameraClimb;
    if (u_holeStretch_main != 0.0) {
      float k = u_holeStretch_planet;
      shift += u_holeStretch_main * sqrt(max(1.0 - 2.0 * k * n.z + k * k, 0.0));
    }
    return mix(color, light * (pow(u_planet_light, SCREEN_GAMMA) * shiftLight(shift, u_particleBeam)), 1.0 - smoothstep(1.0 - edge, 1.0 + edge, d));
  }`
