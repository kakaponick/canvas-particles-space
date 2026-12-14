// The picture: the stroke a particle draws this frame (field_step.ts joins it), along its move, or its disc
// where it stood still. seenStroke is how the camera sees a move, through its pose now and in the frame
// before; stroke gives the move its width and its light, lays what lives on the sheet on the surface
// (RIDE_GLSL of sheet_glsl.ts), cuts it to the picture and sorts it into the layer in front of the
// holes or behind them (BEHIND_GLSL). Both take what the particle's loop hands on, Stepped of step_record.ts

export const STROKE_GLSL = `  // A stroke is cut to the picture and at least this margin round it, in CSS pixels, wide enough to hide
  // its ends
  const float MIN_CLIP_MARGIN = 4.0;
  // Strokes are cut where they pass this close in front of the camera, in scene units
  const float NEAR = 1.0;

  // A particle's disc on the screen, as a body seen from afar: its width goes as 1 / z from the camera, and
  // at a steady brightness its light as its area, the inverse square. "size" is its width at the hole's
  // depth (s_holeDepth) straight ahead, CSS pixels; "away" its depth at the two ends of its move, in shares
  // of the hole's; "seen" where its end stands off the picture's middle, in focal lengths. Over a move at a
  // steady pace from z0 to z1 the inverse square's mean is 1 / (z0 z1), so the disc is that wide, and lays
  // the light of the frame whole. Off the middle a flat picture stretches a body's image along the line from
  // its middle by D / z, D its distance: its area goes as D / z^3, and the disc takes that area.
  // A simplification, yes of 11.12.2026 by the operator's standing word of 09.12.2026: the disc is drawn
  // round, of the ellipse's area, where the picture's stretch makes it an ellipse D / z as long along the
  // line from its middle as across. What it leaves out: the ellipse's shape, its light whole; where it stops
  // holding: off the middle, the stretch 1.52 at the corners of a 16:9 frame (the focal length half its long
  // side), seen only on a disc some pixels wide; nature's would cost the stamp (stroke_shaders.ts) an ellipse
  // turned to each stroke, its fragment's chords taken through a stretched disc on every pixel, and two
  // floats more a particle.
  // Depth Fade (fade) is the power of the inverse square in multiples of nature's, 1 nature's: the light
  // of each pixel of the disc goes as its area to the power fade - 1, read as the share of the hole's depth.
  // A disc narrower than "least" (Min Size) is drawn that wide, its light spread over it, as the stamp does
  // below a pixel: a body smaller than the least footprint keeps its light. Gives the width drawn, the
  // share of the light Depth Fade gives each pixel, and the share the spread leaves (law: scripts/laws/
  // light.mjs, "A particle's light falls as the inverse square of its distance")
  vec3 footprint (vec2 away, vec2 seen, float size, float least, float fade) {
    float width = size * inversesqrt(max(away.x * away.y, 1e-12) * inversesqrt(1.0 + dot(seen, seen)));
    float bright = 1.0;
    if (fade != 1.0) bright = pow(width / size, 2.0 * (fade - 1.0));
    float wide = max(width, least);
    return vec3(wide, bright, width < wide ? (width / wide) * (width / wide) : 1.0);
  }

  // The disc a particle "did" draws, its move ending at "end" on the screen and standing "away" (CSS
  // pixels seen straight on) at its ends: its own width (Size Spread) at its depth (footprint)
  vec3 discOf (vec2 away, vec2 end) {
    float size = s_particleSize;
    // Each particle is its own width, 2 to the power of Size Spread times its number between -1 and 1
    if (s_particleSizeSpread > 0.0) size *= exp2(s_particleSizeSpread * (2.0 * ownWidth() - 1.0));
    return footprint(away / s_focal, (end - vec2(s_vanishX, s_vanishY)) / s_focal, size, s_particleSizeMin, s_depthFade);
  }

  // Whether a stroke from "start" to "end" on the screen, "width" wide, lies off the picture past one of
  // its edges, by the margin stroke clips to: stroke would clip all of it away, so a loop that finds it so
  // leaves its light, its shifts and its image alone
  bool offPicture (vec2 start, vec2 end, float width) {
    float margin = max(MIN_CLIP_MARGIN, width * 0.5 + 2.0);
    vec2 least = min(start, end);
    vec2 most = max(start, end);
    return most.x < -margin || most.y < -margin || least.x > s_width + margin || least.y > s_height + margin;
  }

  // How the camera sees a particle that went from "from" to "at" in this step: its stroke from where it
  // stood, through the camera of the frame before, to where it stands, through this one, cut where it
  // crosses the near plane; a particle that stood still on the screen draws its disc there. Writes the
  // stroke's ends and its distances into "did", what the loop hands on, and gives where the particle stands
  // as this camera sees it; false for a stroke that is not seen or lies off the picture
  bool seenStroke (vec3 from, vec3 at, inout Stepped did, out vec3 seenTo) {
    float pivot = s_holeDepth;
    vec3 offset = vec3(u_pose[0].w, u_pose[1].w, u_pose[2].w);
    vec3 fromPivot = vec3(from.xy, from.z - pivot);
    vec3 seenFrom = vec3(dot(u_poseFrom[0].xyz, fromPivot), dot(u_poseFrom[1].xyz, fromPivot), dot(u_poseFrom[2].xyz, fromPivot)) +
      vec3(u_poseFrom[0].w, u_poseFrom[1].w, u_poseFrom[2].w);
    vec3 atPivot = vec3(at.xy, at.z - pivot);
    seenTo = vec3(dot(u_pose[0].xyz, atPivot), dot(u_pose[1].xyz, atPivot), dot(u_pose[2].xyz, atPivot)) + offset;
    // With a world line (lineOf) its primary image's ends stand where it stood when their light left
    // (step_retarded.ts): the end where the light this camera sees left it, the start where the light the camera
    // of the frame before saw did, solved from when the last step found it left (lightLeft). Without one no
    // image's time is kept.
    // A body born in place keeps its age in lightLeft's b while it is young (below 0, step_record.ts), and is
    // solved unseeded: while the light the camera sees left before its birth nature draws nothing of it, and its
    // stroke starts where it was born (retardedEnds). It is grown once its age passes both images' delays by two
    // frames' spans, past which a delay, which changes slower than the clock, does not catch it
    if (did.retarded) {
      seeLine(seenTo, did);
      vec3 to;
      vec3 back;
      vec2 kept = lightLeft.xy;
      if (kept.y < 0.0) {
        did.lineAge = -1.0 - kept.y + did.lineSpan;
        kept.y = 0.0;
      }
      retardedEnds(did, imagingHole(did.lineAt, vec3(s_vanishX, s_vanishY, s_focal)), false, kept, to, back);
      lightLeft.xy = kept;
      if (did.lineAge >= 0.0) {
        if (kept.x > did.lineAge) return false;
        if (did.lineAge > max(kept.x, lightLeft.z) + 2.0 * did.lineSpan) did.lineAge = -1.0;
      }
      // What stood behind the camera when the light this camera sees left it is out of its view, as a body
      // that has flown past it: the near plane below cuts the stroke there and its share of the light
      seenTo = to * (pivot / s_focal);
      seenFrom = back * (pivot / s_focal);
    }
    else lightLeft = vec4(0.0);
    // The move nearer than the near plane is cut away, and with it its share of the particle's light
    float kept = 1.0;
    if (seenFrom.z < NEAR || seenTo.z < NEAR) {
      if (seenFrom.z < NEAR && seenTo.z < NEAR) return false;
      float cut = (NEAR - seenFrom.z) / (seenTo.z - seenFrom.z);
      if (seenFrom.z < NEAR) {
        seenFrom = vec3(seenFrom.xy + (seenTo.xy - seenFrom.xy) * cut, NEAR);
        kept = 1.0 - cut;
      } else {
        seenTo = vec3(seenFrom.xy + (seenTo.xy - seenFrom.xy) * cut, NEAR);
        kept = cut;
      }
    }
    vec2 vanish = vec2(s_vanishX, s_vanishY);
    vec2 start = seenFrom.xy * (s_focal / seenFrom.z) + vanish;
    vec2 end = seenTo.xy * (s_focal / seenTo.z) + vanish;
    vec2 away = vec2(seenFrom.z, seenTo.z) / (pivot / s_focal);
    vec3 disc = discOf(away, end);
    if (offPicture(start, end, disc.x)) return false;
    did.drawn = true;
    did.start = start;
    did.end = end;
    did.away = away;
    did.kept = kept;
    did.disc = disc;
    return true;
  }

  // Liang-Barsky: narrows the share of a stroke that is kept ("span", from and to) by one edge of the
  // picture. False when nothing of the stroke is left
  bool clipAgainst (float p, float q, inout vec2 span) {
    if (p == 0.0) return q >= 0.0;
    float t = q / p;
    if (p < 0.0) {
      if (t > span.y) return false;
      span.x = max(span.x, t);
    } else {
      if (t < span.x) return false;
      span.y = min(span.y, t);
    }
    return true;
  }

  // The stroke of a particle, as its loop handed it on ("did"): from "start" to "end" on the screen, "away"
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
  // of its own (secondStroke, secondLight), each with the light its area holds. What a shape holds is laid
  // on the screen where the shape has it, and what lives on the sheet on a diagram's surface: the rays move
  // neither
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
    if (did.sheetLaid) {
      float shareFrom = 1.0;
      float shareTo = 1.0;
      {
        vec3 laidFrom = underneath(inFrom.xy);
        vec3 laidTo = underneath(inTo.xy);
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
    float lineWidth = disc.x;
    // The light it lays on each pixel of its disc, a share of Light Energy: its own, as bright as its depth
    // leaves it (Depth Fade's) within Min and Max Opacity, spread as its disc is drawn wider than it is
    float opacity = max(min(disc.y * own, s_maxOpacity), s_minOpacity) * disc.z * laid;

    float margin = max(MIN_CLIP_MARGIN, lineWidth * 0.5 + 2.0);
    vec2 low = vec2(-margin);
    vec2 high = vec2(s_width, s_height) + margin;
    if (any(lessThan(start, low)) || any(greaterThan(start, high)) || any(lessThan(end, low)) || any(greaterThan(end, high))) {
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
      vec2 spin = vec2(s_spinShape, s_spinTurn);
      vec2 behind = vec2(0.0);
      vec4 shifted = vec4(0.0);
      // Each end's share seen through the lens, and with Ray Image the way the holes' rays move it and the
      // share of it that is theirs, which is drawn in front
      bool imaged = s_rayImage > 0.0 && !did.sheetLaid && !isClaimed(look);
      vec3 eye = vec3(s_vanishX, s_vanishY, s_focal);
      // The share of each end's place that is the image's (rayNear), Ray Image's own for both
      vec2 near = vec2(0.0);
      if (imaged) near = vec2(rayNear(mainHole, secondHole, s_rayImage));
      // The hole whose second image the particle has
      int which = imagedBy(end, away.y, mainHole, secondHole, eye);
      vec4 hole = which == 0 ? mainHole : secondHole;
      // The second image's ends stand where the particle stood when the light of that image left it, which went
      // the other way round the hole (retardedEnds); behind the near plane it is not drawn
      vec2 secondStart = start;
      vec2 secondEnd = end;
      vec2 secondAway = away;
      // Its motion when the second image's light left it, where its past is stepped (pastSeen), as the light
      // block took the primary's (step_space_light.ts); else the motion the loop handed on
      vec3 secondMotion = did.motion;
      vec3 secondFrame = did.frame;
      if (did.retarded && near.y > 0.0) {
        vec3 to;
        vec3 back;
        vec2 kept = lightLeft.zw;
        retardedEnds(did, hole, true, kept, to, back);
        lightLeft.zw = kept;
        if (!(min(to.z, back.z) * (s_holeDepth / s_focal) >= NEAR)) near.y = 0.0;
        // nothing of a young body before its birth (seenStroke)
        if (did.lineAge >= 0.0 && kept.x > did.lineAge) near.y = 0.0;
        if (pastShifted) secondMotion = pastSeen(secondFrame);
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
      int pairs = near.x > 0.0 || near.y > 0.0 ? 2 * holes : 0;
      int jobs = pairs + (near.y > 0.0 ? 2 : 0);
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
      // sees it (kerrLeaving, F40): "kerr" the main hole's spin while it turns space, the step's spins[0] and axes[0]
      // in the camera's frame, none at Spin 0
      vec3 spinning = vec3(s_spinRight, -s_spinUp, -s_spinToward);
      float chi = s_gravityStrength > 0.0 ? length(spinning) : 0.0;
      vec4 kerr = chi > 0.0 ? vec4(vec3(dot(u_pose[0].xyz, spinning), dot(u_pose[1].xyz, spinning), dot(u_pose[2].xyz, spinning)) / chi, chi) : vec4(0.0);
      float secondShift = 0.0;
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
        vec2 move = imageShift(at, depth, by == 0 ? mainHole : secondHole, eye, by == 0 ? spin : vec2(0.0), !primary, seed, !fromStart && by == which && near.y > 0.0, stretch, leaving);
        if (!fromStart && by == which && which == 0 && near.y > 0.0 && kerr.w > 0.0) leaving = kerrLeaving(at, depth, at + move, mainHole, eye, kerr, leaving);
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
          secondShift = s_particleDoppler * (motionShift(secondMotion, leaving) + framed(secondFrame, leaving)) - did.doppler;
        }
      }
      shifted *= near.xxyy;
      for (int i = 0; i < 2; i++) {
        float image = i == 0 ? near.x : near.y;
        // An end that is the image's whole is in front whatever the lens would take of it
        float share = 0.0;
        if (image < 1.0) share = behindShare(i == 0 ? away.x : away.y, i == 0 ? start : end, mainHole, secondHole, band, spin) * (1.0 - image);
        if (i == 0) behind.x = share;
        else behind.y = share;
      }
      // Its second image, the ray the other way round the hole whose image it is: a stroke of its own on the
      // far side of that hole's centre, in front of the holes, its light that share of the particle's times
      // all the image holds of it. Each image's light is the share of the particle's that its area holds, and
      // a disc is no narrower than a CSS pixel for it
      float least = 0.25 * max(lineWidth, 1.0);
      float gain = 1.0;
      if (near.y > 0.0) {
        vec2 seenFrom = secondStart + secondFrom - hole.xy;
        vec2 seenTo = secondEnd + secondTo - hole.xy;
        // A stroke the rays sweep round the ring is not drawn (rayTorn), from the centre as it is seen there
        if (!rayTorn(seenFrom, seenTo, hole.z)) {
          secondStroke = vec4(secondStart + secondFrom, secondEnd + secondTo);
          float secondTone = seenShift + secondShift;
          secondLight = vec2(opacity * near.y * imageGain(across, secondTo, secondStretch, least) * shiftLight(secondShift, s_particleBeam),
            did.hot ? s_discKelvin * exp2(did.heat + secondTone) : secondTone * s_particleDopplerTint);
        }
        gain = mix(1.0, imageGain(end - hole.xy, primaryTo, primaryStretch, least), near.y);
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
      // The image's light is its area's, as the lens's own is for what it reads behind the holes, shifted along
      // its own ray
      if (front) opacity *= gain;
      if (rayShift != 0.0) opacity *= shiftLight(rayShift, s_particleBeam);
    }
    segment = vec4(start, end);
    // A disc's gas is a black body seen at its heat times the shift, whose colour the stroke takes; the rest
    // is the palette's, its colour turned by Doppler Tint for each doubling
    float tone = seenShift + rayShift;
    style = vec4(lineWidth, sided(opacity, front), cut, did.hot ? 0.0 : tone * s_particleDopplerTint);
    heat = did.hot ? s_discKelvin * exp2(did.heat + tone) : 0.0;
  }
`
