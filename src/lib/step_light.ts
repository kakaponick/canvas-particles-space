// Light: what the step does to the light of a particle it draws (field_step.ts joins it; the loops call
// it). The Doppler shift of its own motion, the climb out of a hole's well, a disc's heat, and the
// stretch of growing space. Each gives the share of the light kept and adds the doublings of its frequency
// to the stroke's shift, or a disc's heat to its heat, which the loop hands them ("shifted", "heat": the
// shift and the heat of what its loop hands on, Stepped in step_record.ts). A shift lights it by one law,
// shiftLight of shift_light.ts, which the step joins as every program that draws shifted light does. A disc's
// heat is the traced disc's text (DISC_HEAT_GLSL of disc_glsl.ts)
import { DISC_HEAT_GLSL } from './disc_glsl'
import { SHIFT_GLSL } from './shift_light'

export const LIGHT_GLSL = `${SHIFT_GLSL}

  // The fastest a particle is taken to move for its light, as a share of the speed of light: past it the
  // Doppler factor has no end
  const float MOST_BETA = 0.98;

  // The doublings of its frequency the light of a particle moving at "velocity" is seen shifted by, toward
  // the eye along "toEye" (a unit direction), with the speed of light "light" in the same unit: the Doppler
  // factor g = sqrt(1 - beta^2) / (1 - beta . n), raised to Doppler. The speed a particle keeps is the one
  // its own clock counts, u, which has no limit; seen, it is beta = u / sqrt(1 + u^2). Light that comes in
  // g times bluer comes in g^Beaming times brighter (shiftLight), which the caller lights it by
  float dopplerShift (vec3 velocity, vec3 toEye, float light) {
    if (light <= 0.0) return 0.0;
    vec3 u = velocity / light;
    vec3 beta = u / sqrt(1.0 + dot(u, u));
    float betaSq = min(dot(beta, beta), MOST_BETA * MOST_BETA);
    float along = clamp(dot(beta, toEye), -MOST_BETA, MOST_BETA);
    return s_doppler * log2(sqrt(1.0 - betaSq) / (1.0 - along));
  }

  // What the climb out of a hole's well does to the light of a particle whose clock, if it did not turn
  // against space there, would run "climb" times as fast as a far camera's, squared: 1 - r_s / r round a hole
  // that does not spin (climbed), Sigma Delta / A round one that does (kerrLapse). Its light arrives the root
  // of it times redder, to the power of Redshift: those doublings of its frequency, held at four, are added to
  // the stroke's shift, "shifted", and it keeps shiftLight of them, the climb squared at Redshift 1 and
  // Beaming 4, so what nears a horizon reddens as it fades. Its light is the climb to the power Redshift
  // times Beaming over 2, taken whole where that is 2, with no power taken
  float climbedBy (float climb, inout float shifted) {
    shifted += s_redshift * 0.5 * log2(max(climb, 0.004));
    float power = 0.5 * s_redshift * s_beam;
    if (power == 2.0) return climb * climb;
    return climb > 0.0 ? shiftLight(s_redshift * 0.5 * log2(climb), s_beam) : 0.0;
  }

  // The climb out of the well of a hole that does not spin, for a particle at "dist" from a hole whose shadow
  // is "shadow" across (the same unit), its well's "lift": the well a body at rest there climbs out of (wellOf),
  // 1 - r_s / r at no growth, the shadow's radius being SHADOW_RADII Schwarzschild radii, nature's
  float climbed (float dist, float shadow, float lift, inout float shifted) {
    return climbedBy(wellOf(dist, shadow, lift), shifted);
  }

${DISC_HEAT_GLSL}

  // What Disc Heat does to the light of matter in orbit whose heat is "doublings" of the disc's hottest: the
  // gas is a black body, its heat that many doublings of Disc Temperature to the power of Orbit Heat. Its
  // whole light goes as the fourth power of its heat, which this gives; its colour is the black body's at the
  // heat seen, the heat it keeps in "heat" times the stroke's shift, which the stroke reads (heatColor)
  float heated (float doublings, inout float heat) {
    heat = s_heat * doublings;
    return exp2(4.0 * heat);
  }

  // The doublings of its frequency the light of the flight's matter "away" from the camera is stretched
  // by on its way through growing space: 1 + z = 1 + Far Redshift times its share of Field Depth, Hubble's
  // law for light (z = H d / c), bluer by as much while space shrinks. Its light goes as shiftLight, as any
  // shift's does. Gives the share of the light kept and adds the doublings to the stroke's shift, "shifted"
  float stretched (float away, inout float shifted) {
    float shift = (s_expansion > 0.0 ? -1.0 : 1.0) * log2(1.0 + s_farRedshift * clamp(away / s_farZ, 0.0, 1.0));
    shifted += shift;
    return shiftLight(shift, s_beam);
  }
`
