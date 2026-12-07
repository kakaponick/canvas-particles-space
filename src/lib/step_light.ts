// Light: what the step does to the light of a particle that moved (field_step.ts joins it; the loops call
// it). The Doppler shift of its own motion, the climb out of a hole's well, a disc's heat, and the
// stretch of growing space. Each gives the share of the light kept or the doublings of its frequency, and
// those that shift it add the doublings to the stroke's shift, which the loop hands them ("shifted", the
// shift of what its loop hands on, Stepped in step_record.ts)

export const LIGHT_GLSL = `  // The fastest a particle is taken to move for its light, as a share of the speed of light: past it the
  // Doppler factor has no end
  const float MOST_BETA = 0.98;

  // The doublings of its frequency the light of a particle moving at "velocity" is seen shifted by, toward
  // the eye along "toEye" (a unit direction), with the speed of light "light" in the same unit: the Doppler
  // factor g = sqrt(1 - beta^2) / (1 - beta . n), raised to Doppler. The speed a particle keeps is the one
  // its own clock counts, u, which has no limit; seen, it is beta = u / sqrt(1 + u^2). Light that comes in
  // g times bluer comes in g^Beaming times brighter, which the caller lights it by
  float dopplerShift (vec3 velocity, vec3 toEye, float light) {
    if (light <= 0.0) return 0.0;
    vec3 u = velocity / light;
    vec3 beta = u / sqrt(1.0 + dot(u, u));
    float betaSq = min(dot(beta, beta), MOST_BETA * MOST_BETA);
    float along = clamp(dot(beta, toEye), -MOST_BETA, MOST_BETA);
    return s_doppler * log2(sqrt(1.0 - betaSq) / (1.0 - along));
  }

  // What the climb out of a hole's well does to the light of a particle at "dist" from a hole whose shadow
  // is "shadow" across (the same unit). It keeps (1 - r_s / r)^2 of its light, for a body at rest there, to
  // the power of Redshift, which this gives; and it arrives sqrt(1 - r_s / r) times redder, to the power of
  // Redshift, so what nears a horizon reddens as it fades: those doublings of its frequency, held at four,
  // are added to the stroke's shift, "shifted". The shadow's radius is SHADOW_RADII Schwarzschild radii,
  // nature's. Both come of one climb, and at Redshift 1 the light is its square, with no power taken
  float climbed (float dist, float shadow, inout float shifted) {
    float climb = max(1.0 - shadow / (SHADOW_RADII * max(dist, 0.000001)), 0.0);
    shifted += s_redshift * 0.5 * log2(max(climb, 0.004)) * s_shiftTint;
    float kept = climb * climb;
    if (s_redshift != 1.0) kept = pow(climb, 2.0 * s_redshift);
    return kept;
  }

  // Disc Heat: how hot the gas of a thin disc is at "dist" from a hole whose shadow is "shadow" across, in
  // doublings of the disc's hottest (0 there, below 0 everywhere else). Gas that spirals in turns the energy
  // of its fall into heat, and a disc whose inner edge, the last stable orbit r_in = 3 r_s, passes none of
  // it on stands at T ~ r^(-3/4) (1 - sqrt(r_in / r))^(1/4), hottest at 49/36 of r_in (0.48787 there).
  // Inside that ring the gas plunges faster than it cools and is taken to keep its heat. The law's powers
  // are sums of logarithms here, since what reads it wants the logarithm (heated)
  float discHeat (float dist, float shadow) {
    float x = max(dist * SHADOW_RADII / (LAST_ORBIT * shadow), 49.0 / 36.0);
    return -0.75 * log2(x) + 0.25 * log2(1.0 - inversesqrt(x)) - log2(0.48787);
  }

  // What Disc Heat does to the light of matter in orbit whose heat is "doublings" of the disc's hottest: a
  // glowing body's light goes as the fourth power of its heat and its colour's frequency as the heat
  // itself, both to the power of Disc Heat, so the hottest ring keeps its own colour and the gas farther
  // out is redder and dimmer. Gives the share of the light kept and adds the doublings to the stroke's
  // shift, "shifted"
  float heated (float doublings, inout float shifted) {
    shifted += s_heat * doublings * s_shiftTint;
    return exp2(4.0 * s_heat * doublings);
  }

  // The doublings of its frequency the light of the flight's matter "away" from the camera is stretched
  // by on its way through growing space: 1 + z = 1 + Far Redshift times its share of Field Depth, Hubble's
  // law for light (z = H d / c), bluer by as much while space shrinks. Its light dims by the Doppler's
  // Beaming, as any shift's does. Gives the share of the light kept and adds the doublings to the stroke's
  // shift, "shifted"
  float stretched (float away, inout float shifted) {
    float shift = (s_expansion > 0.0 ? -1.0 : 1.0) * log2(1.0 + s_farRedshift * clamp(away / s_farZ, 0.0, 1.0));
    shifted += shift * s_shiftTint;
    return exp2(s_beam * shift);
  }
`
