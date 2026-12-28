// The light the stars of the list lay on a place of a world (docs/scene/system_light.md, "A world shows the light of the system's stars
// alone"): how much of a star's disc stands over the ground, and how much of it no other body covers. Every world's face takes it
// (system_shaders.ts, planet_shaders.ts), and the real Earth's print (earth_light.ts).
import { SYSTEM_MOST } from './star_system'

const SYSTEM_SKY_GLSL = `  // The light a star's disc of the angular radius of the sine "sine" lays on a ground whose zenith stands from its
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

/** What a world is lit by: the stars and the bodies before them as it sees them, and the share of a star no body covers */
export const WORLD_LIGHT_GLSL = `
  uniform vec4 u_bodyOthers[${SYSTEM_MOST}];    // the other bodies as a world sees them: the place from its middle, the radius
  uniform vec2 u_bodyShine[${SYSTEM_MOST}];     // what each star throws on it at a distance of 1, over a black body's light (0: no star), and the heat it is seen there at; the world's own place holds a sun of no list
  uniform int u_bodyCount;
  uniform int u_bodyShades;                     // a bit for each body that may stand before a star

${SYSTEM_SKY_GLSL}
  // The angle of a sine: a card's own is up to 7e-5 of a radian off (Direct3D's polynomial), a seventieth of the Sun's half width as the
  // Earth sees it, and of a disc as small the series is right to 1e-7
  float arcOf (float sine) {
    return sine < 0.1 ? sine * (1.0 + sine * sine * (0.16666667 + 0.075 * sine * sine)) : asin(min(sine, 1.0));
  }

  // The share of star j's disc no other body covers, seen from "ground" on the world: the star "away" off the way "to", "sine" its disc's
  float starOpen (int j, vec3 ground, vec3 to, float away, float sine) {
    float open = 1.0;
    for (int k = 0; k < u_bodyCount && open > 0.0; k++) {
      if (((u_bodyShades >> k) & 1) == 0 || k == j) continue;
      vec3 past = u_bodyOthers[k].xyz - ground;
      float near = length(past);
      if (near >= away) continue;
      float apart = 2.0 * arcOf(0.5 * length(past / near - to));
      open *= 1.0 - discsOver(arcOf(sine), arcOf(u_bodyOthers[k].w / near), apart);
    }
    return open;
  }
`
