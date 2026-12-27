// The opaque ball at the centre in the field's step (centre.ts and earth.ts lay its numbers, field_step.ts joins this text before
// step_seen.ts's): what of matter it hides from the camera, behind the gate STEP_BALL, and, of the Earth alone, what its shadow
// darkens, behind STEP_EARTH. Its pull and what it takes are the main body's own laws. A scene with no such ball has none of it in
// its text.
import { packed } from './step_numbers'

// From the camera, across, down and ahead, in units of the scene: the ball's middle and radius, 0 for none, and the way to the
// Earth's sun with the share of its light left in the Earth's shadow (Earth Night Light)
const BALL = packed('u_ball', 'ball', ['x', 'y', 'z', 'radius', 'sunX', 'sunY', 'sunZ', 'night'])
export const BALL_FLOATS = BALL.floats

// The sun's radius over its distance (IAU 2015's 695 700 km, 149 597 871 km)
const SUN_HALF = 695700 / 149597870.7

export const BALL_GLSL = `#if STEP_BALL
  // ---- The ball at the centre (step_ball.ts) ----
${BALL.glsl}
  // How far under the ball's edge the camera sees "at", by the squares of the distances from its middle: above 0 it is hidden
  float ballOver (vec3 at) {
    vec3 middle = vec3(ball_x, ball_y, ball_z);
    float far = max(length(at), 0.000001);
    vec3 way = at / far;
    float along = dot(middle, way);
    vec3 miss = cross(middle, way);
    float under = ball_radius * ball_radius - dot(miss, miss);
    return along > 0.0 && far > along - sqrt(max(under, 0.0)) ? under : -abs(under);
  }

#if STEP_EARTH
  const float SUN_HALF = ${SUN_HALF.toFixed(9)};

  // The share of the sun's light at "at": of its disc the Earth's edge covers what lies past a straight line
  float earthLit (vec3 at) {
    vec3 sun = vec3(ball_sunX, ball_sunY, ball_sunZ);
    vec3 off = at - vec3(ball_x, ball_y, ball_z);
    float behind = -dot(off, sun);
    if (behind <= 0.0) return 1.0;
    float over = clamp((ball_radius - length(cross(off, sun))) / (behind * SUN_HALF), -1.0, 1.0);
    float open = (acos(over) - over * sqrt(1.0 - over * over)) * 2.0 / TWO_PI;
    return mix(ball_night, 1.0, open);
  }
#endif
#endif
`

// In seenStroke, where a move is cut by the near plane: what passes behind the ball ends at its edge, and what is in the Earth's
// shadow is dark. A shape and what lives on the sheet are laid over the picture and stand nowhere in space
export const SEEN_BALL_GLSL = `#if STEP_BALL
      if (ball_radius > 0.0 && !did.sheetLaid && !isClaimed(look)) {
        float overFrom = ballOver(seenFrom);
        float overTo = ballOver(seenTo);
        if (overFrom > 0.0 && overTo > 0.0) return false;
        if (overFrom > 0.0 || overTo > 0.0) {
          float edge = overFrom / (overFrom - overTo);
          vec3 rim = mix(seenFrom, seenTo, edge);
          if (overFrom > 0.0) seenFrom = rim;
          else seenTo = rim;
          kept *= overFrom > 0.0 ? 1.0 - edge : edge;
        }
#if STEP_EARTH
        kept *= earthLit(seenTo);
#endif
        if (kept <= 0.0) return false;
      }
#endif
`
