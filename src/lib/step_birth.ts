// How a particle is made anew on the card (field_step.ts joins it): born in orbit (orbitBirth), on the sheet
// where sheetBorn puts it, torn from a star (burstBirth), or at the far end of the field with a colour of the
// palette (rebirth), which hands what belongs on the sheet or in orbit to that birth. The palette goes up as a table of colours (u_palette)
// and its size (u_paletteSize), whose two numbers are named here once (PALETTE). And when one is born in a past:
// matter in orbit at its own step (orbitWaits), the flight's matter in the passes that leave the stream's own
// state (redrawStands, redrawStand, redrawWaits)
import type { PaletteSampler } from './particle_simulation'
import { packed } from './step_numbers'
import { COLOR_KEPT } from './step_record'
import { STREAMS, streamGlslBy } from './step_chance'
import { STAR_INDEX_MOST, STAR_TABLE } from './tidal_debris'
import { BIRTH_BAND_LEAST, BIRTH_CAPTURE_PAD, BIRTH_OFF_CAPTURE, BIRTH_OFF_WELL, SPEED_LEAST, SPEED_MOST } from './step_bounds'

// The marks of a past run in passes on the flight's speed share live with the kinds (KINDS_GLSL in step_record.ts)
export { STREAM_KEPT, STREAM_KEPT_FROM, STREAM_WAITS, STREAM_WAITS_BELOW } from './step_record'

// The most colours of the palette the card samples from
export const FIELD_PALETTE = 16
// Random spawns at the far end tried for a captured particle before it comes back across what is seen
// instead (a loop bound the shader's time holds), which the newborn's past on the main thread tries too
// (newborn_fall.ts)
export const RESPAWN_TRIES = 4
// The nearest the camera a particle flying away from it, or born at every depth under Expansion, is made anew,
// in scene units: a place at depth 0 has no picture
export const NEAREST_BIRTH = 1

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
${PALETTE.glsl}  // The orbiting stars' table of mass (starTable in tidal_debris.ts): a star's radius cubed at even steps along
  // its mass, four to a vec4, which a torn star's debris is placed by; and the most a star's index may be
  uniform vec4 u_starTable[${STAR_TABLE / 4}];
  const int STAR_TABLE = ${STAR_TABLE};
  const float STAR_INDEX_MOST = ${STAR_INDEX_MOST.toFixed(1)};  // Random spawns at the far end tried for a captured particle before it comes back across what is seen
  // instead (a loop bound the shader's time holds)
  const int RESPAWN_TRIES = ${RESPAWN_TRIES};
  // The nearest the camera a particle flying away from it is made anew, in scene units: a place at depth 0
  // has no picture
  const float NEAREST_BIRTH = ${NEAREST_BIRTH.toFixed(1)};


  // The births in orbit of a past are spread over its steps, as a stream gives birth all along: each matter in
  // orbit waits, standing as it was made, until its own step among the u_orbitSpan steps from the one numbered
  // u_orbitFrom on (ownBirth), and is born in orbit there, so what it has lived by the past's end is spread as
  // the stream's ages are, where all born at its first step went round in step for good (E13c). 0 on a frame's
  // own step, where none waits: what Orbit Birth hands to orbit there is born at once
  uniform uint u_orbitFrom;
  uniform float u_orbitSpan;
  bool orbitWaits (uint tick) {
    return u_orbitSpan > 0.0 && float(int(tick - u_orbitFrom)) + 1.0 < ownBirth() * u_orbitSpan;
  }

  // The stream's own state on the card (E22; docs/scene/birth.md, "The stream's own state"). Under Orbital Force
  // with no flight where no meridian plane holds, a past is run in u_redrawPasses passes of u_redrawSpan steps
  // from the step numbered u_redrawFrom on, and the flight's newborn go up waiting (their speed share times
  // STREAM_WAITS). In a pass one that waits is born at the far end at its own step of the pass, drawn anew each
  // pass (redrawStep), and falls from there until the pass ends: a birth and an age drawn evenly. One whose
  // cycle ends first (a horizon takes it, or it leaves) waits again, for the next pass; one still going as the
  // next pass opens is kept and stands from then on (STREAM_KEPT): a body in a cycle drawn by its length at an
  // age drawn evenly over it, which is the stream's state (its marks are the kinds', KINDS_GLSL in step_record.ts). The past's last step takes the marks away, and what
  // still waits then is born at the far end. u_redrawSpan is 0 on a frame's own step and in any other past. A draw
  // ends with its pass (field_feedback.ts), so it is told its pass (u_redrawPass) and the step of the pass its first
  // step stands at (u_redrawAt), and no step divides by the pass's length
#if STEP_STREAM
  uniform uint u_redrawFrom;
  uniform uint u_redrawSpan;
  uniform uint u_redrawPasses;
  uniform uint u_redrawPass;
  uniform uint u_redrawAt;

  // Where among the passes the step numbered "tick" of this draw stands: its pass (x) and its step of that pass (y)
  uvec2 redrawAt (uint tick) {
    return uvec2(u_redrawPass, u_redrawAt + (tick - u_tick));
  }

  // The step of pass "pass" this particle is born in, drawn anew each pass from its own number and the pass's
  uint redrawStep (uint pass) {
    float share = drawn(${streamGlslBy(STREAMS.redraw, 'uint(gl_VertexID)', '(u_redrawFrom + pass)')});
    return min(uint(share * float(u_redrawSpan)), u_redrawSpan - 1u);
  }

  // The first of the "steps" steps of a draw, numbered from u_tick on, in which a pass has this particle do
  // anything: 0 for what goes its cycle and where no pass runs; for what stands marked, its own step of the pass
  // where it waits, or the past's last step, or "steps" where the draw holds neither. A draw ends with its pass
  // (field_feedback.ts), so a record that stands through a draw is read and written and none of its steps taken
  uint redrawFirst (uint steps) {
    if (u_redrawSpan == 0u || !isFlight(place) || streamGoes(place)) return 0u;
    uvec2 at = redrawAt(u_tick);
    uint closing = u_redrawSpan - 1u - at.y;
    uint first = at.x + 1u >= u_redrawPasses && closing < steps ? closing : steps;
    if (streamKept(place)) return first;
    uint own = redrawStep(at.x);
    return own >= at.y && own - at.y < first ? own - at.y : first;
  }

  // Whether a pass has the flight's matter stand at the step numbered "tick" instead of its loop moving it: all
  // that waits or is kept, and what goes its cycle as the next pass opens, which is kept from then on. It
  // changes nothing, so its branch alone is asked of a frame's step, where no pass runs (u_redrawSpan 0); what a
  // pass does with the particle is redrawStand's, and its pass's state stays out of the rest of main
  bool redrawStands (uint tick) {
    if (!streamGoes(place)) return true;
    uvec2 at = redrawAt(tick);
    return at.y == 0u && at.x > 0u;
  }

  // What a pass does with what stands: what goes its cycle as the next pass opens is kept; what is kept stands,
  // its mark taken away at the past's last step; what waits is born at the far end at its own step of the pass,
  // and at the past's last step whichever its own ("did")
  void redrawStand (uint tick, inout Fate did) {
    uvec2 at = redrawAt(tick);
    bool last = at.x + 1u >= u_redrawPasses && at.y + 1u == u_redrawSpan;
    if (streamGoes(place)) markStream(place, STREAM_KEPT);
    if (streamKept(place)) {
      if (last) markStream(place, STREAM_WAITS);
      return;
    }
    if (last || at.y == redrawStep(at.x)) did.reborn = LEFT;
  }

  // Whether a pass has the flight's matter whose cycle ended (a horizon took it, or it left) wait where it stood,
  // for the next pass, instead of being made anew (rebirth asks it first): what goes its cycle, not in a slot of
  // the sheet or of orbit, before the last pass. The draw's pass tells which (u_redrawPass), so a frame's step
  // keeps nothing of the pass's state for it
  bool redrawWaits (bool onSheet) {
    if (onSheet || !streamGoes(place) || u_redrawPass + 1u >= u_redrawPasses) return false;
    if (s_hasHole > 0.5 && s_fieldOrbit > 0.0 && ownOrbit() < s_fieldOrbit && s_gravityStrength > 0.0) return false;
    markStream(place, STREAM_WAITS);
    return true;
  }
#endif

  // Where a particle is born on the sheet: evenly in radius, so as much more crowded toward the hole as a disc
  // fed from outside is, between its last stable orbit round the main hole (s_sheetLastOrbit, or just outside
  // the well's bottom, if that is wider) and Disc Reach; its distance from the hole in the hole's radii, the
  // way out from it ("outward") and the way round it Orbital Force turns ("along"), and Orbit Scatter's share
  // ("scatter") of the speed of the circle through its place, which orbitBirth finds (orbitSpeed) and gives it
  // Sheet Orbit of. At Sheet Orbit 1 it circles and Orbit Drag winds it in; below 1 it falls in on an ellipse,
  // at 0 straight down the well
  float sheetBorn (out vec2 outward, out vec2 along, out float scatter) {
    vec2 well = sheetWell();
    float inner = max(s_sheetLastOrbit / SHADOW_RADII, well.y * ${BIRTH_OFF_WELL});
    float outer = max(s_gridRideReach, inner * ${BIRTH_BAND_LEAST});
    float r = mix(inner, outer, chance());
    float angle = chance() * TWO_PI;
    outward = vec2(cos(angle), sin(angle));
    scatter = 1.0 + s_fieldOrbitScatter * (2.0 * chance() - 1.0);
    // Orbital Force turns a particle about the swirl's axis, toward (from.y, -from.x) in the equator's two
    // directions, as a birth in orbit in space sets it going
    along = vec2(outward.y, -outward.x) * s_orbitSense;
    return r;
  }

  // A particle born in orbit, in space or on the sheet, moving round the hole the way Orbital Force turns at
  // the speed of a circular orbit through its place in the pull the step pushes by (orbitSpeed: round a
  // spinning hole Kerr's circle in its equator and off it the spherical orbit, which swings in theta as its
  // plane turns about the spin's axis), scattered by Orbit Scatter. Both births ask for that speed at one call:
  // a card's compiler writes a function out again at each of its calls (docs/step_cost.md, "Kerr's law
  // written out once").
  // In space (Orbit Birth): in the band Orbit Radius and Orbit Spread lay round the main hole, or round the
  // second by Around Second, evenly by area, in the main hole's equator (the plane across the swirl's axis)
  // lifted off it by up to Orbit Thickness of its radius, plus the speed of the hole it orbits. It does not fly
  // (its speed share is 0), keeps all its speed whatever Inertia says and feels no Orbital Force, so from then
  // on gravity alone moves it: it precesses, plunges inside the last stable orbit, and round a pair it is
  // shared, torn and passed between the two. Only with a pull to orbit in.
  // On the sheet (Particles on Sheet): where sheetBorn puts it, in the equator of the main hole's spin along
  // the sheet's normal (sheetSpin), at Sheet Orbit of that speed
  void orbitBirth (float alpha, bool onSheet) {
    vec3 from = vec3(0.0);
    vec3 round = vec3(0.0);
    float away = 0.0;
    float pull = 0.0;
    float light = 0.0;
    vec3 spin = vec3(0.0);
    // The mass it orbits, as the radius of the shadow a hole that heavy casts, in the unit the place is in
    float mass = 0.0;
    float scatter = 1.0;
    vec3 centre = vec3(0.0);
    vec3 carried = vec3(0.0);
#if STEP_SHEET
    if (onSheet) {
      vec2 outward;
      vec2 along;
      away = sheetBorn(outward, along, scatter);
      from = vec3(outward * away, 0.0);
      round = vec3(along, 0.0);
      light = lightIn(1.0 / max(s_holeRadius, 0.000001));
      mass = s_holeMass;
      pull = length(holePull(from.xy, vec2(0.0), mass, light));
      spin = vec3(0.0, 0.0, sheetSpin(vec3(s_spinRight, -s_spinUp, -s_spinToward)));
    } else {
#else
    {
#endif
      // Round the body Second Hole Share gives it (the bodies' table, step_numbers.ts)
      int k = b_size(1) > 0.0 && ownSecond() < s_fieldOrbitSecond ? 1 : 0;
      float shadow = b_size(k);
      float heavy = shadow * b_mass(k);
      float capture = b_capture(k);
      float inner = max(s_fieldOrbitRadius - 0.5 * s_fieldOrbitSpread, 0.0);
      float outer = max(s_fieldOrbitRadius + 0.5 * s_fieldOrbitSpread, inner);
      float radii = sqrt(mix(inner * inner, outer * outer, chance()));
      // CSS pixels at the hole's distance, held outside the capture
      float dist = max(radii * shadow, capture * ${BIRTH_OFF_CAPTURE} + ${BIRTH_CAPTURE_PAD});
      float angle = chance() * TWO_PI;
      float lift = s_fieldOrbitThick * dist * (chance() + chance() - 1.0);
      scatter = 1.0 + s_fieldOrbitScatter * (2.0 * chance() - 1.0);
      float worldPerPixel = s_holeDepth / s_focal;
      centre = bodyAt(k);
      carried = bodyVel(k);
      vec3 swirl = vec3(s_swirlX, s_swirlY, s_swirlZ);
      vec3 first = normalize(cross(swirl, abs(swirl.x) < 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
      vec3 across = cross(swirl, first);
      from = ((first * cos(angle) + across * sin(angle)) * dist - swirl * lift) * worldPerPixel;
      // The orbit through its place, as far from the hole as it is lifted off the plane too, round the hole's
      // spin as it stands in the scene
      away = length(from);
      mass = heavy * worldPerPixel;
      round = normalize(cross(-from, swirl)) * s_orbitSense;
      spin = bodySpin(k);
      pull = pullAt(away, mass, worldPerPixel);
      light = lightIn(worldPerPixel);
    }
    float size = length(spin);
    float push = dragAt(away, mass) * (1.0 + s_frameDragFalloff / 3.0);
    float speed = orbitSpeed(from, away, round, pull, light, size > 0.0 ? spin / size : vec3(0.0), size, mass / SHADOW_RADII, push);
    if (onSheet) {
      place = vec4(from.xy, 0.0, SHEET_PLACE);
      drift = vec4(round.xy * (speed * s_gridRideOrbit * scatter), 0.0, alpha);
    } else {
      place = vec4(centre + from, ORBIT_PLACE);
      // Its speed is beside the hole: in a growing space kept so, in the hole's static frame (alphaOf, E40, E38)
      drift = vec4(round * (speed * scatter) + carried, s_holeLift > 0.0 || s_spinGrowth > 0.0 ? -1.0 - alpha : alpha);
    }
  }

  // The star's radius cubed at the point of its table of mass (u_starTable), 0 before the first: the centre
  float starCube (int point) {
    if (point < 0) return 0.0;
    vec4 four = u_starTable[point / 4];
    int at = point - 4 * (point / 4);
    return at == 0 ? four.x : at == 1 ? four.y : at == 2 ? four.z : four.w;
  }

  // Where a piece of a torn star stands from its centre, in the unit of the star's radius: drawn by its
  // mass from the star's table for the polytropic index given, by three numbers of [0, 1), the share of the mass
  // inside it and two for its direction, evenly over the sphere (debrisOffset in tidal_debris.ts, its twin)
  vec3 debrisOffset (float radius, float index, vec3 draws) {
    float along = (1.0 - pow(max(1.0 - draws.x, 0.0), 1.0 / (clamp(index, 0.0, STAR_INDEX_MOST) + 1.0))) * float(STAR_TABLE);
    float point = min(floor(along), float(STAR_TABLE - 1));
    float below = starCube(int(point) - 1);
    float cube = below + (starCube(int(point)) - below) * (along - point);
    float reach = radius * pow(max(cube, 0.0), 1.0 / 3.0);
    float up = 2.0 * draws.y - 1.0;
    float across = sqrt(max(1.0 - up * up, 0.0));
    float turn = TWO_PI * draws.z;
    return reach * vec3(across * cos(turn), across * sin(turn), up);
  }

  // The velocity of a piece of a torn star offset from its centre: the star's velocity, its speed beside the
  // hole that tore it (moving at body) sped or slowed so the piece has 2 kick . offset more of its square, none
  // left past rest (debrisSpeed in tidal_debris.ts, its twin)
  vec3 debrisSpeed (vec3 velocity, vec3 body, vec3 kick, vec3 offset) {
    return body + (velocity - body) * sqrt(max(1.0 + 2.0 * dot(kick, offset), 0.0));
  }

  // Matter torn from a star (Tidal Radius): a share of the field, chosen afresh for each star, is set where
  // the star came apart, each piece a tracer of the star's mass, at a place of the star drawn by its mass from
  // the outer layers a pass took of it (s_burstLost of its mass, all of it for a star torn whole) and
  // moving at the star's velocity, sped or slowed by Debris Spread less 1 of the tide across its place
  // (tidal_debris.ts), plus the main hole's own speed. The star's place and radius come in Schwarzschild radii
  // from the hole and its velocity in the speed of light, and the field's own speed of light carries them over,
  // so the debris flies on the star's orbit in the field's gravity with the hole's potential across the star
  // as the spread of its energy: what lay on the far side of the star leaves the hole, what lay on the near side
  // comes back round. Like matter in orbit it does not fly and keeps all its speed (its speed share below 0)
  // until a horizon takes it
  void burstBirth () {
    float worldPerPixel = s_holeDepth / s_focal;
    float unit = s_holeRadius * worldPerPixel / SHADOW_RADII;
    float light = lightIn(worldPerPixel);
    vec3 offset = debrisOffset(s_burstRadius, s_burstIndex, vec3(1.0 - s_burstLost + s_burstLost * chance(), chance(), chance()));
    vec3 velocity = debrisSpeed(
      vec3(s_burstVX, s_burstVY, s_burstVZ), vec3(s_burstBodyVX, s_burstBodyVY, s_burstBodyVZ), vec3(s_burstKickX, s_burstKickY, s_burstKickZ), offset
    );
    place = vec4(vec3(s_holeWorldX, s_holeWorldY, s_holeWorldZ) + (vec3(s_burstX, s_burstY, s_burstZ) + offset) * unit, DEBRIS_PLACE);
    drift = vec4(velocity * light + vec3(s_holeVelX, s_holeVelY, s_holeVelZ), s_holeLift > 0.0 || s_spinGrowth > 0.0 ? -1.0 - alphaOf(drift.w) : alphaOf(drift.w));
  }

  // A new particle at the far end of the field: somewhere in the birth disc, with a colour of the palette
  // by its weight. One a horizon took comes back outside it, so a horizon wider than the birth disc cannot
  // swallow the whole field: a few places are tried, then it is put on the horizon's rim. "did" is what its
  // loop handed on: what became of it, and the horizon that took it
  void rebirth (bool onSheet, Fate did) {
    // In a past run in passes the flight's matter whose cycle ended may wait for the next pass instead
#if STEP_STREAM
    if (u_redrawSpan > 0u && redrawWaits(onSheet)) return;
#endif
    // (a pair's static frame the frame left behind holds no newborn's pieces: Kerr's, as stepSpace's light reads, E38)
    if (grownPair) grownFrame = 0.0;
    grownPair = false;
    // A field that flies away from the camera (s_speed below 0) is made anew just in front of it instead, where
    // a field flying in leaves, somewhere within one step of its flight: the same field run backward
    // (a flight toward the camera draws no number here, so its field is the one it always was)
    float bornZ = s_farZ;
    if (s_speed < 0.0) bornZ = max(chance() * -s_speed * s_frameScale, NEAREST_BIRTH);
    float endZ = bornZ;
    // While space grows or shrinks (Expansion) matter is made anew at every depth of the field alike, but within a lone
    // hole's turnaround radius, where its static frame holds and space carries nothing (E40; a spinning one's on its
    // axis, E38), and within a pair's static frame (pairHeld, E38): one drawn there comes from the far end, as with no
    // growth
    if (s_expansion != 0.0) bornZ = mix(NEAREST_BIRTH, s_farZ, chance());
    vec3 stillAt = vec3(s_holeWorldX, s_holeWorldY, s_holeWorldZ);
    float turn = s_expansion != 0.0 && (s_holeLift > 0.0 || s_spinGrowth > 0.0) && s_gravityStrength > 0.0 ?
      (s_holeLift > 0.0 ? PHOTON_SPHERE + s_holeLift : s_spinReach) * s_holeRadius * s_holeMass * s_holeDepth / (s_focal * SHADOW_RADII) : 0.0;
    bool pairStill = s_expansion != 0.0 && s_pairTurn > 0.0 && s_gravityStrength > 0.0 && s_hasHole > 0.5 && b_size(1) > 0.0;
    float unit = s_holeDepth / s_focal;
    // How far behind the horizon's centre the place where it is born lies
    float deep = bornZ - did.horizonAt.z;
    vec2 at = vec2(0.0);
    bool placed = false;
    for (int attempt = 0; attempt < RESPAWN_TRIES; attempt++) {
      float angle = chance() * TWO_PI;
      float radius = s_spawnRadius * sqrt(chance());
      at = spawnMiddle() + vec2(cos(angle), sin(angle)) * radius;
      if ((turn > 0.0 && distance(vec3(at, bornZ), stillAt) < turn) ||
        (pairStill && pairHeld(vec3(at, bornZ), bodyAt(0), bodyAt(1), bodyShadow(0, unit), bodyShadow(1, unit)).x < 0.0)) {
        bornZ = endZ;
        deep = bornZ - did.horizonAt.z;
      }
      vec2 away = at - did.horizonAt.xy;
      if (did.reborn == LEFT || dot(away, away) + deep * deep >= did.horizonRadius * did.horizonRadius) {
        placed = true;
        break;
      }
    }
    // Matter does not appear at a horizon: one the far end cannot hold outside it comes back anywhere out
    // to the edge of the birth disc, evenly by area, as
    // new matter arriving from afar, and falls in from there. Put on the rim, it heaped into a ring of even
    // brightness round the shadow with a hard outer edge
    if (!placed) {
      float angle = chance() * TWO_PI;
      float outer = max(s_spawnRadius, did.horizonRadius * 2.0);
      float radius = sqrt(mix(did.horizonRadius * did.horizonRadius, outer * outer, chance()));
      at = did.horizonAt.xy + vec2(cos(angle), sin(angle)) * radius;
    }

    float target = chance() * palette_weight;
    vec3 rgb = vec3(255.0);
    int colors = int(palette_count);
    for (int i = 0; i < ${FIELD_PALETTE}; i++) {
      if (i >= colors) break;
      rgb = u_palette[i].rgb;
      if (target <= u_palette[i].w) break;
    }
    // Its own light, even from Glow Floor to 1
    float alpha = s_particleGlowLeast + chance() * (1.0 - s_particleGlowLeast);
    float phase = chance() * TWO_PI;
    // Its speed's share of Speed Variance's spread, SPEED_LEAST to SPEED_MOST (step_laws.ts), r to the power Speed
    // Tail: at 5, 99% of particles stay near the base speed and 1% reach up to 100x
    float r = chance();
    float tail = s_speedVarianceTail == 5.0 ? r * r * r * r * r : pow(r, s_speedVarianceTail);
    float share = 1.0 + s_speedVariance * (${SPEED_LEAST.toFixed(1)} + tail * ${(SPEED_MOST - SPEED_LEAST).toFixed(1)});
    // Made anew, it is the field's: no shape has a claim on it
    look = vec3(phase, NO_CLAIM, uintBitsToFloat(${COLOR_KEPT}u | uint(rgb.r) | (uint(rgb.g) << 8u) | (uint(rgb.b) << 16u)));
    if (onSheet || (s_hasHole > 0.5 && s_fieldOrbit > 0.0 && ownOrbit() < s_fieldOrbit && s_gravityStrength > 0.0)) {
      orbitBirth(alpha, onSheet);
      return;
    }
    // It is born moving with the flight, the speed it keeps from then on at Inertia 1 (stepSpace)
    place = vec4(at, bornZ, share);
    drift = vec4(0.0, 0.0, -s_speed * share, alpha);
#if STEP_SYSTEM
    // (kept beside the holes' centre, which the bodies of a star system send round: step_system.ts)
    if (system_count > 0.0 && lightIn(unit) > 0.0) drift.xyz = systemSeen(drift.xyz / lightIn(unit), -systemGoes / lightIn(unit)) * lightIn(unit);
#endif
  }
`
