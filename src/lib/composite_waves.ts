// The composite pass's gravitational waves: the ringing hole's wave and the pair's spiral, which slide the
// picture across their way. composite_shader.ts joins these into the pass's fragment shader; the sheet
// draws the same waves as height (sheetWave in sheet_glsl.ts)

import type { UniformRows } from './uniform_rows'

// The waves' packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const WAVES_ROWS = {
  // The ringing hole's wave: cosine and sine of twice the angle the oval's long axis had as the ringing began, the way it turns (1,
  // -1; 0 = it wobbles in place), pixels the wave travels a second
  gravityWaveTurn: ['cos', 'sin', 'spin', 'speed'],
  // The share of the nearer hole's bend the waves are read through: the second hole's, then the main one's
  waveLens: ['companion', 'main'],
  // The pair's spiral gravitational wave: pixels of stretch (0 = off), the pair's angle, turn of its arms per
  // pixel, radius beyond which it weakens
  pairWave: ['stretch', 'angle', 'pitch', 'edge'],
  // Once the two are one: seconds since then (negative = not yet), pixels the wave travels a second, seconds
  // the old wave takes to give way to the new
  pairFront: ['since', 'speed', 'soft', ''],
  // The plane the waves and the ringing oval lie in, its two directions as the camera sees them: the first's
  // right and down on the picture, then the second's
  pairPlane: ['first.x', 'first.y', 'second.x', 'second.y']
} as const satisfies UniformRows

export const WAVES_GLSL = `  // How strong a gravitational wave is at a distance from where it left: its strain falls as 1 / r, since
  // the same energy crosses an ever larger sphere. Closer than the edge there is no wave yet, only the
  // field of the source itself, which fades to nothing at the centre
  float waveReach (float dist, float edge) {
    float share = dist / edge;
    return share < 1.0 ? share * share : 1.0 / share;
  }

  // A quadrupole in the plane the pair circles in (u_pairPlane) read along a direction of the picture:
  // c.x times (x*x - y*y) plus c.y times 2*x*y, for x and y the parts of v along the plane's two directions
  // as the camera sees them. Facing the camera they are v itself; as the plane turns edge-on one of them
  // shrinks to nothing, so the pattern flattens with it
  float planeQuad (vec2 v, vec2 c) {
    float x = dot(v, u_pairPlane_first);
    float y = dot(v, u_pairPlane_second);
    return c.x * (x * x - y * y) + c.y * 2.0 * x * y;
  }`

// main: how far the waves slide the picture at this pixel
export const WAVES_MAIN = `    // Gravitational wave: the horizon's wobble carried outward at the speed of light. Each point shows the
    // wobble the horizon had when the wave left it, u_gravityWaveTime - r / c ago. A gravitational wave
    // moves nothing along its way: what it stretches and squeezes lies across it. So the sky is not pushed
    // out and in, as sound would push it, but slid sideways, most where the oval's long axis stood at 45
    // degrees to the direction, and it weakens as 1 / r.
    // The picture shows the slice of the wave through its source that faces the camera. The oval is a
    // quadrupole c in the plane the pair circled in; at a point in the direction n from the source, with t
    // across it on the picture, what the wave stretches along t is t.M.t + n.M.n / 2, so the slide is
    // -(2 planeQuad(t, c) + planeQuad(n, c)). Straight on that is planeQuad(n, c), the sine of twice the
    // angle between n and the oval's long axis; seen along the plane the wave is twice as strong along the
    // pair's axis as in its plane, as a binary's is
    vec2 fromCenter = frag - u_center;
    float centerDist = length(fromCenter);
    // A wave of a pair at depth is read where the nearer hole's lens takes the ray, by the share of its bend
    // the pair's centre lies behind it, so it is seen round the nearer hole as the farther hole is
    vec2 wavePx = frag;
    if (u_waveLens_companion > 0.0) wavePx += companionBend(frag - u_companion_centre) * u_waveLens_companion;
    if (u_waveLens_main > 0.0) {
      vec2 fromHole = frag - u_hole;
      float closest = 0.5 * u_horizon;
      wavePx -= fromHole * (u_einstein * u_einstein / max(dot(fromHole, fromHole), closest * closest)) * u_waveLens_main;
    }
    if (u_gravityWaveAmplitude > 0.0) {
      vec2 fromWave = wavePx - u_gravityWaveCenter;
      float waveDist = length(fromWave);
      float emitted = u_gravityWaveTime - waveDist / u_gravityWaveTurn_speed;
      // A quarter of a wobble, over which the wave of a merger takes over from the pair's
      float quarter = 1.5707963 / u_gravityWaveOmega;
      if (emitted > (u_gravityWaveTurn_spin == 0.0 ? 0.0 : -quarter)) {
        float invDist = 1.0 / max(waveDist, 0.0001);
        vec2 n = fromWave * invDist;
        vec2 t = vec2(-n.y, n.x);
        float phase = u_gravityWaveOmega * emitted;
        // The oval as the wave left
        vec2 c;
        if (u_gravityWaveTurn_spin == 0.0) {
          // A hole that formed alone wobbles in place: long sideways, then long upright
          c = vec2(0.0, sin(phase));
        } else {
          // Two that became one leave an oval that turns the way they circled, half a turn a wobble
          c = vec2(-u_gravityWaveTurn_sin * cos(phase) - u_gravityWaveTurn_spin * u_gravityWaveTurn_cos * sin(phase),
            u_gravityWaveTurn_cos * cos(phase) - u_gravityWaveTurn_spin * u_gravityWaveTurn_sin * sin(phase));
          c *= smoothstep(-quarter, quarter, emitted);
        }
        float across = -(2.0 * planeQuad(t, c) + planeQuad(n, c));
        float strength = u_gravityWaveAmplitude * exp(-max(emitted, 0.0) * u_gravityWaveInvDecay) * waveReach(waveDist, u_gravityWaveRadius);
        // Reading the scene from further round shows it slid back along the circle
        waveMoved += t * strength * across;
        samplePx += t * strength * across;
      }
    }

    // Two black holes circling each other send out a wave of the same kind without end. Each point shows
    // the line between them as it stood when the wave left, so the pattern winds into a two-armed spiral
    // that turns with the pair. Once they are one, the last of it keeps flying off ahead of the new hole's
    // own ringing, which follows it out from the middle. Seen from any side it is the slice through the
    // pair that faces the camera, as above
    if (u_pairWave_stretch > 0.0) {
      vec2 fromPair = wavePx - u_pair;
      float pairDist = length(fromPair);
      vec2 n = fromPair / max(pairDist, 0.0001);
      vec2 t = vec2(-n.y, n.x);
      float turn = 2.0 * (u_pairWave_pitch * pairDist - u_pairWave_angle);
      vec2 c = vec2(sin(turn), cos(turn));
      float across = -(2.0 * planeQuad(t, c) + planeQuad(n, c));
      float strength = u_pairWave_stretch * waveReach(pairDist, u_pairWave_edge);
      if (u_pairFront_since >= 0.0) strength *= smoothstep(-u_pairFront_soft, u_pairFront_soft, pairDist / u_pairFront_speed - u_pairFront_since);
      waveMoved += t * strength * across;
      samplePx += t * strength * across;
    }`
