// The dust round a blast as clouds in space (Dust Volume): a shell the star shed, dark till the blast's light has reached
// a grain and the grain's has come on to the camera. The volume's twin of the sheet's echo (blast_echo.ts), drawn into
// a supernova's two layers (supernova_pass.ts) so that a hole's lens bends what lies behind the blast.
//
// - Light that turns at a place P comes later than the blast's own by |P| + |P - E| - |E| (E the camera), so what is seen
//   lit at one moment is an ellipsoid with the blast and the camera at its foci. Where it cuts a shell of dust it draws a
//   ring, which opens round the blast as the root of the time, as V838 Monocerotis' did, comes to the shell's rim, and
//   closes again over its far side. Dust that filled all of space would be lit somewhere along every ray, and show no ring.
// - The dust ahead of the ring is dark: starlight alone lights it, and it dims what lies behind it.
// - The dust's light falls off as the flash spreads, and is thrown forward (Henyey and Greenstein's law).
//
// A simplification (the operator's standing word, 09.12.2026, taken 25.12.2026): the light's way is straight here. Left out are
// the hole's pull on the flash and on the grain's light, a delay of some ln(4 r1 r2 / b^2) r_s, which the sheet keeps
// (Dust Volume 0). It stops holding within some 5 shadow radii of a hole's edge, where the ring stands off by more
// than its own width. Nature's law here is a trace a step, some thirty of the sheet's.
// Another (the same word, taken 26.12.2026): a grain throws the flash's light once, and the light comes to it undimmed by the
// dust on its way out. It holds while the clouds are thin, so not at the far end of Dust Dims Behind. Nature's law is a march
// from every step to the blast, some twenty steps each.

import { SUPERNOVA_VOLUME } from './supernova_glsl'
import { declareRows, type UniformRows } from './uniform_rows'

export const DUST_ROWS = {
  // The camera's axis on the target, device pixels, the focal length and the target's height
  dustView: ['axis.x', 'axis.y', 'focal', 'height'],
  // The blast from the camera, in the scene's axes and short sides, and the light's way since the blast
  dustPlace: ['x', 'y', 'z', 'light'],
  // The light's way over an afterglow, over the swell, the share of the glow that stays, how far the dust has been swept away
  dustGlow: ['decay', 'swell', 'floor', 'swept'],
  // A cloud's size, short sides, the noise below which there is none, a cloud's edge in the noise, the curl
  dustGas: ['size', 'level', 'edge', 'curl'],
  // The echo's light, the distance it falls to a half by, how much of it is thrown forward, the share swept
  dustLight: ['power', 'reach', 'forward', 'sweep'],
  // The shell's radius, short sides, how deep it is over that, how much it dims what lies behind, the light the stars give it
  dustShell: ['radius', 'depth', 'dims', 'starlight']
} as const satisfies UniformRows

// The steps through the shell's near side and its far one, which throws back a fortieth of what the near one throws on
const NEAR_STEPS = 96
const FAR_STEPS = 32

export const blastDustFragment = `#version 300 es
  precision highp float;
  precision highp sampler3D;
  layout(location = 0) out vec4 far;
  layout(location = 1) out vec4 near;
${declareRows(DUST_ROWS)}
  uniform vec3 u_snRight;
  uniform vec3 u_snDown;
  uniform vec3 u_snAhead;
  uniform vec3 u_dustFresh;
  uniform vec3 u_dustOld;
  uniform sampler3D u_snVolume;

  const float SHEET_THIN = 85.0;
  // Past any value of a fold: no dust at the step before, so none to have crossed a fold from
  const float NONE = 50.0;
  // The shell's outermost bulge and its innermost hollow, over its own radius and depth
  const float BULGE = 1.22;

  // The turbulence at "at", averaged over the stretch of it the march's step runs, "run" of its period: an eddy the step
  // would skip falls alike on all pixels as far from the middle, and is drawn as rings, like a record's grooves
  vec4 eddies (vec3 at, float run) { return textureLod(u_snVolume, at, max(log2(run * ${SUPERNOVA_VOLUME}.0), 0.0)); }

  // How much dust there is at a place of the shell: what one star shed at one time after another, so layers lying along
  // the shell, folded by their own turbulence, with bulges, bare places and fine fibres. "folds" are where two families
  // of folds lie at the step's start, for a fold is thinner than a step
  float clouds (vec3 at, float r, float step_, float along, inout vec2 foldsOld) {
    vec3 out3 = at / max(r, 1e-4);
    // The noise's own lattice turned off the scene's axes, or the shell's broad bulges stand square to them
    vec3 turned = vec3(dot(out3, vec3(0.36, 0.48, -0.80)), dot(out3, vec3(-0.80, 0.60, 0.0)), dot(out3, vec3(0.48, 0.64, 0.60)));
    vec4 broad = textureLod(u_snVolume, turned * 0.37 + 0.4, 0.0);
    float place = r / (u_dustShell_radius * (1.0 + 0.9 * (broad.x - 0.5) + 0.3 * (broad.y - 0.5)));
    float hollow = 1.0 - u_dustShell_depth;
    float held = smoothstep(hollow - 0.05, hollow + 0.10, place) * smoothstep(1.03, 0.96, place);
    vec2 before = foldsOld;
    foldsOld = vec2(2.0 * NONE);
    if (held <= 0.0) return 0.0;
    // Along the shell the noise runs at its own size, across it twice as fine
    vec3 p = turned * (u_dustShell_radius + 2.0 * (r - u_dustShell_radius)) / (4.0 * u_dustGas_size);
    p += u_dustGas_curl * 0.14 * (textureLod(u_snVolume, p * 0.41 + 0.13, 0.0).xyw - 0.5);
    // The step in the noise's own lengths, by how much of it runs along the radius
    float run = step_ / (4.0 * u_dustGas_size);
    vec4 wide = eddies(p * 0.7, 0.7 * run * mix(1.0, 2.0, along));
    float cloud = smoothstep(u_dustGas_level, u_dustGas_level + u_dustGas_edge, wide.x + 0.35 * (broad.z - 0.33));
    if (cloud <= 0.0) return 0.0;
    // Few folds and sharp ones, or a ray crosses so many that they add up to an even haze
    vec3 q = turned * r / (4.0 * u_dustGas_size) + u_dustGas_curl * 0.08 * (wide.yxw - 0.5);
    vec4 fine = eddies(q * vec3(1.05, 1.25, 0.95) + 0.31, 1.1 * run);
    // Fibres lie in the folds: along the radius they run on
    vec3 fibres = turned * (u_dustShell_radius + 0.4 * (r - u_dustShell_radius)) * 0.8 / u_dustGas_size;
    vec4 grain = eddies(fibres + 0.1 * fine.yxw, 3.2 * run * mix(1.0, 0.4, along));
    vec2 folds = vec2(fine.x - 0.5 + 0.10 * (grain.x - 0.5), fine.y - 0.47 + 0.08 * (grain.y - 0.5));
    vec2 over = folds - before;
    over = mix(over, vec2(1e-4), lessThan(abs(over), vec2(1e-4)));
    vec2 crossed = abs(tanh(SHEET_THIN * folds) - tanh(SHEET_THIN * (folds - over))) / abs(over * SHEET_THIN);
    foldsOld = folds;
    if (before.x > NONE) return 0.0;
    cloud *= 0.25 + 0.75 * cloud;
    float fibre = 0.20 + 2.0 * smoothstep(0.50, 0.08, grain.z);
    // The last it shed is piled up against the gas it ran into: a denser skin
    float skin = 0.45 + 1.9 * smoothstep(0.78, 0.96, place);
    return held * skin * cloud * (0.012 + 3.6 * crossed.x + 2.4 * crossed.y) * fibre;
  }

  // The glow of a grain summed over how long ago it was struck, 0 to x: it swells, dies away and keeps a floor
  float glowed (float x) {
    if (x <= 0.0) return 0.0;
    float d = u_dustGlow_decay, both = 1.0 / (1.0 / d + 1.0 / u_dustGlow_swell);
    return (1.0 - u_dustGlow_floor) * (d * (1.0 - exp(-x / d)) - both * (1.0 - exp(-x / both))) +
      u_dustGlow_floor * (x - u_dustGlow_swell * (1.0 - exp(-x / u_dustGlow_swell)));
  }

  // Its mean over a stretch, whose ends were struck "from" and "to" ago; where they were struck at one time, as all the dust
  // on the line from the blast to the camera is, the glow itself
  float glowing (float from, float to) {
    if (abs(from - to) > 0.01 * u_dustGlow_decay) return (glowed(from) - glowed(to)) / (from - to);
    float x = max(0.5 * (from + to), 0.0);
    return (1.0 - exp(-x / u_dustGlow_swell)) * mix(exp(-x / u_dustGlow_decay), 1.0, u_dustGlow_floor);
  }

  // A stretch of the ray through the shell, "from" to "to": its light, and the share of what lies behind it let through
  vec4 through (vec3 way, vec3 blast, float apart, float from, float to, int steps) {
    vec4 sum = vec4(0.0, 0.0, 0.0, 1.0);
    if (to <= from) return sum;
    float step_ = (to - from) / float(steps);
    vec2 foldsOld = vec2(2.0 * NONE);
    // How long ago, in the light's way, the flash seen now struck the step's start
    float sinceOld = u_dustPlace_light - (length(way * from - blast) + from - apart);
    for (int i = 0; i < steps; i++) {
      float s = from + step_ * (float(i) + 0.5);
      float s1 = from + step_ * float(i + 1);
      vec3 at = way * s - blast;
      float r = length(at);
      float since = u_dustPlace_light - (length(way * s1 - blast) + s1 - apart);
      float density = clouds(at, r, step_, abs(dot(at, way)) / max(r, 1e-4), foldsOld);
      if (density > 0.0) {
        density *= 1.0 - u_dustLight_sweep * (1.0 - smoothstep(0.92, 1.0, r / max(u_dustGlow_swept, 1e-4)));
        // The front is thinner than a step: the step takes its glow whole, by its own integral
        float glow = glowing(sinceOld, since);
        float fresh = exp(-max(0.5 * (since + sinceOld), 0.0) / u_dustGlow_decay);
        float g = u_dustLight_forward;
        float turned = -dot(at, way) / max(r, 1e-4);
        float thrown = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * turned, 1.5);
        float far_ = r / u_dustLight_reach;
        float spread = exp(-0.5 * far_ * far_) / (0.25 + far_ * far_);
        vec3 light = mix(u_dustOld, u_dustFresh, fresh) * (u_dustLight_power * glow * thrown * spread) + u_dustOld * u_dustShell_starlight;
        // Dust dims its own light too, so a thick step shows what its near side holds
        float thick = u_dustShell_dims * density * step_;
        float passed = exp(-thick);
        sum.rgb += sum.a * light * density * step_ * (thick > 1e-3 ? (1.0 - passed) / thick : 1.0);
        sum.a *= passed;
        // What lies behind dust this thick is not seen
        if (sum.a < 0.003) break;
      }
      sinceOld = since;
    }
    return sum;
  }

  void main () {
    vec2 px = vec2(gl_FragCoord.x, u_dustView_height - gl_FragCoord.y);
    vec3 cam = vec3(px - u_dustView.xy, u_dustView_focal);
    vec3 way = normalize(cam.x * u_snRight + cam.y * u_snDown + cam.z * u_snAhead);
    vec3 blast = u_dustPlace.xyz;
    float apart = length(blast);
    float nearest = dot(blast, way);
    float missSq = max(apart * apart - nearest * nearest, 0.0);
    float outer = u_dustShell_radius * BULGE;
    if (missSq > outer * outer) discard;
    float inner = u_dustShell_radius * max(1.0 - u_dustShell_depth - 0.05, 0.0) * (2.0 - BULGE);
    float half_ = sqrt(outer * outer - missSq);
    float bare = missSq < inner * inner ? sqrt(inner * inner - missSq) : 0.0;
    near = through(way, blast, apart, max(nearest - half_, 0.0), max(nearest - bare, 0.0), ${NEAR_STEPS});
    far = near.a < 0.003 ? vec4(0.0, 0.0, 0.0, 1.0) : through(way, blast, apart, max(nearest + bare, 0.0), max(nearest + half_, 0.0), ${FAR_STEPS});
  }
`

// What a frame hands the dust's pass: the light's way since the blast and the matter's, short sides of the frame, and
// the dust's look
export interface BlastDust {
  on: number
  light: number
  swept: number
  decay: number
  swell: number
  floor: number
  size: number
  level: number
  edge: number
  curl: number
  power: number
  reach: number
  forward: number
  sweep: number
  shell: number
  depth: number
  dims: number
  starlight: number
}
export const createBlastDust = (): BlastDust => ({
  on: 0, light: 0, swept: 0, decay: 0.1, swell: 0.02, floor: 0, size: 0.2, level: 0.5, edge: 0.1, curl: 1, power: 0, reach: 1, forward: 0.5, sweep: 0, shell: 0.4, depth: 0.5, dims: 0, starlight: 0
})

export interface BlastDustSettings {
  dustVolume: number
  dustForward: number
  dustShell: number
  dustShellDepth: number
  dustDims: number
  dustStarlight: number
  dustScale: number
  dustThreshold: number
  dustEdge: number
  dustWarp: number
  dustSweep: number
  echoDecay: number
  echoSwell: number
  echoSwellMin: number
  echoFloor: number
  echoReach: number
}

/**
 * Lays the dust for the frame: `echo` the echo's brightness now, `lightRadius` and `matterRadius` how far the blast's
 * light and its matter have run and `speed` the light's a second, CSS pixels, `shortSide` and `width` the frame's.
 */
export function layBlastDust (
  dust: BlastDust, state: BlastDustSettings, echo: number, lightRadius: number, matterRadius: number, speed: number, shortSide: number, width: number
) {
  // The dust is there before the flash too, dark against the sky
  dust.on = state.dustVolume > 0 && (echo > 0 || state.dustDims > 0 || state.dustStarlight > 0) ? 1 : 0
  if (dust.on === 0) return
  const decay = Math.max(state.echoDecay, 0.003)
  dust.light = lightRadius / shortSide
  dust.swept = matterRadius / shortSide
  dust.decay = decay * speed / shortSide
  dust.swell = Math.max(state.echoSwell * decay + state.echoSwellMin, 0.002) * speed / shortSide
  dust.floor = state.echoFloor
  dust.size = Math.max(state.dustScale, 1) / shortSide
  // The noise the clouds are cut from lies some 0.14 round a half
  dust.level = 0.30 + 0.34 * Math.min(state.dustThreshold, 0.99)
  dust.edge = Math.max(state.dustEdge, 0.01) * 0.8
  dust.curl = state.dustWarp
  // Echo Brightness 1 lights the clouds as it lights the sheet
  dust.power = 2 * echo * state.dustVolume
  dust.reach = Math.max(state.echoReach * width / shortSide, 0.01)
  dust.forward = state.dustForward
  dust.sweep = state.dustSweep
  dust.shell = state.dustShell
  dust.depth = state.dustShellDepth
  // Thin enough that light comes from the clouds' whole depth: thicker, a lit cloud is an even sheet with no folds
  dust.dims = 12 * state.dustDims * state.dustVolume
  dust.starlight = 0.5 * state.dustStarlight * state.dustVolume
}
