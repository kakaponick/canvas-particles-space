// How a particle is made anew on the card (field_step.ts joins it): born in orbit (orbitBirth), torn from
// a star (burstBirth), or at the far end of the field with a colour of the palette (rebirth), which hands
// what belongs on the sheet or in orbit to that birth. The palette goes up as a table of colours (u_palette)
// and its size (u_paletteSize), whose two numbers are named here once (PALETTE)
import type { PaletteSampler } from './particle_simulation'
import { packed } from './step_numbers'
import { COLOR_KEPT } from './step_record'

// The most colours of the palette the card samples from
export const FIELD_PALETTE = 16

/**
 * Writes the palette for the shader: for each colour its three bytes and the weight summed up to it.
 * Returns how many colours were written.
 */
export function fillPalette (out: Float32Array, palette: PaletteSampler) {
  const count = Math.min(palette.colors.length, FIELD_PALETTE)
  for (let i = 0; i < count; i++) {
    const packed = palette.colors[i]
    out[i * 4] = packed & 255
    out[i * 4 + 1] = packed >>> 8 & 255
    out[i * 4 + 2] = packed >>> 16 & 255
    out[i * 4 + 3] = palette.cumulativeWeights[i]
  }
  return count
}

// The palette's size, u_paletteSize: how many colours the table holds, and their whole weight
const PALETTE = packed('u_paletteSize', 'palette', ['count', 'weight'])
// The floats u_paletteSize takes
export const PALETTE_SIZE_FLOATS = PALETTE.floats

/** Writes the palette's size into `out`, PALETTE_SIZE_FLOATS floats, for u_paletteSize. */
export function fillPaletteSize (out: Float32Array, count: number, weight: number) {
  out[PALETTE.slot.count] = count
  out[PALETTE.slot.weight] = weight
}

export const BIRTH_GLSL = `  uniform vec4 u_palette[${FIELD_PALETTE}];  // a colour's bytes (rgb) and the weight summed up to it (w), as fillPalette writes them
${PALETTE.glsl}  // Random spawns at the far end tried for a captured particle before it comes back across what is seen
  // instead (a loop bound the shader's time holds)
  const int RESPAWN_TRIES = 4;
  // The nearest the camera a particle flying away from it is made anew, in scene units: a place at depth 0
  // has no picture
  const float NEAREST_BIRTH = 1.0;

  // A particle born in orbit (Orbit Birth): in the band Orbit Radius and Orbit Spread lay round the main
  // hole, or round the second by Around Second, evenly by area, in the main hole's equator (the plane
  // across the swirl's axis; the screen in the flat step) lifted off it by up to Orbit Thickness of its
  // radius, moving round the hole the way Orbital Force turns at the speed of a circular orbit in the pull
  // the step pushes by (circularSpeed), scattered by Orbit Scatter, plus the speed of the hole it
  // orbits. It does not fly (its speed share is 0), keeps all its speed whatever Inertia says and feels no
  // Orbital Force, so from then on gravity alone moves it: it precesses, plunges inside the last stable
  // orbit, and round a pair it is shared, torn and passed between the two. False without a pull to orbit in
  bool orbitBirth (float alpha) {
    if (s_gravityStrength <= 0.0) return false;
    bool inSpace = s_threeD > 0.5;
    bool second = s_companionRadius > 0.0 && ownSecond() < s_orbitSecond;
    float shadow = second ? s_companionRadius : s_holeRadius;
    // The mass it orbits, as the radius of the shadow a hole that heavy casts: the main body's own
    float heavy = second ? shadow : shadow * s_holeMass;
    float capture = second ? s_companionCapture : s_captureRadius;
    float inner = max(s_orbitRadius - 0.5 * s_orbitSpread, 0.0);
    float outer = max(s_orbitRadius + 0.5 * s_orbitSpread, inner);
    float radii = sqrt(mix(inner * inner, outer * outer, chance()));
    // CSS pixels at the hole's distance, held outside the capture
    float dist = max(radii * shadow, capture * 1.05 + 0.5);
    float angle = chance() * TWO_PI;
    float lift = s_orbitThick * dist * (chance() + chance() - 1.0);
    float scatter = 1.0 + s_orbitScatter * (2.0 * chance() - 1.0);
    if (inSpace) {
      float worldPerPixel = s_holeDepth / s_focal;
      vec3 centre = second ? vec3(s_companionWorldX, s_companionWorldY, s_companionWorldZ) : vec3(s_holeWorldX, s_holeWorldY, s_holeWorldZ);
      vec3 carried = second ? vec3(s_companionVelX, s_companionVelY, s_companionVelZ) : vec3(s_holeVelX, s_holeVelY, s_holeVelZ);
      vec3 swirl = vec3(s_swirlX, s_swirlY, s_swirlZ);
      vec3 first = normalize(cross(swirl, abs(swirl.x) < 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
      vec3 across = cross(swirl, first);
      vec3 offset = ((first * cos(angle) + across * sin(angle)) * dist - swirl * lift) * worldPerPixel;
      float away = dist * worldPerPixel;
      float speed = circularSpeed(away, pullAt(away, heavy * worldPerPixel, worldPerPixel), lightIn(worldPerPixel)) * scatter;
      place = vec4(centre + offset, 0.0);
      drift = vec4(normalize(cross(-offset, swirl)) * (speed * s_orbitSense) + carried, alpha);
    } else {
      vec2 centre = second ? vec2(s_companionX, s_companionY) : vec2(s_holeX, s_holeY);
      vec2 carried = second ? vec2(s_companionVelX, s_companionVelY) : vec2(s_holeVelX, s_holeVelY);
      vec2 outward = vec2(cos(angle), sin(angle));
      float speed = circularSpeed(dist, pullAt(dist, heavy, 1.0), lightIn(1.0)) * scatter;
      // The flat orbital force turns a particle toward (-toHole.y, toHole.x), and toHole is -outward
      vec2 along = vec2(outward.y, -outward.x) * s_orbitSense;
      float toScene = s_holeDepth / s_focal;
      place = vec4((centre + outward * dist - vec2(s_vanishX, s_vanishY)) * toScene, s_holeDepth, 0.0);
      drift = vec4((along * speed + carried) * toScene, 0.0, alpha);
    }
    return true;
  }

  // Matter torn from a star (Tidal Radius): a share of the field, chosen afresh for each star, is set where
  // the star came apart, each piece scattered round its place by a twentieth of its distance and round its
  // velocity by Debris Spread of it, plus the main hole's own speed. The star's place comes in
  // Schwarzschild radii from the hole and its velocity in the speed of light, and the field's own speed of
  // light carries them over, so the debris flies on the star's orbit in the field's gravity: what the spread
  // gives more energy leaves the hole, what it gives less comes back round and falls in. Like matter in
  // orbit it does not fly and keeps all its speed (its speed share below 0) until a horizon takes it
  void burstBirth () {
    bool inSpace = s_threeD > 0.5;
    float worldPerPixel = inSpace ? s_holeDepth / s_focal : 1.0;
    float shadow = s_holeRadius * worldPerPixel;
    float light = lightIn(worldPerPixel);
    vec3 star = vec3(s_burstX, s_burstY, s_burstZ) * (shadow / SHADOW_RADII);
    vec3 velocity = vec3(s_burstVX, s_burstVY, s_burstVZ) * light;
    vec3 shake = vec3(chance(), chance(), chance()) * 2.0 - 1.0;
    vec3 kick = vec3(chance() + chance(), chance() + chance(), chance() + chance()) - 1.0;
    vec3 offset = star + shake * (0.05 * length(star));
    vec3 speed = velocity + kick * (s_burstSpread * length(velocity));
    if (inSpace) {
      place = vec4(vec3(s_holeWorldX, s_holeWorldY, s_holeWorldZ) + offset, -1.0);
      drift = vec4(speed + vec3(s_holeVelX, s_holeVelY, s_holeVelZ), drift.w);
    } else {
      float toScene = s_holeDepth / s_focal;
      place = vec4((vec2(s_holeX, s_holeY) + offset.xy - vec2(s_vanishX, s_vanishY)) * toScene, s_holeDepth, -1.0);
      drift = vec4((speed.xy + vec2(s_holeVelX, s_holeVelY)) * toScene, 0.0, drift.w);
    }
  }

  // A new particle at the far end of the field: somewhere in the birth disc, with a colour of the palette
  // by its weight. One a horizon took comes back outside it, so a horizon wider than the birth disc cannot
  // swallow the whole field: a few places are tried, then it is put on the horizon's rim. "did" is what its
  // loop handed on: what became of it, and the horizon that took it
  void rebirth (bool onSheet, Stepped did) {
    bool inSpace = s_threeD > 0.5;
    // A field that flies away from the camera (s_speed below 0) is made anew just in front of it instead, where
    // a field flying in leaves, somewhere within one step of its flight: the same field run backward
    // (a flight toward the camera draws no number here, so its field is the one it always was)
    float bornZ = s_farZ;
    if (s_speed < 0.0) bornZ = max(chance() * -s_speed * s_frameScale, NEAREST_BIRTH);
    // While space grows or shrinks (Expansion) matter is made anew at every depth of the field alike
    if (s_expansion != 0.0) bornZ = mix(NEAREST_BIRTH, s_farZ, chance());
    // What a place where it is born is multiplied by to stand beside the horizon, and how far behind the
    // horizon's centre that lies
    float spawnScale = inSpace ? 1.0 : s_focal / bornZ;
    float deep = inSpace ? bornZ - did.horizonAt.z : 0.0;
    vec2 at = vec2(0.0);
    bool placed = false;
    for (int attempt = 0; attempt < RESPAWN_TRIES; attempt++) {
      float angle = chance() * TWO_PI;
      float radius = s_spawnRadius * sqrt(chance());
      at = vec2(cos(angle), sin(angle)) * radius;
      vec2 away = at * spawnScale - did.horizonAt.xy;
      if (did.reborn < 2 || dot(away, away) + deep * deep >= did.horizonRadius * did.horizonRadius) {
        placed = true;
        break;
      }
    }
    // Matter does not appear at a horizon: one the far end cannot hold outside it comes back anywhere out
    // to the edge of what is seen (the frame's corners flat, the birth disc in space), evenly by area, as
    // new matter arriving from afar, and falls in from there. Put on the rim, it heaped into a ring of even
    // brightness round the shadow with a hard outer edge
    if (!placed) {
      float angle = chance() * TWO_PI;
      float outer = max(inSpace ? s_spawnRadius : 0.5 * length(vec2(s_width, s_height)), did.horizonRadius * 2.0);
      float radius = sqrt(mix(did.horizonRadius * did.horizonRadius, outer * outer, chance()));
      at = (did.horizonAt.xy + vec2(cos(angle), sin(angle)) * radius) / spawnScale;
    }

    float target = chance() * palette_weight;
    vec3 rgb = vec3(255.0);
    int colors = int(palette_count);
    for (int i = 0; i < ${FIELD_PALETTE}; i++) {
      if (i >= colors) break;
      rgb = u_palette[i].rgb;
      if (target <= u_palette[i].w) break;
    }
    float alpha = 0.3 + chance() * 0.7;
    float phase = chance() * TWO_PI;
    // 99% of particles stay near the base speed, 1% reach up to 100x
    float r = chance();
    // Made anew, it is the field's: no shape has a claim on it
    look = vec3(phase, 0.0, uintBitsToFloat(${COLOR_KEPT}u | uint(rgb.r) | (uint(rgb.g) << 8u) | (uint(rgb.b) << 16u)));
    if (onSheet) {
      sheetBirth(alpha);
      return;
    }
    if (s_hasHole > 0.5 && s_orbitShare > 0.0 && ownOrbit() < s_orbitShare && orbitBirth(alpha)) return;
    place = vec4(at, bornZ, 1.0 + s_speedVariance * (2.0 + r * r * r * r * r * 98.0));
    drift = vec4(0.0, 0.0, 0.0, alpha);
  }
`
