// The composite pass's show: the blast (its dust, its matter front, the light's echo, the core's ember, the
// glare) and the title made of dust. composite_shader.ts joins these into the pass's fragment shader, each
// where its name stands there; a slice is the text as it is handed to the driver, so it begins and ends
// with no line of its own

export const DUST_GLSL = `  // Soft clouds with curled edges. The noise is read through a second, slower noise that bends its
  // coordinates, which hides the grid it is built on and pulls the clouds into wisps; a fine layer
  // on top gives them grain. Layers, fineness, roughness and the curl are u_dustNoise and u_dustWarp
  float dust (vec2 cssPx) {
    vec2 p = cssPx / u_dustScale;
    p += u_dustWarp.x * (vec2(valueNoise(p * u_dustWarp.y + 3.1), valueNoise(p * u_dustWarp.y + 17.4)) - 0.5);
    mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
    float n = 0.0;
    float amplitude = 0.5;
    float total = 0.0;
    for (int i = 0; i < 6; i++) {
      float share = clamp(u_dustNoise.x - float(i), 0.0, 1.0);
      if (share <= 0.0) break;
      n += share * amplitude * valueNoise(p);
      total += share * amplitude;
      p = turn * p * u_dustNoise.y + 11.7;
      amplitude *= u_dustNoise.z;
    }
    // Spread as three layers halving spread it, 0..0.875 around 0.44, whatever the layers. The threshold
    // slides the level the clouds start at, from haze everywhere to a few thin wisps
    n *= 0.875 / total;
    float edge = mix(0.2, 0.62, u_dustThreshold);
    float cloud = smoothstep(edge, edge + u_dustCloud.x, n);
    return cloud * (1.0 - u_dustCloud.y + u_dustCloud.y * cloud) * (1.0 - u_dustCloud.z + u_dustCloud.z * valueNoise(p * u_dustCloud.w));
  }`

export const TITLE_GLSL = `  // The title mask at a point of the title's own box, -1..1 on both axes; empty outside it
  float titleMask (vec2 local) {
    if (abs(local.x) > 1.0 || abs(local.y) > 1.0) return 0.0;
    return texture2D(u_title, local * 0.5 + 0.5).r;
  }

  // The glow around the letters, blurred into the sprite when it was drawn; fades out at the box's
  // edge so a wide glow is never cut off
  float titleGlow (vec2 local) {
    vec2 edge = smoothstep(vec2(1.0), vec2(0.85), abs(local));
    return texture2D(u_title, clamp(local, -1.0, 1.0) * 0.5 + 0.5).g * edge.x * edge.y;
  }

  // Where on the title a point of the screen reads from while the title falls into the black hole.
  // The pull is strong close to the hole and weak far from it, so the near end of the words goes
  // first and is drawn out towards the hole while the far end still stands; the orbital force winds
  // the inner part further round than the outer
  vec2 titleSource (vec2 fromHole, float holeDist, float fall) {
    float reach = TITLE_FALL_GAIN * u_titleDrift * u_titlePull * fall;
    // u_titleTidal is how much sooner the near end goes: 1 slides the whole title the same distance,
    // higher values leave the far end standing while the near end is already drawn out
    float pulled = pow(holeDist, u_titleTidal) + sign(reach) * pow(abs(reach), u_titleTidal);
    float stretch = pow(max(pulled, 0.0), 1.0 / u_titleTidal) / holeDist;
    float turn = u_titleSwirl * fall * mix(1.0, clamp(u_titleWind.x * u_resolution.y / holeDist, u_titleWind.y, u_titleWind.z), u_titleSpiral);
    float c = cos(turn);
    float s = sin(turn);
    return u_hole + vec2(c * fromHole.x - s * fromHole.y, s * fromHole.x + c * fromHole.y) * stretch;
  }`

// main: where the bent ray comes from, measured from the blast, and the matter front's refraction
export const BLAST_FRONT_MAIN = `    // Where the bent ray comes from, measured from the explosion
    vec2 sourceOffset = samplePx - u_center;
    float sourceDist = length(sourceOffset);

    // The dust is read before the matter front bends the view, so the front does not smear it
    vec2 dustPx = samplePx / u_pixelRatio;

    // The matter front refracts what lies under it
    if (u_waveStrength > 0.0) {
      float front = (sourceDist - u_waveRadius) / u_waveWidth;
      vec2 refracted = sourceOffset / max(sourceDist, 0.0001) * u_waveStrength * front * exp(-front * front);
      waveMoved -= refracted;
      samplePx -= refracted;
    }`

// main: the title's light
export const TITLE_MAIN = `    // The title is a cloud of dust shaped like the words, behind the black hole, so it is read through
    // the same bent rays as the stars. It stays dark until the light front reaches it, flashes as the
    // front passes, cools to a warm glow, then crumbles and drifts towards the hole
    if (u_titleAlpha > 0.0) {
      vec2 titleSpan = u_titleHalfSize * u_titleScale;
      vec2 local = (samplePx - u_titleCenter) / titleSpan;
      float keep = 1.0;
      // How far into its fall this part of the title is; heats and then reddens it
      float infall = 0.0;
      // The streak the moving letters leave behind them
      float trail = 0.0;
      // Each grain of dust is a cell of a few CSS pixels with its own speed and lifetime
      vec2 grainCell = floor(cssPx * u_titleSpeck.x);
      if (u_titleDissolve > 0.0) {
        // The title obeys the black hole it falls into. Its gravity sets how far the letters are
        // drawn (and pushes them away when negative), the orbital force winds them around the hole,
        // what lies beyond the reach of gravity goes last and barely moves, and what crosses the
        // radius of no return is gone
        vec2 fromHole = samplePx - u_hole;
        float holeDist = max(length(fromHole), 1.0);
        float beyondReach = u_titleReach > 0.0 ? smoothstep(u_titleReach, u_titleFallShape.w * u_titleReach, holeDist) : 1.0;
        // Every speck has its own speed, and neighbours share a current, so the specks travel in
        // streams rather than each on its own
        float current = clamp((valueNoise(cssPx * u_titleSpeck.y + 41.0) - 0.5) * u_titleFallShape.x + 0.5, 0.0, 1.0);
        float speed = mix(0.5, mix(hash12(grainCell + 41.0), current, u_titleStream), u_titleGrain);
        float fall = u_titleFall * max(1.0 + 2.0 * u_titleSpread * (speed - 0.5), 0.0) * mix(1.0, u_titleSpeck.z, beyondReach);
        local = (titleSource(fromHole, holeDist, fall) - u_titleCenter) / titleSpan;
        // Where the letters were a moment ago still shows, fainter, so their motion reads as a streak
        // Each copy lags the one before by a share of the fall and is fainter, down to none past the last
        for (int i = 1; i <= 8; i++) {
          if (float(i) > u_titleTrailShape.x) break;
          float lag = max(1.0 - u_titleTrailShape.y * float(i), 0.0);
          trail += u_titleTrailShape.z * (u_titleTrailShape.x + 1.0 - float(i)) * titleMask((titleSource(fromHole, holeDist, fall * lag) - u_titleCenter) / titleSpan);
        }
        trail *= u_titleTrail * min(4.0 * u_titleFall, 1.0);
        // Each speck winks out at its own moment, the ones nearest the hole first; without grain the
        // letters stay whole until the hole has them
        float nearness = clamp(holeDist / (u_titleFallShape.y * u_resolution.y), 0.0, 1.0);
        float lifetime = mix(1.0, mix(hash12(grainCell + 73.0), nearness, u_titleOrder), u_titleGrain);
        keep = smoothstep(u_titleDissolve - u_titleSpeck.w, u_titleDissolve, lifetime * u_titleWinkRest);
        if (u_titleCapture > 0.0) keep *= smoothstep(u_titleCapture, u_titleCapture * u_titleFallShape.z + 1.0, holeDist);
        infall = min(fall, 1.0);
      }
      if ((abs(local.x) <= 1.0 && abs(local.y) <= 1.0) || trail > 0.0) {
        // A lens splits colours towards the edge of the frame: red is read a little closer to the
        // title's centre and blue a little further out
        float fringe = u_titleFringe / max(u_titleHalfSize.x, 1.0);
        vec3 mask = max(vec3(titleMask(local * (1.0 - fringe)), titleMask(local), titleMask(local * (1.0 + fringe))), vec3(trail));
        float grain = u_titleDustShape.y * valueNoise(cssPx / u_titleDustShape.x) + u_titleDustShape.z * hash12(grainCell + 7.0);
        // Fire eats the letters from the ends of the title inwards along a ragged edge, which glows
        float burnRim = 0.0;
        if (u_titleBurn > 0.0) {
          float fuel = mix(u_titleBurnEdge.x * valueNoise(cssPx / u_titleBurnShape.x) + u_titleBurnEdge.y * valueNoise(cssPx / u_titleBurnShape.y), 1.0 - abs(local.x), u_titleBurnShape.z);
          float burnt = u_titleBurn * 1.15;
          keep *= smoothstep(burnt - u_titleBurnEdge.z, burnt, fuel);
          burnRim = 1.0 - smoothstep(burnt, burnt + u_titleBurnRimWidth, fuel);
        }
        vec3 density = mask * keep * mix(1.0, smoothstep(u_titleDustCut.x, u_titleDustCut.y, grain), u_titleDust);
        // Glow around the letters, drawn out sideways like the flare of an anamorphic lens
        float halo = u_titleHalo > 0.0 ? TITLE_HALO_GAIN * titleGlow(local) * u_titleHalo * (1.0 - u_titleDissolve) : 0.0;
        // The front arrives over its own width rather than as a hard edge
        float arrived = smoothstep(-u_lightWidth, u_lightWidth, u_lightRadius - sourceDist);
        float shown = mix(1.0, arrived, u_titleReveal);
        float flash = lit >= 0.0 ? u_titleReveal * exp(-lit / u_titleCooling) : 0.0;
        // Dust falling into the hole reddens and dims, as the collapsing core did
        // On the way it heats up first, brightest in the middle of its fall
        vec3 warm = mix(u_colorTitle, u_colorEmber, u_titleRedshift * infall) * (1.0 - 0.5 * u_titleRedshift * infall) *
          (1.0 + u_titleHeat * infall * (1.0 - infall));
        vec3 light = warm * u_titleGlow * shown + u_colorLight * u_titleFlash * flash;
        light = mix(light, u_colorEmber * u_titleBurnShape.w, burnRim);
        emitted += u_titleAlpha * (density + halo * (1.0 - u_titleBurn)) * light;
      }
    }`

// main: the light front on the dust, its echo and the collapsing core
export const BLAST_ECHO_MAIN = `    // Light is invisible in empty space: the front shows where it strikes dust, and the dust
    // keeps glowing for a moment after it passes (the light echo)
    float shell = (sourceDist - u_lightRadius) / u_lightWidth;
    float front = u_lightPower > 0.0 ? exp(-shell * shell) : 0.0;
    // Light lights the dust and the ejected matter, which follows more slowly, sweeps it away. The
    // dust does not fade out where it stands: part of its glow stays until the matter front reaches
    // it, and that front, the same one the particles are born behind, lights the dust it strikes
    float swept = mix(1.0, smoothstep(u_waveRadius - u_waveWidth, u_waveRadius + u_waveWidth, sourceDist), u_dustSweep);
    float rim = (sourceDist - u_waveRadius) / u_waveWidth - u_dustFlare.x;
    float shock = u_dustShock > 0.0 ? u_dustShock * exp2(u_dustFlare.y * rim * rim) : 0.0;
    // The echo is over once the dust that holds its light longest has let go of it
    bool echoing = u_echoPower > 0.0 && lit >= 0.0 && swept > 0.001 &&
      (u_echoFloor > 0.0 || exp(-lit / (u_echoShape.z * u_echoDecay)) > 0.001);
    if (front > 0.001 || echoing || shock > 0.001) {
      // The dust is never still: it drifts slowly all the time, and the blast pushes it outward once
      // the front has passed, quickly at first and then easing off
      vec2 dustAt = dustPx + u_dustDrift * u_time * u_dustMotion.xy;
      if (lit > 0.0) dustAt -= sourceOffset / max(sourceDist, 0.0001) * u_dustBlow * (1.0 - exp2(lit * u_dustMotion.z));
      float cloud = dust(dustAt);
      float density = cloud * swept;
      emitted += u_colorLight * u_lightPower * front * (1.0 - u_lightDustContrast + u_lightDustContrast * density);
      // The glow swells over a moment instead of switching on, then settles: thin haze lets go of
      // the flash quickly while thick cloud holds it, and what is left stays lit
      float fresh = 0.0;
      float glow = 0.0;
      if (u_echoPower > 0.0 && lit >= 0.0) {
        float swell = 1.0 - exp(-lit / (u_echoSwell.x * u_echoDecay + u_echoSwell.y));
        fresh = swell * exp(-lit / (u_echoDecay * mix(u_echoShape.x, u_echoShape.y, density)));
        glow = mix(fresh, swell, u_echoFloor);
      }
      // Dust the front has just struck still shines with the front's colour and cools to its own
      vec3 echoColor = mix(u_colorDust, u_colorLight, pow(fresh, u_echoTintEase));
      emitted += echoColor * u_echoPower * glow * density / (1.0 + sourceDist / (u_echoShape.w * u_resolution.x));
      emitted += mix(u_colorDust, u_colorLight, u_dustFlare.z) * shock * cloud;
    }
    if (u_remnantGlow > 0.0) {
      // White-hot, then the ember colour, then the same colour deep and dark
      vec3 remnantColor = mix(mix(u_colorFlash, mix(u_colorEmber, u_colorFlash, u_remnantShape.y), smoothstep(0.0, u_remnantShape.x, u_remnantRedshift)),
        u_remnantShape.z * u_colorEmber * u_colorEmber, smoothstep(u_remnantShape.x, 1.0, u_remnantRedshift));
      emitted += remnantColor * u_remnantGlow * (1.0 - u_remnantShape.w * u_remnantRedshift) * exp(-(centerDist * centerDist) / (2.0 * u_remnantRadius * u_remnantRadius));
    }`

// main: the progenitor and the blast's glare, straight to the camera
export const BLAST_GLARE_MAIN = `    // Light from the source itself reaches the camera directly: the progenitor and the blast glare
    if (u_starGlow > 0.0) {
      color += u_colorFlash * u_starGlow * exp(-(centerDist * centerDist) / (2.0 * u_starRadius * u_starRadius));
    }
    if (u_sourcePower > 0.0) {
      float glare = u_glareRadius * u_glareRadius / (u_glareRadius * u_glareRadius + centerDist * centerDist);
      color += u_colorFlash * u_sourcePower * u_exposure * glare;
    }`
