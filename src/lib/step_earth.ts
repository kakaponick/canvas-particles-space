// The Earth in the field's step (earth.ts lays its numbers, field_step.ts joins this text before step_seen.ts's): what of matter it
// hides from the camera, and what its shadow darkens. Its pull and what it takes are the main body's own laws. Every line of it
// stands behind the gate STEP_EARTH: a scene without the Earth has none of it in its text.
import { packed } from './step_numbers'

// From the camera, across, down and ahead, in units of the scene: the Earth's middle and radius, and the way to the sun with the
// share of its light left in the Earth's shadow (Earth Night Light)
const EARTH = packed('u_earth', 'earth', ['x', 'y', 'z', 'radius', 'sunX', 'sunY', 'sunZ', 'night'])
export const EARTH_FLOATS = EARTH.floats

// The sun's radius over its distance (IAU 2015's 695 700 km, 149 597 871 km)
const SUN_HALF = 695700 / 149597870.7

export const EARTH_GLSL = `#if STEP_EARTH
  // ---- The Earth (step_earth.ts) ----
${EARTH.glsl}  const float SUN_HALF = ${SUN_HALF.toFixed(9)};

  // How far under the Earth's edge the camera sees "at", by the squares of the distances from its middle: above 0 it is hidden
  float earthOver (vec3 at) {
    vec3 middle = vec3(earth_x, earth_y, earth_z);
    float far = max(length(at), 0.000001);
    vec3 way = at / far;
    float along = dot(middle, way);
    vec3 miss = cross(middle, way);
    float under = earth_radius * earth_radius - dot(miss, miss);
    return along > 0.0 && far > along - sqrt(max(under, 0.0)) ? under : -abs(under);
  }

  // The share of the sun's light at "at": of its disc the Earth's edge covers what lies past a straight line
  float earthLit (vec3 at) {
    vec3 sun = vec3(earth_sunX, earth_sunY, earth_sunZ);
    vec3 off = at - vec3(earth_x, earth_y, earth_z);
    float behind = -dot(off, sun);
    if (behind <= 0.0) return 1.0;
    float over = clamp((earth_radius - length(cross(off, sun))) / (behind * SUN_HALF), -1.0, 1.0);
    float open = (acos(over) - over * sqrt(1.0 - over * over)) * 2.0 / TWO_PI;
    return mix(earth_night, 1.0, open);
  }
#endif
`

// In seenStroke, where a move is cut by the near plane: what passes behind the Earth ends at its edge, and what is in its shadow is
// dark. A shape and what lives on the sheet are laid over the picture and stand nowhere in space
export const SEEN_EARTH_GLSL = `#if STEP_EARTH
      if (earth_radius > 0.0 && !did.sheetLaid && !isClaimed(look)) {
        float overFrom = earthOver(seenFrom);
        float overTo = earthOver(seenTo);
        if (overFrom > 0.0 && overTo > 0.0) return false;
        if (overFrom > 0.0 || overTo > 0.0) {
          float edge = overFrom / (overFrom - overTo);
          vec3 rim = mix(seenFrom, seenTo, edge);
          if (overFrom > 0.0) seenFrom = rim;
          else seenTo = rim;
          kept *= overFrom > 0.0 ? 1.0 - edge : edge;
        }
        kept *= earthLit(seenTo);
        if (kept <= 0.0) return false;
      }
#endif
`
