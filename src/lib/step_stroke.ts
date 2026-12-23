// The picture: the stroke a particle draws this frame (field_step.ts joins it), along its move, or its disc
// where it stood still, as seenStroke (step_seen.ts, joined before it) saw the move: stroke gives the move its
// width and its light, lays what lives on the sheet on the surface (RIDE_GLSL of sheet_glsl.ts), cuts it to the
// picture and sorts it into the layer in front of the holes or behind them (BEHIND_GLSL). It takes what the particle's loop hands on, Stepped of step_record.ts

export const STROKE_GLSL = `  // The stroke of a particle, as its loop handed it on ("did"): from "start" to "end" on the screen, "away"
  // from the camera at its two ends (CSS pixels seen straight on), "distanceFactor" of the way to the far
  // end of the field (the pulse grows with it), its disc as wide and as bright as its depth makes it
  // (footprint). On the sheet it lies where the surface does over its two places in the main hole's
  // equator ("inFrom", "inTo"), as far as it rides there. "fromBlast" is its distance from the blast in CSS
  // pixels; its light comes shifted by the doublings its loop found, and by the camera's own climb out of the
  // holes' wells (seenClimbing), which every light it sees takes. Its light is the light its particle
  // gives off, a share of Light Energy, whatever its speed: the stamp spreads it along the stroke
  // (particleFragmentShaderSource). An end of a stroke nearer
  // the camera than the nearer black hole (s_frontAway, 0 with no hole or a hole behind the camera) is in front of the holes, and
  // within Front Depth behind that it stays in front while the share seen through the lens there is below
  // the particle's own (ownShare). The renderer draws what is in front into the layer the lens does not
  // bend: the light is written below 0 when the start is in front, and a stroke whose two ends are on two
  // sides crosses to the other layer where the boundary passes between them. With Ray Image every end is
  // drawn in front whatever its depth, where the holes' rays show it: its primary
  // image (imageShift in BEHIND_GLSL; ray_image.ts holds the law), and a particle's second image as a stroke
  // of its own (secondStroke, secondLight), each with the light its area holds, the second's of a place behind the
  // camera too, which draws nothing else (seenStroke: "away" below 0). What a shape holds is laid
  // on the screen where the shape has it, and what lives on the sheet on a diagram's surface: the rays move
  // neither. The sheet already stands where light passing the hole is seen, so read through the lens its matter
  // would be bent twice: it is drawn over the picture where the sheet lays it, hidden where it passes behind a hole
  // (hiddenWithin), but for Sheet Through Lens's share of what lies behind the nearer hole, which the lens reads as it
  // reads that share of the sheet's lines, each particle wholly on one side by its own number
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
    // A place behind the camera, where only a hole's second image shows it
    bool behindCamera = away.y < 0.0;
    // Its pulse, each particle on its own beat
    float pulse = s_pulseIntensity != 0.0
      ? 1.0 + sin(s_time * (0.5 + 1.5 * ownPulse()) * s_pulseSpeedMultiplier + look.x) * s_pulseIntensity * distanceFactor
      : 1.0;
    // and its own light, (s + 1) u^s with s three times Light Spread: the mean is kept, a few shine and most
    // are dim, as clumps of matter differ
    float spread = 3.0 * s_particleLightSpread;
    float lit = spread > 0.0 ? (spread + 1.0) * pow(ownLight(), spread) : 1.0;
    float own = alphaOf(drift.w) * pulse * s_baseBrightness * lit;
    // The share of its light it lays: the share of its move seen in front of the camera, as its loop shows it
    float laid = s_opacityScale * shown * did.kept;

    // Only particles within reach of the explosion are drawn (the blast's matter front)
    if (s_revealing > 0.5) {
      if (fromBlast > s_revealRadius) return;
      laid *= min((s_revealRadius - fromBlast) / max(s_revealFeather, 1.0), 1.0);
    }
    if (laid <= 0.0 || max(min(own, s_maxOpacity), s_minOpacity) <= 0.0) return;
    vec3 disc = did.disc;

    // Particles on Sheet: what lives on the sheet is drawn on its surface, whole
#if STEP_SHEET
    if (did.sheetLaid) {
      float shareFrom = 1.0;
      float shareTo = 1.0;
      {
        // The two ends' points in one loop, so the card's compiler writes the surface's depth and its wells out once:
        // its count one the compiler is not told (what lives on the sheet lives there while it holds a share), which
        // it would write out for each end
        vec3 laidFrom = vec3(0.0);
        vec3 laidTo = vec3(0.0);
        int ends = u_ride_share > 0.0 ? 2 : 0;
        for (int i = 0; i < ends; i++) {
          vec3 laidEnd = underneath(i == 0 ? inFrom.xy : inTo.xy);
          if (i == 0) laidFrom = laidEnd;
          else laidTo = laidEnd;
        }
        // An end nearer than the sheet camera's near plane is cut back to it, the stroke with it
        float cut = rideCut(laidFrom, laidTo);
        if (cut < 0.0) return;
        if (cut > 0.0) {
          // and the light of the part cut away with it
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
        // A stroke the sheet stretches spreads its particle's light over its length on the surface, and one
        // it squeezes (a wall seen from above, foreshortened) gathers it, as the stamp lays a stroke's light
        start = laidOn(start, away.x, laidFrom, shareFrom);
        end = laidOn(end, away.y, laidTo, shareTo);
        // A ridden stroke stands as far away as laidOn sets it
        away = vec2(mix(away.x, laidFrom.z, shareFrom), mix(away.y, laidTo.z, shareTo));
        // and is as wide as its depth there makes it
        disc = discOf(away, end);
      }
    }
#endif
    float lineWidth = disc.x;
    // The light it lays on each pixel of its disc, a share of Light Energy: its own, as bright as its depth
    // leaves it (Depth Fade's) within Min and Max Opacity, spread as its disc is drawn wider than it is
    float opacity = max(min(disc.y * own, s_maxOpacity), s_minOpacity) * disc.z * laid;

    float margin = max(MIN_CLIP_MARGIN, lineWidth * 0.5 + 2.0);
    vec2 low = vec2(-margin);
    vec2 high = vec2(s_width, s_height) + margin;
#if STEP_GROW
    // (where the rays put it, below, in a shrinking space: seenStroke)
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
      // The part of the stroke past the picture's margin takes its share of the light with it
      opacity *= span.y - span.x;
    }
    bool front = false;
    float cut = 0.0;
    // The doublings the primary image's own ray adds to the particle's shift (Ray Image, below)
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
      // The share of each end's place that is the image's (rayNear), Ray Image's own for both, none behind the
      // camera; and whether the second image is drawn, at that share of the particle's light
      float rayShare = imaged ? rayNear(mainHole, secondHole, s_rayImage) : 0.0;
      vec2 near = vec2(behindCamera ? 0.0 : rayShare);
      bool second = rayShare > 0.0;
      if (behindCamera && !second) return;
      // The hole whose second image the particle has, the one its second image's ends were solved by (seenStroke)
      int which = did.secondSolved ? did.secondHole : imagedBy(end, away.y, mainHole, secondHole, eye);
      vec4 hole = which == 0 ? mainHole : secondHole;
      // The second image's ends stand where the particle stood when the light of that image left it, which went
      // the other way round the hole (retardedEnds); with an end on each side of the near plane, or between it and
      // the camera's own plane, it is not drawn. Behind the camera it stands where its ray leaves the camera, near
      // the far edge of the ring: imageShift takes the place by its depth below 0. seenStroke solved them, in the
      // retarded solve's one call
      vec2 secondStart = start;
      vec2 secondEnd = end;
      vec2 secondAway = away;
      // Its motion when the second image's light left it, where its past is stepped (pastSeen), as the light
      // block took the primary's (step_space_light.ts); else the motion the loop handed on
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
      // Every move of an end the images take, in one loop, so the card's compiler writes imageShift out once
      // (docs/step_cost.md, "Kerr's law written out once"): the primary image of each end by each hole, then,
      // while the end is the image's, that hole's second image of the end and of the start. The start is
      // solved from the end's b by the same image and hole (imageImpact's seed), the end first; the end's
      // two images by the hole whose image it is come with their stretch along the line from its centre
      // (imageGain)
      int holes = secondHole.z > 0.0 ? 2 : 1;
      int pairs = near.x > 0.0 ? 2 * holes : 0;
      int jobs = pairs + (second ? 2 : 0);
      vec2 primaryTo = vec2(0.0);
      vec2 secondFrom = vec2(0.0);
      vec2 secondTo = vec2(0.0);
      float primaryStretch = 1.0;
      float secondStretch = 1.0;
      float seed = 0.0;
      // Each image's light left the particle along its own ray, which Ray Image's solve of the end by the hole
      // whose image it is hands back (imageShift's "leaving"), not along the straight line its loop shifted it
      // by: the motion's shift is taken anew along each ray, the primary's by Ray Image's share of the way, as
      // its place is moved, the second's whole, as it has no straight line (0 for no motion: motionShift of
      // none is 0, as is the loop's doppler then); round a spinning hole with the turn of the observer who
      // counts the motion (framed, of the frame did hands on), along Kerr's ray of the image's pixel as that observer
      // sees it (kerrLeaving, F40), round the hole whose image it is, the main one or the second (holeKerr: its spin
      // while it turns space, the step's spins and axes in the camera's frame, none for a hole that does not spin)
      float secondShift = 0.0;
      // The depth of the way each image's ray leaves the body, as its solve hands it (the still hole's ray, whose
      // stretches the image's are), in the measure its place is in (imageDepth): the primary's, the second's (imageShape's)
      vec2 leaves = vec2(1.0);
#if STEP_GROW
      // The share of the area of each image the static ray's map leaves to the camera that moves with the growth
      // (imageSpread): the primary's, the second's
      vec2 spread = vec2(1.0);
#endif
      for (int k = 0; k < jobs; k++) {
        bool primary = k < pairs;
        int by = primary ? k / 2 : which;
        bool fromStart = primary ? k != 2 * by : k != pairs;
        // The end's own b seeds the start's; the end's is seeded by the b its light's time was solved by
        // (lightLeft), the same image of the same place, while the near plane cut nothing of the stroke
        if (!fromStart) seed = by == which && did.kept >= 1.0 ? (primary ? lightLeft.y : lightLeft.w) : 0.0;
        float stretch;
        vec3 leaving;
        vec2 at = primary ? (fromStart ? start : end) : (fromStart ? secondStart : secondEnd);
        float depth = primary ? (fromStart ? away.x : away.y) : (fromStart ? secondAway.x : secondAway.y);
        // The end of each image by the hole whose image it is comes with its stretch and its own ray
        bool solved = !fromStart && by == which;
        vec2 move = imageShift(at, depth, by == 0 ? mainHole : secondHole, eye, by == 0 ? spin.xy : spin.zw, !primary, seed, solved, stretch, leaving);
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
        // An end that is the image's whole is in front whatever the lens would take of it
        float share = 0.0;
#if STEP_SHEET
        if (did.sheetLaid) share = ridersThrough(i == 0 ? away.x : away.y, s_frontAway);
        else
#endif
        if (image < 1.0 && !behindCamera) share = behindShare(i == 0 ? away.x : away.y, i == 0 ? start : end, mainHole, secondHole, band, spin) * (1.0 - image);
        if (i == 0) behind.x = share;
        else behind.y = share;
      }
      // Its second image, the ray the other way round the hole whose image it is: a stroke of its own on the
      // far side of that hole's centre, in front of the holes, its light that share of the particle's times
      // all the image holds of it. Each image's light is the share of the particle's that its area holds, and
      // a disc is no narrower than a CSS pixel for it
      float least = 0.25 * max(lineWidth, 1.0);
      float gain = 1.0;
      // Each image is the body's disc across its own ray mapped by the rays (imageShape): the disc's flat measure
      // at the primary's end (did.end, did.away), which its light was laid by, is the disc seen along the straight
      // line, sec = D / z times its round area, and an image whose ray leaves the body at the depth n_z of its way
      // (in the measure of the place, imageDepth) holds 1 / (sec n_z) of that, the disc that ray crosses carried onto
      // the picture's plane along it, which the rays' stretches map. Behind the camera, where the light was laid by the point opposite, the second image's
      // ray leaves toward the hole and not through the camera: counted as the straight line it was up to sec times
      // too bright, the beads round the ring at the defaults (16.12.2026). "flatWidth" is the width of the disc's flat
      // area at the primary's end, whose light the stroke's opacity holds over its width squared: the width drawn,
      // or behind the camera, where the disc is drawn as wide as a body's at its distance (seenStroke), that times
      // sec to the power 1.5 (flatWidth)
      float sec = length(vec3((did.end - eye.xy) / s_focal, 1.0));
      float flatWidth = behindCamera ? lineWidth * sec * sqrt(sec) : lineWidth;
      if (second) {
        vec2 seenFrom = secondStart + secondFrom - hole.xy;
        vec2 seenTo = secondEnd + secondTo - hole.xy;
        // A stroke the rays sweep round the ring is not drawn (rayTorn), from the centre as it is seen there
        if (!rayTorn(seenFrom, seenTo, hole.z)) {
          // laid as the rays lay the body's disc, its light on each pixel the body's (imageShape), with the width it
          // is drawn at: the disc at its own place, whose depth "nearer" times the primary's end's, across its ray
          float nearer = abs(did.away.y) / max(abs(secondAway.y), 0.000001);
          float secondGain = imageGain(across, secondTo, secondStretch, least) * nearer * nearer / (sec * max(abs(leaves.y), 0.001));
#if STEP_GROW
          secondGain *= spread.y;
#endif
          float secondAcross = length(seenTo) / max(length(across), least) * flatWidth * nearer;
          vec2 drawn;
          secondStroke = imageShape(secondStart + secondFrom, secondEnd + secondTo, hole.xy, vec2(secondAcross, secondGain * flatWidth * flatWidth / max(secondAcross, 0.000001)),
            secondGain, lineWidth, drawn);
          float secondTone = seenShift + secondShift;
          secondLight = vec3(opacity * rayShare * drawn.y * shiftLight(secondShift, s_particleBeam),
            did.hot ? s_discKelvin * exp2(did.heat + secondTone) : secondTone * s_particleDopplerTint, drawn.x);
        }
      }
      // Behind the camera the second image is all it draws: no light of its own
      if (behindCamera) {
        style = vec4(lineWidth, 0.0, 0.0, 0.0);
        heat = did.hot ? s_discKelvin * exp2(did.heat + seenShift) : 0.0;
        return;
      }
      // The primary image's stretch round the centre at the end, b / b0, by the ray's share
      float tangential = 1.0;
      if (near.y > 0.0) {
        // (across its ray where that ray left the end it was solved at, the end as the picture's margin leaves it, whose
        // straight line holds 1 / sec of its depth)
#if STEP_GROW
        gain = mix(1.0, imageGain(end - hole.xy, primaryTo, primaryStretch, least) * spread.x / (length(vec3((end - eye.xy) / s_focal, 1.0)) * max(abs(leaves.x), 0.001)), near.y);
#else
        gain = mix(1.0, imageGain(end - hole.xy, primaryTo, primaryStretch, least) / (length(vec3((end - eye.xy) / s_focal, 1.0)) * max(abs(leaves.x), 0.001)), near.y);
#endif
        tangential = mix(1.0, length(end - hole.xy + primaryTo) / max(length(end - hole.xy), least), near.y);
      }
      // What passes straight behind a hole sweeps round its ring: a stroke the rays tear is not drawn
      if (imaged && rayTorn(shifted.xy, shifted.zw, max(b_seen(0), b_seen(1)))) return;
      start += shifted.xy;
      end += shifted.zw;
      // Below 0 at an end in front; between two ends on two sides the boundary is where this passes 0
      float ownSide = max(ownShare(), 0.000001);
      float before = behind.x - ownSide;
      float after = behind.y - ownSide;
      front = before < 0.0;
      if (front != (after < 0.0)) cut = clamp(before / (before - after), 0.001, 0.999);
#if STEP_SHEET
      // What rides the sheet over the picture is hidden where it passes behind a hole. A stroke that runs in on one
      // side and out on the other is drawn as two, the last in the second image's place, which nothing on the sheet
      // has.
      // A simplification, the operator's yes under the standing word of 09.12.2026, taken 23.12.2026: at Ray Image 0,
      // which draws no second strokes, such a stroke is drawn as the longer of its two ends alone. What it leaves out:
      // the shorter end, under half the stroke, with its light. Where it stops holding: at Ray Image 0 only, for a
      // stroke longer than its way behind the shadow, which one L px long is within L^2 / (8 R) px of the outline of a
      // shadow R px in radius (0.2 px for 10 px at 54) and anywhere can be at L over 2 R. What nature's law would cost:
      // the second strokes' draw of the whole field there too, 6 us a frame at 22 000 particles on the sheet (the stamp
      // 27.1 and 27.2 us with it, 21.0 and 21.5 without; RTX 3070, 1080p, bench.mjs passes). Behind two holes: hiddenWithin
      if (did.sheetLaid && front && cut == 0.0) {
        vec2 hidden = hiddenWithin(start, end, away, mainHole, spin.xy, u_ride_body);
        if (secondHole.z > 0.0) {
          vec2 other = hiddenWithin(start, end, away, secondHole, spin.zw, 1.0);
          hidden = vec2(min(hidden.x, other.x), max(hidden.y, other.y));
        }
        if (hidden.y > hidden.x) {
          float past = 1.0 - hidden.y;
          bool lastAlone = hidden.x <= 0.0 || (s_rayImage <= 0.0 && past > hidden.x);
          vec2 entry = mix(start, end, hidden.x);
          vec2 leave = mix(start, end, hidden.y);
          if (!lastAlone && past > 0.0 && s_rayImage > 0.0) {
            secondStroke = vec4(leave, end);
            secondLight = vec3(opacity * past, did.hot ? s_discKelvin * exp2(did.heat + seenShift) : seenShift * s_particleDopplerTint, lineWidth);
          }
          opacity *= lastAlone ? past : hidden.x;
          if (opacity <= 0.0) return;
          if (lastAlone) start = leave;
          else end = entry;
        }
      }
#endif
      // The image's light is its area's, as the lens's own is for what it reads behind the holes, shifted along
      // its own ray, laid as the rays lay the body's disc, each pixel of it as bright as the body (imageShape); a
      // stroke that crosses to the layer behind keeps the body's width and its cut, its light the image's
      if (front) {
        if (cut == 0.0) {
          vec2 drawn;
          vec4 shaped = imageShape(start, end, hole.xy, vec2(tangential, gain / tangential) * lineWidth, gain, lineWidth, drawn);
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
    // In a shrinking space the stroke is cut to the picture where the rays put it (seenStroke): its light's share with
    // it, and where it crosses to the other layer, that place along what is left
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
    // A disc's gas is a black body seen at its heat times the shift, whose colour the stroke takes; the rest
    // is the palette's, its colour turned by Doppler Tint for each doubling
    float tone = seenShift + rayShift;
    style = vec4(lineWidth, sided(opacity, front), cut, did.hot ? 0.0 : tone * s_particleDopplerTint);
    heat = did.hot ? s_discKelvin * exp2(did.heat + tone) : 0.0;
  }
`
