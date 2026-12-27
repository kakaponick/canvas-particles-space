// The composite pass's show: the blast (dust, matter front, light echo, core's ember, glare), the title made of dust, a
// white hole's surface in the main shadow. composite_shader.ts joins each into the fragment shader where its name
// stands; a slice is the text as handed to the driver, so it begins and ends with no line of its own

import { declareRows, declareSent, type UniformRows } from './uniform_rows'
import { readSceneColor, type SceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'

// A white hole's surface as a frame lays it on the composite: the share of the shadow its light fills (0 = a
// black hole's shadow) and that light's colour
export interface WhiteHoleLaid {
  whiteHole: number
  whiteColor: SceneColor
}

// Lays the white hole's surface, `horizon` the shadow's radius it fills
export function layWhiteHole (composite: WhiteHoleLaid, state: SimulationSettings, horizon: number) {
  // The surface is the shadow itself: none without one
  composite.whiteHole = horizon > 0 ? state.whiteHole : 0
  if (composite.whiteHole > 0) readSceneColor(composite.whiteColor, state.whiteHoleColor)
}

// The show's packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const SHOW_ROWS = {
  // The light echo: the afterglows thin haze and the thickest cloud hold their light, the longer of the two, the share of the
  // frame's width at which the glow is half as bright
  echoShape: ['thin', 'thick', 'longest', 'reach'],
  // The echo's swell: a share of the afterglow, and seconds added to it
  echoSwell: ['share', 'least'],
  // The collapsing core: the share of the redshift at which it is the ember, the flash colour left in the ember, the
  // brightness of the deep colour it ends at, how much it has dimmed by then
  remnantShape: ['emberAt', 'white', 'deep', 'dim'],
  // The way the dust is read from as it drifts, how fast the blast's push eases off (a rate for exp2)
  dustMotion: ['way.x', 'way.y', 'ease'],
  // The dust's layers of noise (a share brings the last in partly), how much finer and how much fainter each
  // is than the last
  dustNoise: ['layers', 'finer', 'fainter'],
  // The dust's clouds: the width of a cloud's edge in the noise's own range, how much a thick cloud outshines a thin one, the
  // grain's share of the light and its fineness against the last layer
  dustCloud: ['edge', 'contrast', 'grain', 'grainSize'],
  // The flare at the matter front: widths of the front outside its middle, its thinness (a rate for exp2),
  // the share of the light's colour in it
  dustFlare: ['offset', 'thin', 'tint'],
  // The title's streak: its copies, how far each lags the one before as a share of the fall, the first copy's share of the
  // streak's brightness over the count's
  titleTrailShape: ['copies', 'lag', 'share'],
  // The title's dust: specks and currents the specks share per CSS pixel, the speed of dust beyond gravity's reach, the share
  // of the fall a speck takes to wink out
  titleSpeck: ['specks', 'currents', 'beyond', 'wink'],
  // The title's winding at u_titleSpiral 1: the share of the frame's height at which the turn is as set, the least
  // and the most any part winds
  titleWind: ['radius', 'least', 'most'],
  // The title's fire: CSS pixels across the two grains of its ragged edge, how much it eats in from the ends, its rim in
  // ember colours
  titleBurnShape: ['grain', 'fine', 'ends', 'rim'],
  // The title's falling dust: how much its currents differ in speed, the share of the frame's height the order of
  // vanishing spans, the horizon's outer edge and the end of gravity's fade as multiples of their radii
  titleFallShape: ['contrast', 'order', 'captureEdge', 'reachFade'],
  // The letters' grain: CSS pixels across its clumps, the share of it that follows them, and the rest
  titleDustShape: ['size', 'clumps', 'rest'],
  // The grain below which a letter is empty and above which it is solid
  titleDustCut: ['low', 'high'],
  // The edge of the title's fire: the share of its large grain, the rest, and how soft it is
  titleBurnEdge: ['large', 'rest', 'soft'],
  // The blast's light at a grain of the echo's dust sheet (u_echo, blast_echo.ts), by its distance from the blast, as
  // front and echo fade while they spread: the front's strength at the blast and its fade a device pixel out, the
  // echo's, and the matter front's flare on the dust at the blast and the device pixels over which its push is spent
  echoLight: ['front', 'frontFade', 'echo', 'echoFade'],
  echoShock: ['full', 'reach'],
  // Where the blast stands from the camera, device pixels: across and down from its axis, and that place's own square with the
  // focal length's, the focal length's square alone
  frontSight: ['centre.x', 'centre.y', 'away2', 'focal2'],
  // How the matter front came where it stands (matterAgo of blast.ts): the device pixels it left from, the clock's
  // seconds since, the power of them it has grown by, the device pixels it stood at till it left
  matterRun: ['left', 'since', 'power', 'stood']
} as const satisfies UniformRows

// The settings the show reads as they are, by the store's keys (COMPOSITE_SENT and TITLE_SENT of
// composite_shader.ts, which the renderer sends in one loop): the blast's dust and its echo's, and the title's
export const DUST_SENT = [
  'echoDecay', 'echoFloor', 'echoTintEase', 'dustScale', 'dustThreshold', 'lightDustContrast', 'dustSweep', 'dustBlow', 'dustWarp',
  'dustWarpScale', 'dustCore'
] as const
export const TITLE_SENT = [
  'titleDrift', 'titleGlow', 'titleFlash', 'titleCooling', 'titleDust', 'titleFringe', 'titleHalo', 'titleRedshift',
  'titleTidal', 'titleSpiral', 'titleSpread', 'titleStream', 'titleOrder', 'titleTrail', 'titleHeat', 'titleBurnRimWidth'
] as const

// Uniforms only this file's text reads
export const SHOW_UNIFORMS = `${declareRows(SHOW_ROWS)}
${declareSent(DUST_SENT)}
${declareSent(TITLE_SENT)}
  // The blast
  uniform float u_starGlow;      // the progenitor before it explodes
  uniform float u_starRadius;
  uniform float u_sourcePower;   // the explosion's glare in the camera
  uniform float u_glareRadius;
  uniform float u_lightWidth;
  uniform float u_echoPowerNow;     // dust lit up behind the light front
  uniform float u_waveRadius;    // matter front
  uniform float u_waveStrength;  // refraction at the matter front, pixels
  uniform float u_waveWidth;
  uniform float u_remnantGlow;   // the collapsing core
  uniform float u_remnantRedshift;
  uniform float u_remnantRadius;
  uniform float u_whiteHole;     // the share of the shadow the light of a white hole's surface fills (0 = a black hole's black shadow)
  uniform vec3 u_whiteColor;     // that light's colour
  uniform float u_dustShockNow;       // brightness of the dust where the matter front strikes it
  uniform float u_dustDrift;       // CSS pixels per second the dust drifts on its own
  uniform sampler2D u_title;     // white alpha mask of the title
  uniform vec2 u_titleCenter;
  uniform vec2 u_titleHalfSize;
  uniform float u_titleAlpha;
  uniform float u_titleReveal;   // 1: lit by the light front; 0: shown whole
  uniform float u_titleDissolve; // 0..1 crumbling progress
  uniform float u_titleFall;     // 0..1 how far the title has been drawn towards the hole, already eased
  uniform float u_titlePull;     // the black hole's gravity relative to its default; negative pushes the dust away
  uniform float u_titleSwirl;    // radians the falling dust turns around the hole, from the orbital force
  uniform float u_titleReach;    // reach of gravity; dust beyond it falls late and slowly
  uniform float u_titleCapture;  // radius of no return; dust inside it is gone
  uniform float u_titleScale;    // slow push-in of the camera over the title's life
  uniform float u_titleGrain;    // 1 = every speck falls on its own, 0 = the letters fall as one image
  uniform float u_titleBurn;     // 0..1 progress of the title burning away from its ends
  uniform float u_titleWinkRest; // the rest of the fall past a speck's wink, 1 - Wink

  uniform vec3 u_colorFlash;     // the star, the glare and the white-hot core
  uniform vec3 u_colorLight;     // the light front and the flash it leaves on the title
  uniform vec3 u_colorDust;      // dust glowing after the front has passed
  uniform vec3 u_colorTitle;     // the lit letters
  uniform vec3 u_colorEmber;     // the cooling core, falling and burning title dust
  // A blur spreads the letters' light thin; this brings the glow back to visible. A number that only scales a knob is
  // its unit: Title Halo's here, Dust Pull's below
  const float TITLE_HALO_GAIN = 1.5;
  // Dust Pull is the distance a letter standing that far from the hole would be drawn; this turns
  // it into the pull that draws the whole title in
  const float TITLE_FALL_GAIN = 2.5;
`

export const DUST_GLSL = `  // Soft clouds with curled edges. The noise is read through a second, slower noise that bends its
  // coordinates, which hides the grid it is built on and pulls the clouds into wisps; a fine layer
  // on top gives them grain. Layers, fineness, roughness and the curl are u_dustNoise, u_dustWarp and
  // u_dustWarpScale
  float dust (vec2 cssPx) {
    vec2 p = cssPx / max(u_dustScale, 1.0);
    float curlScale = max(u_dustWarpScale, 0.01);
    p += u_dustWarp * (vec2(valueNoise(p * curlScale + 3.1), valueNoise(p * curlScale + 17.4)) - 0.5);
    mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
    float n = 0.0;
    float amplitude = 0.5;
    float total = 0.0;
    for (int i = 0; i < 6; i++) {
      float share = clamp(u_dustNoise_layers - float(i), 0.0, 1.0);
      if (share <= 0.0) break;
      n += share * amplitude * valueNoise(p);
      total += share * amplitude;
      p = turn * p * u_dustNoise_finer + 11.7;
      amplitude *= u_dustNoise_fainter;
    }
    // Renormalized to the spread of three halving layers, 0..0.875 around 0.44, whatever the count. The threshold
    // slides where the clouds start, from haze everywhere to a few thin wisps
    n *= 0.875 / total;
    float edge = mix(0.2, 0.62, min(u_dustThreshold, 0.99));
    float cloud = smoothstep(edge, edge + u_dustCloud_edge, n);
    return cloud * (1.0 - u_dustCloud_contrast + u_dustCloud_contrast * cloud) * (1.0 - u_dustCloud_grain + u_dustCloud_grain * valueNoise(p * u_dustCloud_grainSize));
  }

  // Where the matter front stood "late" seconds of the clock before the frame's, device pixels from the blast: matterAgo
  // of blast.ts, its twin
  float matterAgo (float late) {
    float gone = 1.0 - late / u_matterRun_since;
    return gone > 0.0 ? u_matterRun_left + (u_waveRadius - u_matterRun_left) * pow(gone, u_matterRun_power) : u_matterRun_stood;
  }

  // The share of the dust sourceDist from the blast the matter front has left: all of it ahead of the front, behind it
  // what Matter Clears Dust spares, the change spread over the front's width
  float dustLeft (float sourceDist) {
    return mix(1.0, smoothstep(u_waveRadius - u_waveWidth, u_waveRadius + u_waveWidth, sourceDist), u_dustSweep);
  }

  // Light of the struck dust, per unit of cloud sourceDist from the blast: shock, the flare's strength there (Matter
  // Lights Dust), at Flare Place of the front's widths outside its middle, thinned by Flare Sharpness, on the dust the
  // front has left: what it has wiped out gives no light, as no echo
  float struckDust (float sourceDist, float shock) {
    if (shock <= 0.0) return 0.0;
    float rim = (sourceDist - u_waveRadius) / u_waveWidth - u_dustFlare_offset;
    return shock * exp2(u_dustFlare_thin * rim * rim) * dustLeft(sourceDist);
  }`

// A white hole's surface in the main hole's shadow (White Hole, White Color): light where the main shadow is seen (1 -
// besideHole) and the second's does not hide it (besideCompanion), the Horizon Grid's lines dark across it (gridShade).
// It stands at the hole, so its light is stretched as the grid's: by the growth's stretch from its hole beside the
// camera's climb, or the climb alone (climbed). BODIES_MAIN of composite_bodies.ts adds it where the shadow is drawn
export const WHITE_HOLE_GLSL = `  vec3 whiteHoleLight (float besideHole, float besideCompanion, float gridShade, float climbed) {
    float whiteShare = u_whiteHole * (1.0 - besideHole) * besideCompanion;
    return screenLight(u_whiteColor * whiteShare * (1.0 - gridShade)) *
      (u_holeStretch_main != 0.0 ? shiftLight(u_cameraClimb + seenTone + u_holeStretch_main, u_particleBeam) : climbed);
  }`

export const TITLE_GLSL = `  // The title mask at a point of the title's own box, -1..1 on both axes; empty outside it
  float titleMask (vec2 local) {
    if (abs(local.x) > 1.0 || abs(local.y) > 1.0) return 0.0;
    return texture2D(u_title, local * 0.5 + 0.5).r;
  }

  // The letters' glow, blurred into the sprite when drawn; faded at the box's edge so a wide glow is never cut off
  float titleGlow (vec2 local) {
    vec2 edge = smoothstep(vec2(1.0), vec2(0.85), abs(local));
    return texture2D(u_title, clamp(local, -1.0, 1.0) * 0.5 + 0.5).g * edge.x * edge.y;
  }

  // Where on the title a screen point reads from as the title falls into the hole. The pull is stronger near the hole,
  // so the near end of the words goes first, drawn out while the far end stands; the orbital force winds the inner part
  // further round than the outer
  vec2 titleSource (vec2 fromHole, float holeDist, float fall) {
    float reach = TITLE_FALL_GAIN * u_titleDrift * u_pixelRatio * u_titlePull * fall;
    // Tidal Stretch: at 1 and below the whole title slides the same distance; higher, the near end goes sooner, drawn
    // out while the far end stands
    float tidal = max(u_titleTidal, 1.0);
    float pulled = pow(holeDist, tidal) + sign(reach) * pow(abs(reach), tidal);
    float stretch = pow(max(pulled, 0.0), 1.0 / tidal) / holeDist;
    float turn = u_titleSwirl * fall * mix(1.0, clamp(u_titleWind_radius * u_resolution.y / holeDist, u_titleWind_least, u_titleWind_most), u_titleSpiral);
    float c = cos(turn);
    float s = sin(turn);
    return u_hole + vec2(c * fromHole.x - s * fromHole.y, s * fromHole.x + c * fromHole.y) * stretch;
  }`

/** How near the ray of a place "offset" pixels from the blast passes its middle, in pixels at its depth: the matter front is a ball,
 *  seen by the near camera where a ray grazes it, wider than its radius is on the picture. |m x (m + o)| / |m + o| with the m x o
 *  written out, m the middle and o the offset, which costs the pass nothing while no front is out */
export const FRONT_MISS_GLSL = `  float frontMiss (vec2 offset) {
    float along = dot(u_frontSight_centre, offset);
    vec2 at = u_frontSight_centre + offset;
    return sqrt(max(dot(offset, offset) * u_frontSight_away2 - along * along, 0.0) / (dot(at, at) + u_frontSight_focal2));
  }`

// main: where the bent ray comes from, measured from the blast, and the matter front's refraction
export const BLAST_FRONT_MAIN = `    // Where the bent ray comes from, measured from the explosion
    vec2 sourceOffset = samplePx - u_center;
    float sourceDist = length(sourceOffset);

    // The dust is read before the matter front bends the view, so the front does not smear it
    vec2 dustPx = samplePx / u_pixelRatio;

    if (u_waveStrength > 0.0) {
      float front = (frontMiss(sourceOffset) - u_waveRadius) / u_waveWidth;
      vec2 refracted = sourceOffset / max(sourceDist, 0.0001) * u_waveStrength * front * exp(-front * front);
      waveMoved -= refracted;
      samplePx -= refracted;
    }`

// main: the title's light, its look made light (screenLight), which composite_shader.ts takes bluer by the camera's
// climb (emitted, climbed)
export const TITLE_MAIN = `    // The title is a cloud of dust shaped like the words, behind the black hole, so it is read through
    // the same bent rays as the stars. It stays dark until the light front reaches it, flashes as the
    // front passes, cools to a warm glow, then crumbles and drifts towards the hole
    if (u_titleAlpha > 0.0) {
      vec2 titleSpan = u_titleHalfSize * u_titleScale;
      vec2 local = (samplePx - u_titleCenter) / titleSpan;
      float keep = 1.0;
      // How far into its fall this part of the title is; heats and then reddens it
      float infall = 0.0;
      float trail = 0.0;
      // Each grain of dust is a cell of a few CSS pixels with its own speed and lifetime
      vec2 grainCell = floor(cssPx * u_titleSpeck_specks);
      if (u_titleDissolve > 0.0) {
        // The hole's gravity sets how far the letters are drawn (away when negative), the orbital force winds them
        // round it, what lies beyond gravity's reach goes last and barely moves, what crosses the radius of no return
        // is gone
        vec2 fromHole = samplePx - u_hole;
        float holeDist = max(length(fromHole), 1.0);
        float beyondReach = u_titleReach > 0.0 ? smoothstep(u_titleReach, u_titleFallShape_reachFade * u_titleReach, holeDist) : 1.0;
        // Each speck has its own speed; neighbours share a current, so they travel in streams
        float current = clamp((valueNoise(cssPx * u_titleSpeck_currents + 41.0) - 0.5) * u_titleFallShape_contrast + 0.5, 0.0, 1.0);
        float speed = mix(0.5, mix(hash12(grainCell + 41.0), current, u_titleStream), u_titleGrain);
        float fall = u_titleFall * max(1.0 + 2.0 * u_titleSpread * (speed - 0.5), 0.0) * mix(1.0, u_titleSpeck_beyond, beyondReach);
        local = (titleSource(fromHole, holeDist, fall) - u_titleCenter) / titleSpan;
        // Past places of the letters still show, fainter, so the motion reads as a streak: each copy lags the one
        // before by a share of the fall and is fainter, none past the last
        for (int i = 1; i <= 8; i++) {
          if (float(i) > u_titleTrailShape_copies) break;
          float lag = max(1.0 - u_titleTrailShape_lag * float(i), 0.0);
          trail += u_titleTrailShape_share * (u_titleTrailShape_copies + 1.0 - float(i)) * titleMask((titleSource(fromHole, holeDist, fall * lag) - u_titleCenter) / titleSpan);
        }
        trail *= u_titleTrail * min(4.0 * u_titleFall, 1.0);
        // Each speck winks out at its own moment, the ones nearest the hole first; without grain the
        // letters stay whole until the hole has them
        float nearness = clamp(holeDist / (u_titleFallShape_order * u_resolution.y), 0.0, 1.0);
        float lifetime = mix(1.0, mix(hash12(grainCell + 73.0), nearness, u_titleOrder), u_titleGrain);
        keep = smoothstep(u_titleDissolve - u_titleSpeck_wink, u_titleDissolve, lifetime * u_titleWinkRest);
        if (u_titleCapture > 0.0) keep *= smoothstep(u_titleCapture, u_titleCapture * u_titleFallShape_captureEdge + 1.0, holeDist);
        infall = min(fall, 1.0);
      }
      if ((abs(local.x) <= 1.0 && abs(local.y) <= 1.0) || trail > 0.0) {
        // Lens fringe on the title: red is read a little closer to its centre, blue further out; held at the title's
        // half width, where red is read at the centre: wider would turn red's copy over
        float fringe = min(u_titleFringe * u_pixelRatio / max(u_titleHalfSize.x, 1.0), 1.0);
        vec3 mask = max(vec3(titleMask(local * (1.0 - fringe)), titleMask(local), titleMask(local * (1.0 + fringe))), vec3(trail));
        float grain = u_titleDustShape_clumps * valueNoise(cssPx / u_titleDustShape_size) + u_titleDustShape_rest * hash12(grainCell + 7.0);
        // Fire eats the letters from the ends of the title inwards along a ragged edge, which glows
        float burnRim = 0.0;
        if (u_titleBurn > 0.0) {
          float fuel = mix(u_titleBurnEdge_large * valueNoise(cssPx / u_titleBurnShape_grain) + u_titleBurnEdge_rest * valueNoise(cssPx / u_titleBurnShape_fine), 1.0 - abs(local.x), u_titleBurnShape_ends);
          // Burn's unit: at 1 the front stands past the fuel's top, so the title burns away whole
          float burnt = u_titleBurn * 1.15;
          keep *= smoothstep(burnt - u_titleBurnEdge_soft, burnt, fuel);
          burnRim = 1.0 - smoothstep(burnt, burnt + max(u_titleBurnRimWidth, 0.001), fuel);
        }
        vec3 density = mask * keep * mix(1.0, smoothstep(u_titleDustCut_low, u_titleDustCut_high, grain), u_titleDust);
        // Glow around the letters, drawn out sideways like the flare of an anamorphic lens
        float halo = u_titleHalo > 0.0 ? TITLE_HALO_GAIN * titleGlow(local) * u_titleHalo * (1.0 - u_titleDissolve) : 0.0;
        float arrived = smoothstep(-u_lightWidth, u_lightWidth, u_lightRadius - sourceDist);
        float shown = mix(1.0, arrived, u_titleReveal);
        float flash = lit >= 0.0 ? u_titleReveal * exp(-lit / max(u_titleCooling, 0.003)) : 0.0;
        // Dust falling into the hole reddens and dims as the collapsing core did: its colour, having no heat, turns
        // toward the ember's as a shift redder (shiftTint). It heats up first, brightest mid-fall
        vec3 warm = shiftTint(u_colorTitle, -u_titleRedshift * infall, u_colorEmber, u_colorEmber) * (1.0 - 0.5 * u_titleRedshift * infall) *
          (1.0 + u_titleHeat * infall * (1.0 - infall));
        vec3 light = warm * u_titleGlow * shown + u_colorLight * u_titleFlash * flash;
        light = mix(light, u_colorEmber * u_titleBurnShape_rim, burnRim);
        emitted += screenLight(u_titleAlpha * (density + halo * (1.0 - u_titleBurn)) * light);
      }
    }`

// main: the light front on the dust, its echo and the collapsing core, each made light (screenLight) into emitted,
// which composite_shader.ts takes bluer by the camera's climb (climbed)
export const BLAST_ECHO_MAIN = `    // Light is invisible in empty space: the front shows where it strikes dust, and the dust
    // keeps glowing for a moment after it passes (the light echo). Where the dust is and how long ago its light shows
    // it lit: on the lensed sky at its distance from the blast, or, in the variant that draws the echo (BLAST_ECHO), at
    // the grain of the sheet the pixel's ray meets (echoGrain round one hole, echoPairGrain round two, blast_echo.ts),
    // its distance from the blast and tau, its light's delay against the blast's own, which holds that distance. The
    // light front is seen at the grain while its radius is tau, and the matter front there where it stood when the grain's
    // light left, the rest of the delay ago (matterAgo), so it strikes the grain once it had run the grain's distance
    // then; the light reaching the grain is the blast's as far out as it stands, however late the camera sees it
    float lightDist = sourceDist;
    float matterDist = sourceDist;
    float grainDist = sourceDist;
    // the distance the echo's fades take: the grain's where the blast's light lit it
    float fadeDist = sourceDist;
    float dustLit = lit;
    vec2 grainAt = dustPx;
    vec2 grainWay = sourceOffset / max(sourceDist, 0.0001);
    bool grainSeen = true;
    float frontAt = u_lightPowerNow;
    float echoAt = u_echoPowerNow;
    float shockAt = u_dustShockNow;
#ifdef BLAST_ECHO
    {
      vec3 grain;
      if (u_echoPair_on > 0.0) {
        // Round a pair: the camera's ray through this pixel, followed through both holes' field (in ECHO_MOVING, the
        // variant of a pair that moves or spins, through the pair where it stands at each moment of the ray); on the
        // picture the grain is where a straight view shows its place, pushed out from the blast
        vec3 place;
#ifdef ECHO_MOVING
        grain = echoMovingFinish(cameraRay(frag), echoMarched, place);
#else
        grain = echoPairGrain(cameraRay(frag), place);
#endif
        grainAt = u_skyLens_centre + u_skyLens_focal * place.xy / max(place.z, 0.0001);
        vec2 out_ = grainAt - u_center / u_pixelRatio;
        grainWay = out_ / max(length(out_), 0.0001);
      } else {
        // The pixel's slope off the blast's direction, the main hole's (the blast stands there); focalPx brings the
        // grain's units in as pixels on that plane, and on the picture the grain is where the plane square to the
        // blast's direction shows its place
        float focalPx = u_skyLens_focal * u_pixelRatio;
        float slope = length(offset) / focalPx;
        vec2 side = offset / max(length(offset), 0.0001);
        vec2 across;
#ifdef SPUN
        if (u_spin_a > 0.0 && u_echo_traced > 0.0) {
          // A spinning hole: the pixel's ray is Kerr's (echoKerrGrain) from the lens's camera, chi from the spin axis's
          // right toward its up as the lens measures it, and the grain's place across the line of sight is turned back
          // to the picture (y down)
          vec2 axis = vec2(cos(u_spin_turn), sin(u_spin_turn));
          vec2 chi = spinAngle(side, axis);
          vec2 bent;
          vec3 kerr = echoKerrGrain(slopeAngle(slope), chi, vec4(u_spin_a, u_spin_cos, u_spin_sin, u_echo_camera), u_echo_depth, bent);
          vec3 straight = echoGrain(slope, u_echo_camera, u_echo_depth, 0.0);
          grain = kerr.y < 0.0 ? kerr : mix(straight, kerr, u_echo_traced);
          across = mix(side * straight.x, vec2(bent.x * axis.x - bent.y * axis.y, -(bent.x * axis.y + bent.y * axis.x)), u_echo_traced);
        } else
#endif
        {
          grain = echoGrain(slope, u_echo_camera, u_echo_depth, u_echo_traced);
          across = side * grain.x;
        }
        grainAt = (u_hole + across * focalPx * u_echo_camera) / u_pixelRatio;
        grainWay = across / max(length(across), 0.0001);
      }
      grainSeen = grain.y >= 0.0;
      grainDist = grain.y * u_echo_unit;
      lightDist = grain.z * u_echo_unit;
      matterDist = grainDist + u_waveRadius - (u_lightSpeed > 0.0 ? matterAgo((lightDist - grainDist) / u_lightSpeed) : u_waveRadius);
      dustLit = u_lightSpeed > 0.0 ? (u_lightRadius - lightDist) / u_lightSpeed : -1.0;
      // While the camera moves with the growth, the dust carried with it was lit nearer the blast (farther while space
      // shrinks), where its comoving line stood when the blast's light passed it (echoLit), the scene's run since then
      // dustLit seconds; only while the echo's rays are the comoving camera's and the line's numbers (u_echoGrowth) are
      // laid
      fadeDist = grainDist;
      if (u_traceGrowth_growth != 0.0 && u_echo_traced > 0.0 && grainSeen && dustLit > 0.0 && u_echo_unit > 0.0)
        fadeDist = echoLit(grain.y, dustLit * u_lightSpeed / u_echo_unit, u_echo_camera, u_traceGrowth_growth) * u_echo_unit;
      frontAt = u_echoLight_front * exp(-fadeDist * u_echoLight_frontFade);
      echoAt = u_echoLight_echo * exp(-fadeDist * u_echoLight_echoFade);
      shockAt = u_echoShock_full * max(1.0 - grainDist / u_echoShock_reach, 0.0);
    }
#endif
    float shell = (lightDist - u_lightRadius) / u_lightWidth;
    float front = frontAt > 0.0 && grainSeen ? exp(-shell * shell) : 0.0;
    // Light lights the dust; the ejected matter, following more slowly, sweeps it away. Part of the dust's glow stays
    // until the matter front reaches it, and that front, the one the particles are born behind, lights the dust it
    // strikes
    float left = dustLeft(matterDist);
    float struck = grainSeen ? struckDust(matterDist, shockAt) : 0.0;
    // The echo is over once the dust that holds its light longest has let go; Echo Decay, seconds
    float echoDecay = max(u_echoDecay, 0.01);
    bool echoing = grainSeen && echoAt > 0.0 && dustLit >= 0.0 && left > 0.001 &&
      (u_echoFloor > 0.0 || exp(-dustLit / (u_echoShape_longest * echoDecay)) > 0.001);
    if (front > 0.001 || echoing || struck > 0.001) {
      vec2 dustAt = grainAt + u_dustDrift * u_time * u_dustMotion_way;
      if (dustLit > 0.0) dustAt -= grainWay * u_dustBlow * (1.0 - exp2(dustLit * u_dustMotion_ease));
      float cloud = dust(dustAt);
      float density = cloud * left;
      emitted += screenLight(u_colorLight * frontAt * front * (1.0 - u_lightDustContrast + u_lightDustContrast * density));
      // The glow swells rather than switching on, then settles: thin haze lets go of the flash quickly, thick cloud
      // holds it, and the floor's share stays lit
      float fresh = 0.0;
      float glow = 0.0;
      if (echoAt > 0.0 && dustLit >= 0.0) {
        float swell = 1.0 - exp(-dustLit / (u_echoSwell_share * echoDecay + u_echoSwell_least));
        fresh = swell * exp(-dustLit / (echoDecay * mix(u_echoShape_thin, u_echoShape_thick, density)));
        glow = mix(fresh, swell, u_echoFloor);
      }
      // Dust the front has just struck still shines with the front's colour and cools to its own
      vec3 echoColor = mix(u_colorDust, u_colorLight, pow(fresh, max(u_echoTintEase, 0.01)));
      emitted += screenLight(echoColor * echoAt * glow * density / (1.0 + fadeDist / (u_echoShape_reach * u_resolution.x)));
      emitted += screenLight(mix(u_colorDust, u_colorLight, u_dustFlare_tint) * struck * cloud);
    }
    if (u_remnantGlow > 0.0) {
      // White-hot, then the ember colour, then the same colour deep and dark: colours with no heat, turned
      // as a shift redder (shiftTint) as its redshift grows
      vec3 ember = mix(u_colorEmber, u_colorFlash, u_remnantShape_white);
      vec3 remnantColor = shiftTint(u_colorFlash, -smoothstep(0.0, u_remnantShape_emberAt, u_remnantRedshift), ember, ember);
      vec3 deep = u_remnantShape_deep * u_colorEmber * u_colorEmber;
      remnantColor = shiftTint(remnantColor, -smoothstep(u_remnantShape_emberAt, 1.0, u_remnantRedshift), deep, deep);
      emitted += screenLight(remnantColor * u_remnantGlow * (1.0 - u_remnantShape_dim * u_remnantRedshift) * exp(-(centerDist * centerDist) / (2.0 * u_remnantRadius * u_remnantRadius)));
    }`

// main: the progenitor and the glare, bluer by the camera's climb (climbed) as all it sees
export const BLAST_GLARE_MAIN = `    // Light from the source itself reaches the camera directly: the progenitor and the blast glare
    if (u_starGlow > 0.0) {
      color += screenLight(u_colorFlash * u_starGlow * exp(-(centerDist * centerDist) / (2.0 * u_starRadius * u_starRadius))) * climbed;
    }
    if (u_sourcePower > 0.0) {
      float glare = u_glareRadius * u_glareRadius / (u_glareRadius * u_glareRadius + centerDist * centerDist);
      color += screenLight(u_colorFlash * u_sourcePower * glare) * (u_exposure * climbed);
    }
    // The star the blast leaves, as bright as it lights the dust, through the sky's telescope. starOwn is set even: the
    // sky's stars, drawn before it, leave theirs in it
    if (u_remnantGlow > 0.0 && u_dustCore > 0.0) {
      frameAt = (screen - 0.5 * u_resolution) / u_pixelRatio;
      starOwn = vec3(0.5);
      vec3 tint = screenLight(mix(u_colorEmber, u_colorFlash, u_remnantShape_white));
      color += telescopeStar((frag - u_center) * (u_cameraZoom / u_pixelRatio), tint, 60000.0 * u_dustCore * u_remnantGlow) * (u_exposure * climbed);
    }`
