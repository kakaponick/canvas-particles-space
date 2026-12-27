// The stroke a particle draws this frame (field_step.ts joins it): along its move, or its disc where it stood still.
// - seenStroke (step_seen.ts, joined before it) sees the move; stroke gives it width and light, lays what lives on the
//   sheet on the surface (RIDE_GLSL of sheet_glsl.ts), cuts it to the picture and sorts it into the layer in front of
//   the holes or behind them (BEHIND_GLSL)
// - takes what the particle's loop hands on, Stepped of step_record.ts

export const STROKE_GLSL = `  // The stroke of a particle, as its loop handed it on ("did"): from "start" to "end" on the screen, "away"
  // The stroke of a particle, as its loop handed it on ("did").
  // - "start", "end": on the screen; "away": the two ends' distances from the camera (CSS pixels seen straight on)
  // - "distanceFactor": share of the way to the field's far end
  // - the disc is as wide and bright as its depth makes it (footprint)
  // - "inFrom", "inTo": its two places in the main hole's equator; on the sheet it lies where the surface does over
  //   them, as far as it rides there
  // - "fromBlast": CSS pixels from the blast
  // - its light comes shifted by its loop's doublings and the camera's own climb out of the holes' wells
  //   (seenClimbing), taken by every light it sees
  // - its light is what its particle gives off, a share of Light Energy, whatever its speed: the stamp spreads it along
  //   the stroke (particleFragmentShaderSource)
  // - an end nearer the camera than the nearer black hole (s_frontAway, 0 with none in front of the camera) is in
  //   front of the holes; within Front Depth behind that it stays in front while the share seen through the lens there
  //   is below the particle's own (ownShare)
  // - what is in front goes to the layer the lens does not bend: light below 0 when the start is in front; a stroke
  //   with ends on two sides changes layer where the boundary passes between them
  // - Ray Image: every end is in front whatever its depth, where the holes' rays show it: the primary image (imageShift
  //   in BEHIND_GLSL; law: ray_image.ts) and the second as its own stroke (secondStroke, secondLight), each with the
  //   light its area holds; the second also of a place behind the camera, which draws nothing else (seenStroke: "away"
  //   below 0)
  // - the rays move neither a shape's matter, laid on the screen where the shape has it, nor what lives on the sheet,
  //   laid on the diagram's surface. The sheet already stands where light passing the hole is seen, so through the lens
  //   its matter would be bent twice: it is drawn over the picture, hidden behind a hole (hiddenWithin), but for Sheet
  //   Through Lens's share of what lies behind the nearer hole, which the lens reads as it reads that share of the
  //   sheet's lines, each particle wholly on one side by its own number
  void stroke (Stepped did) {
    vec2 start = did.start;
    vec2 end = did.end;
    vec2 away = did.away;
    float distanceFactor = did.farShare;
    vec3 inFrom = did.rideFrom;
    vec3 inTo = did.rideTo;
    float seenShift = did.shift;
    float shown = did.shown * seenClimbing(seenShift);
    float fromBlast = did.fromBlast;
    bool behindCamera = away.y < 0.0;
    float pulse = s_pulseIntensity != 0.0
      ? 1.0 + sin(s_time * (0.5 + 1.5 * ownPulse()) * s_pulseSpeedMultiplier + look.x) * s_pulseIntensity * distanceFactor
      : 1.0;
    // (s + 1) u^s keeps the mean: a few shine and most are dim, as clumps of matter differ
    float spread = 3.0 * s_particleLightSpread;
    float lit = spread > 0.0 ? (spread + 1.0) * pow(ownLight(), spread) : 1.0;
    float own = alphaOf(drift.w) * pulse * s_baseBrightness * lit;
    // did.kept: the share of its move seen in front of the camera
    float laid = s_opacityScale * shown * did.kept;

    // s_revealRadius: the blast's matter front
    if (s_revealing > 0.5) {
      if (fromBlast > s_revealRadius) return;
      laid *= min((s_revealRadius - fromBlast) / max(s_revealFeather, 1.0), 1.0);
    }
    if (laid <= 0.0 || max(min(own, s_maxOpacity), s_minOpacity) <= 0.0) return;
    vec3 disc = did.disc;

    // Particles on Sheet: drawn whole on the surface
#if STEP_SHEET
    if (did.sheetLaid) {
      float shareFrom = 1.0;
      float shareTo = 1.0;
      {
        // One loop for both ends, so the card's compiler writes the surface's depth and wells out once. Its count is
        // one the compiler is not told, else it writes them out for each end; what lives on the sheet holds a share, so
        // it is 2 here
        vec3 laidFrom = vec3(0.0);
        vec3 laidTo = vec3(0.0);
        int ends = u_ride_share > 0.0 ? 2 : 0;
        for (int i = 0; i < ends; i++) {
          vec3 laidEnd = underneath(i == 0 ? inFrom.xy : inTo.xy);
          if (i == 0) laidFrom = laidEnd;
          else laidTo = laidEnd;
        }
        float cut = rideCut(laidFrom, laidTo);
        if (cut < 0.0) return;
        if (cut > 0.0) {
          if (laidFrom.z < laidTo.z) {
            laidFrom = mix(laidFrom, laidTo, cut);
            start = mix(start, end, cut);
            away.x = mix(away.x, away.y, cut);
            shareFrom = mix(shareFrom, shareTo, cut);
            laid *= 1.0 - cut;
          } else {
            laidTo = mix(laidFrom, laidTo, cut);
            end = mix(start, end, cut);
            away.y = mix(away.x, away.y, cut);
            shareTo = mix(shareFrom, shareTo, cut);
            laid *= cut;
          }
        }
        // A stroke the sheet stretches thins its light over its length on the surface, one it squeezes (a wall seen
        // from above, foreshortened) gathers it, as the stamp lays any stroke's light
        start = laidOn(start, away.x, laidFrom, shareFrom);
        end = laidOn(end, away.y, laidTo, shareTo);
        // The depth of laidOn's blend
        away = vec2(mix(away.x, laidFrom.z, shareFrom), mix(away.y, laidTo.z, shareTo));
        disc = discOf(away, end);
      }
    }
#endif
    float lineWidth = disc.x;
    // Light on each pixel of its disc, a share of Light Energy. disc.y: Depth Fade's; disc.z: thinned as the disc is
    // drawn wider than it is
    float opacity = max(min(disc.y * own, s_maxOpacity), s_minOpacity) * disc.z * laid;

    float margin = max(MIN_CLIP_MARGIN, lineWidth * 0.5 + 2.0);
    vec2 low = vec2(-margin);
    vec2 high = vec2(s_width, s_height) + margin;
#if STEP_GROW
    // (a shrinking space cuts below, after the rays)
    if (imageGrowth >= 0.0 && !behindCamera && (any(lessThan(start, low)) || any(greaterThan(start, high)) || any(lessThan(end, low)) || any(greaterThan(end, high)))) {
#else
    if (!behindCamera && (any(lessThan(start, low)) || any(greaterThan(start, high)) || any(lessThan(end, low)) || any(greaterThan(end, high)))) {
#endif
      vec2 delta = end - start;
      vec2 span = vec2(0.0, 1.0);
      if (!clipAgainst(-delta.x, start.x - low.x, span) || !clipAgainst(delta.x, high.x - start.x, span) ||
        !clipAgainst(-delta.y, start.y - low.y, span) || !clipAgainst(delta.y, high.y - start.y, span)) return;
      end = start + delta * span.y;
      start += delta * span.x;
      away = mix(away.xx, away.yy, span);
      opacity *= span.y - span.x;
    }
    bool front = false;
    float cut = 0.0;
    // Doublings the primary image's own ray adds to the shift (Ray Image, below)
    float rayShift = 0.0;
    if (s_frontAway > 0.0) {
      vec4 mainHole = vec4(s_holeX, s_holeY, s_holeSeen, s_holeFront);
      vec4 secondHole = b_row(1, 0);
      vec4 band = vec4(s_frontDepth, s_frontReach, s_frontLetGo, s_frontPower);
      // Each hole's outline (shadowToward): the main hole's, then the second's
      vec4 spin = vec4(s_spinShape, s_spinTurn, b_shape(1), b_turn(1));
      vec2 behind = vec2(0.0);
      vec4 shifted = vec4(0.0);
      // Each end's share seen through the lens, and with Ray Image the way the holes' rays move it and the
      // share of it that is theirs, which is drawn in front
      bool imaged = s_rayImage > 0.0 && !did.sheetLaid && !isClaimed(look);
      vec3 eye = vec3(s_vanishX, s_vanishY, s_focal);
      // rayShare: the image's share of each end's place (rayNear), the same for both ends, and of the particle's light
      // for the second image
      float rayShare = imaged ? rayNear(mainHole, secondHole, s_rayImage) : 0.0;
      vec2 near = vec2(behindCamera ? 0.0 : rayShare);
      bool second = rayShare > 0.0;
      if (behindCamera && !second) return;
      // The second image's hole: where its ends are solved (seenStroke), the one they were solved by
      int which = did.secondSolved ? did.secondHole : imagedBy(end, away.y, mainHole, secondHole, eye);
      vec4 hole = which == 0 ? mainHole : secondHole;
      // Second image's ends: where the particle stood when that image's light, gone the other way round the hole, left
      // it (retardedEnds; seenStroke solved them, in the retarded solve's one call). Not drawn with an end on each side
      // of the near plane, or between it and the camera's own plane. Behind the camera it stands where its ray leaves
      // the camera, near the far edge of the ring: imageShift takes the place by its depth below 0
      vec2 secondStart = start;
      vec2 secondEnd = end;
      vec2 secondAway = away;
      // Where the past is stepped (pastSeen): its motion when the second image's light left it, as step_space_light.ts
      // takes the primary's
      vec3 secondMotion = did.motion;
      vec3 secondFrame = did.frame;
      if (did.retarded && second) {
        vec3 to = did.secondTo;
        vec3 back = did.secondBack;
        vec2 kept = did.secondKept;
        lightLeft.zw = kept;
        float unit = s_holeDepth / s_focal;
        if (!(min(to.z, back.z) * unit >= NEAR || max(to.z, back.z) * unit <= -NEAR)) second = false;
        // nothing of a young body before its birth (seenStroke)
        if (did.lineAge >= 0.0 && kept.x > did.lineAge) second = false;
        if (pastShifted) {
          secondMotion = did.secondMotion;
          secondFrame = did.secondFrame;
        }
        secondStart = back.xy * (s_focal / back.z) + eye.xy;
        secondEnd = to.xy * (s_focal / to.z) + eye.xy;
        secondAway = vec2(back.z, to.z);
      }
      else lightLeft.zw = vec2(0.0);
      vec2 across = secondEnd - hole.xy;
      // Every move the images make of an end, in one loop, so the card's compiler writes imageShift out once
      // (docs/step_cost.md, "Kerr's law written out once"). Jobs: the primary image of each end by each hole while near
      // > 0, then the second image of both ends while second. The end goes first: its b seeds the start's solve by the
      // same image and hole (imageImpact's seed). The end also hands its stretch along the line from the centre of each
      // hole that moves it (imageGain). Its own hole's rays go first, and beside that hole the other's see the
      // place where they show it (ownSpace), as the composite sees the hole itself through the other's
      int holes = mainHole.z > 0.0 && secondHole.z > 0.0 ? 2 : 1;
      vec4 besideHole = which == 0 ? secondHole : mainHole;
      float own = holes > 1 ? ownSpace(fromHole(end, away.y, hole, eye).xyz, hole, besideHole, eye) : 1.0;
      int pairs = near.x > 0.0 ? 2 * holes : 0;
      int jobs = pairs + (second ? 2 : 0);
      vec2 primaryTo = vec2(0.0);
      // What the other hole's rays make of the primary image at the end past its own hole's: its stretch round that hole's
      // centre and its area
      vec2 beyond = vec2(1.0);
      float least = 0.25 * max(lineWidth, 1.0);
      vec2 secondFrom = vec2(0.0);
      vec2 secondTo = vec2(0.0);
      float primaryStretch = 1.0;
      float secondStretch = 1.0;
      float seed = 0.0;
      // Each image's light left along its own ray (imageShift's "leaving"), not the straight line the loop shifted the
      // light by, so the motion's Doppler shift is taken anew along it: the primary's by Ray Image's share, as its
      // place is moved, the second's whole, having no straight line (no motion gives 0: motionShift of none is 0, as
      // did.doppler is then). Round a spinning hole also the turn of the observer who counts the motion (framed, of
      // did.frame), along Kerr's ray of the image's pixel as that observer sees it (kerrLeaving), round the image's
      // hole (holeKerr: its spin while it turns space, the step's spins and axes in the camera's frame; none for a hole
      // that does not spin)
      float secondShift = 0.0;
      // leaves: the depth of the way each image's ray leaves the body (imageDepth, in the measure of its place), x the
      // primary's, y the second's (imageShape's). By the still hole's ray, whose stretches the image's are
      vec2 leaves = vec2(1.0);
#if STEP_GROW
      // The share of the area of each image the static ray's map leaves to the camera that moves with the growth
      // (imageSpread): the primary's, the second's
      vec2 spread = vec2(1.0);
#endif
      for (int k = 0; k < jobs; k++) {
        bool primary = k < pairs;
        int by = primary && k > 1 ? 1 - which : which;
        bool fromStart = primary ? k != 2 * (k / 2) : k != pairs;
        // The end's own b seeds the start's; the end's is seeded by the b its light's time was solved by
        // (lightLeft), the same image of the same place, while the near plane cut nothing of the stroke
        if (!fromStart) seed = by == which && did.kept >= 1.0 ? (primary ? lightLeft.y : lightLeft.w) : 0.0;
        float stretch;
        vec3 leaving;
        vec2 at = primary ? (fromStart ? start : end) : (fromStart ? secondStart : secondEnd);
        float depth = primary ? (fromStart ? away.x : away.y) : (fromStart ? secondAway.x : secondAway.y);
        if (by != which) {
          vec2 past = own * (fromStart ? shifted.xy : shifted.zw);
          depth = imageAway(at, past, depth, hole, eye);
          at += past;
        }
        // An image goes on with its hole: where the frame before drew it, the hole stood as far from the place as it does
        // from the place carried on with it now. Read by the hole as it stands, a second image, which moves with its
        // hole and hardly with its body, was a row of dashes the hole's step apart
        if (fromStart) {
          at += went(by).xy;
          depth += went(by).z;
        }
        bool solved = !fromStart && by == which;
        vec2 move = imageShift(at, depth, by == 0 ? mainHole : secondHole, eye, by == 0 ? spin.xy : spin.zw, !primary, seed, !fromStart, stretch, leaving);
        if (by != which && !fromStart) {
          beyond.x = imageGain(at - besideHole.xy, move, 1.0, least);
          beyond.y = beyond.x * abs(stretch);
        }
        if (solved) {
          float deep = imageDepth(at, depth, by == 0 ? mainHole : secondHole, eye, leaving);
          if (primary) leaves.x = deep;
          else leaves.y = deep;
#if STEP_GROW
          if (primary) spread.x = imageSpread(seed);
          else spread.y = imageSpread(seed);
#endif
        }
        vec4 kerr = solved ? holeKerr(by == 1) : vec4(0.0);
#if STEP_SPIN
        if (kerr.w > 0.0) leaving = kerrLeaving(at, depth, at + move, by == 0 ? mainHole : secondHole, eye, kerr, leaving);
#endif
        if (primary) {
          if (fromStart) shifted.xy += move;
          else shifted.zw += move;
          if (!fromStart && by == which) {
            primaryTo = move;
            primaryStretch = stretch;
            rayShift = near.x * (s_particleDoppler * (motionShift(did.motion, leaving) + framed(did.frame, leaving)) - did.doppler);
          }
        }
        else if (fromStart) secondFrom = move;
        else {
          secondTo = move;
          secondStretch = stretch;
          // and where its past is stepped, the climb from where its own light left past the primary's (the light block's)
          secondShift = s_particleDoppler * (motionShift(secondMotion, leaving) + framed(secondFrame, leaving)) - did.doppler + did.secondClimb;
        }
      }
      shifted *= near.xxyy;
      for (int i = 0; i < 2; i++) {
        float image = i == 0 ? near.x : near.y;
        float share = 0.0;
#if STEP_SHEET
        if (did.sheetLaid) share = ridersThrough(i == 0 ? away.x : away.y, s_frontAway);
        else
#endif
        if (image < 1.0 && !behindCamera) share = behindShare(i == 0 ? away.x : away.y, i == 0 ? start : end, mainHole, secondHole, band, spin) * (1.0 - image);
        if (i == 0) behind.x = share;
        else behind.y = share;
      }
      // The second image, by the ray the other way round its hole: a stroke of its own on the far side of that hole's
      // centre, in front of the holes, its light that share of the particle's times all the image holds of it. Each
      // image's light is the share of the particle's that its area holds, by every hole's rays, and a disc is no narrower
      // than a CSS pixel for it ("least")
      float gain = 1.0;
      // Each image is the body's disc across its own ray, mapped by the rays (imageShape).
      // - The light was laid by the disc's flat measure at the primary's end (did.end, did.away): the disc seen along
      //   the straight line, sec = D / z times its round area.
      // - An image whose ray leaves the body at depth n_z of its way (in the measure of the place, imageDepth) holds 1
      //   / (sec n_z) of that: the disc the ray crosses, carried along it onto the picture's plane, which the rays'
      //   stretches map.
      // - Behind the camera the light was laid by the point opposite and the second's ray leaves toward the hole, not
      //   through the camera: counted as the straight line it would be up to sec times too bright (beads round the
      //   ring).
      // - flatWidth: the width of the flat area at the primary's end, over whose square the stroke's opacity holds its
      //   light: the width drawn, or behind the camera, where the disc is drawn as wide as a body's at its distance
      //   (seenStroke), that times sec^1.5.
      float sec = length(vec3((did.end - eye.xy) / s_focal, 1.0));
      float flatWidth = behindCamera ? lineWidth * sec * sqrt(sec) : lineWidth;
      if (second) {
        vec2 seenFrom = secondStart + secondFrom - hole.xy;
        vec2 seenTo = secondEnd + secondTo - hole.xy;
        // What passes straight behind a hole sweeps round its ring: a stroke the rays so tear is not drawn
        if (!rayTorn(seenFrom, seenTo, hole.z)) {
          // Laid as the rays lay the body's disc, each pixel as bright as the body (imageShape). The width drawn is the
          // disc's at its own place, "nearer" times the primary's end's by depth, across its ray
          float nearer = abs(did.away.y) / max(abs(secondAway.y), 0.000001);
          float secondGain = imageGain(across, secondTo, secondStretch, least) * nearer * nearer / (sec * max(abs(leaves.y), 0.001));
#if STEP_GROW
          secondGain *= spread.y;
#endif
          float secondAcross = length(seenTo) / max(length(across), least) * flatWidth * nearer;
          // It lies along its hole's shadow, and is moved and stretched with it by the other hole's rays
          vec4 past = vec4(0.0);
          if (holes > 1) {
            vec4 bent = bodyBent(which);
            float room = b_bentRoom(which);
            vec2 map;
            past.xy = rayShare * besideMoved(secondStart + secondFrom + went(1 - which).xy, besideHole, eye, bent, room, map);
            past.zw = rayShare * besideMoved(secondEnd + secondTo, besideHole, eye, bent, room, map);
            float area = mix(1.0, map.x * map.y, rayShare);
            secondGain *= area;
            secondAcross *= sqrt(area);
          }
          vec2 drawn;
          secondStroke = past + imageShape(secondStart + secondFrom, secondEnd + secondTo, hole.xy, vec2(secondAcross, secondGain * flatWidth * flatWidth / max(secondAcross, 0.000001)),
            secondGain, lineWidth, drawn);
          float secondTone = seenShift + secondShift;
          secondLight = vec3(opacity * rayShare * drawn.y * shiftLight(secondShift, s_particleBeam),
            did.hot ? s_discKelvin * exp2(did.heat + secondTone) : secondTone * s_particleDopplerTint, drawn.x);
        }
      }
      if (behindCamera) {
        style = vec4(lineWidth, 0.0, 0.0, 0.0);
        heat = did.hot ? s_discKelvin * exp2(did.heat + seenShift) : 0.0;
        return;
      }
      // The primary image's stretch at the end round the centre its ellipse stands about ("about"), b / b0, by the ray's share
      float tangential = 1.0;
      vec2 about = hole.xy;
      if (near.y > 0.0) {
        // (across its ray where that ray left the end it was solved at, as the picture's margin leaves it: sec of that
        // end, not did.end's)
#if STEP_GROW
        gain = imageGain(end - hole.xy, primaryTo, primaryStretch, least) * spread.x / (length(vec3((end - eye.xy) / s_focal, 1.0)) * max(abs(leaves.x), 0.001));
#else
        gain = imageGain(end - hole.xy, primaryTo, primaryStretch, least) / (length(vec3((end - eye.xy) / s_focal, 1.0)) * max(abs(leaves.x), 0.001));
#endif
        tangential = length(end - hole.xy + primaryTo) / max(length(end - hole.xy), least);
        if (holes > 1) about = pairedImage(hole.xy, besideHole.xy, beyond, tangential, gain);
        gain = mix(1.0, gain, near.y);
        tangential = mix(1.0, tangential, near.y);
      }
      if (imaged && rayTorn(shifted.xy, shifted.zw, max(b_seen(0), b_seen(1)))) return;
      start += shifted.xy;
      end += shifted.zw;
      float ownSide = max(ownShare(), 0.000001);
      float before = behind.x - ownSide;
      float after = behind.y - ownSide;
      front = before < 0.0;
      if (front != (after < 0.0)) cut = clamp(before / (before - after), 0.001, 0.999);
#if STEP_SHEET
      if (did.sheetLaid && front && cut == 0.0 && !riderSeen(start, end, away, mainHole, secondHole, spin, lineWidth,
        did.hot ? s_discKelvin * exp2(did.heat + seenShift) : seenShift * s_particleDopplerTint, opacity)) return;
#endif
      // The image's light is its area's, as the lens's is for what it reads behind the holes; a stroke that crosses to
      // the layer behind keeps the body's width and its cut, its light the image's
      if (front) {
        if (cut == 0.0) {
          vec2 drawn;
          vec4 shaped = imageShape(start, end, about, vec2(tangential, gain / tangential) * lineWidth, gain, lineWidth, drawn);
          start = shaped.xy;
          end = shaped.zw;
          lineWidth = drawn.x;
          opacity *= drawn.y;
        }
        else opacity *= gain;
      }
      if (rayShift != 0.0) opacity *= shiftLight(rayShift, s_particleBeam);
    }
#if STEP_GROW
    // A shrinking space cuts the stroke to the picture here, where the rays put it (seenStroke), its light's share and
    // the layer crossing's place (cut) with it
    if (imageGrowth < 0.0 && (any(lessThan(start, low)) || any(greaterThan(start, high)) || any(lessThan(end, low)) || any(greaterThan(end, high)))) {
      vec2 delta = end - start;
      vec2 span = vec2(0.0, 1.0);
      if (!clipAgainst(-delta.x, start.x - low.x, span) || !clipAgainst(delta.x, high.x - start.x, span) ||
        !clipAgainst(-delta.y, start.y - low.y, span) || !clipAgainst(delta.y, high.y - start.y, span)) return;
      end = start + delta * span.y;
      start += delta * span.x;
      opacity *= span.y - span.x;
      if (cut > 0.0) {
        float moved = (cut - span.x) / (span.y - span.x);
        if (moved <= 0.0) front = !front;
        cut = moved <= 0.0 || moved >= 1.0 ? 0.0 : clamp(moved, 0.001, 0.999);
      }
    }
#endif
    segment = vec4(start, end);
    // A disc's gas: a black body at its heat times the shift. The rest: the palette's colour, turned by Doppler Tint
    // for each doubling
    float tone = seenShift + rayShift;
    style = vec4(lineWidth, sided(opacity, front), cut, did.hot ? 0.0 : tone * s_particleDopplerTint);
    heat = did.hot ? s_discKelvin * exp2(did.heat + tone) : 0.0;
  }
`
