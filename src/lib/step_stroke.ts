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

  // Whether a stroke from "start" to "end" on the screen lies off the picture past one of its edges, by the
  // margin stroke clips to: stroke would clip all of it away, so a loop that finds it so leaves its light,
  // its shifts and its image alone
  bool offPicture (vec2 start, vec2 end) {
    float margin = max(MIN_CLIP_MARGIN, s_lineWidth * 0.5 + 2.0);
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
    if (offPicture(start, end)) return false;
    did.drawn = true;
    did.start = start;
    did.end = end;
    did.away = vec2(seenFrom.z, seenTo.z) / (pivot / s_focal);
    did.kept = kept;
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
  // end of the field. On the sheet it lies where the surface does over its two places in the main hole's
  // equator ("inFrom", "inTo"), as far as it rides there. "fromBlast" is its distance from the blast in CSS
  // pixels; its light comes shifted by the doublings its loop found. Its light is the light its particle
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
    float shown = did.shown;
    float fromBlast = did.fromBlast;
    float depthFactor = 1.0 - distanceFactor * s_depthFade;
    float lineWidth = max((1.0 - distanceFactor) * s_lineWidth, s_minLineWidth);
    // Each particle is its own width, 2 to the power of Size Spread times its number between -1 and 1
    if (s_sizeSpread > 0.0) lineWidth *= exp2(s_sizeSpread * (2.0 * ownWidth() - 1.0));
    float pulse = s_pulseIntensity != 0.0
      ? 1.0 + sin(s_time * (0.5 + 1.5 * ownPulse()) * s_pulseSpeedMultiplier + look.x) * s_pulseIntensity * distanceFactor
      : 1.0;
    // and its own light, (s + 1) u^s with s three times Light Spread: the mean is kept, a few shine and most
    // are dim, as clumps of matter differ
    float spread = 3.0 * s_lightSpread;
    float lit = spread > 0.0 ? (spread + 1.0) * pow(ownLight(), spread) : 1.0;
    // The light it lays: its share of Light Energy, times the share of its move seen in front of the camera
    float opacity = max(min(depthFactor * drift.w * pulse * s_baseBrightness * lit, s_maxOpacity), s_minOpacity) * s_opacityScale * shown * did.kept;

    // Only particles within reach of the explosion are drawn (the blast's matter front)
    if (s_revealing > 0.5) {
      if (fromBlast > s_revealRadius) return;
      opacity *= min((s_revealRadius - fromBlast) / max(s_revealFeather, 1.0), 1.0);
    }
    if (opacity <= 0.0) return;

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
            opacity *= 1.0 - cut;
          } else {
            laidTo = mix(laidFrom, laidTo, cut);
            end = mix(start, end, cut);
            away.y = mix(away.x, away.y, cut);
            shareTo = mix(shareFrom, shareTo, cut);
            opacity *= cut;
          }
        }
        // A stroke the sheet stretches spreads its particle's light over its length on the surface, and one
        // it squeezes (a wall seen from above, foreshortened) gathers it, as the stamp lays a stroke's light
        start = laidOn(start, away.x, laidFrom, shareFrom);
        end = laidOn(end, away.y, laidTo, shareTo);
        // A ridden stroke stands as far away as laidOn sets it
        away = vec2(mix(away.x, laidFrom.z, shareFrom), mix(away.y, laidTo.z, shareTo));
      }
    }

    float margin = max(MIN_CLIP_MARGIN, s_lineWidth * 0.5 + 2.0);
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
      vec4 secondHole = vec4(s_companionX, s_companionY, s_companionSeen, s_companionFront);
      vec4 band = vec4(s_frontDepth, s_frontReach, s_frontLetGo, s_frontPower);
      vec2 spin = vec2(s_spinShape, s_spinTurn);
      vec2 behind = vec2(0.0);
      vec4 shifted = vec4(0.0);
      // Each end's share seen through the lens, and with Ray Image the way the holes' rays move it and the
      // share of it that is theirs, which is drawn in front
      bool imaged = s_rayImage > 0.0 && !did.sheetLaid && look.y < CLAIMED;
      vec3 eye = vec3(s_vanishX, s_vanishY, s_focal);
      // The share of each end's place that is the image's (rayNear), Ray Image's own for both
      vec2 near = vec2(0.0);
      if (imaged) near = vec2(rayNear(mainHole, secondHole, s_rayImage));
      // The hole whose second image the particle has
      int which = imagedBy(end, away.y, mainHole, secondHole, eye);
      vec4 hole = which == 0 ? mainHole : secondHole;
      vec2 across = end - hole.xy;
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
      // none is 0, as is the loop's doppler then)
      float secondShift = 0.0;
      for (int k = 0; k < jobs; k++) {
        bool primary = k < pairs;
        int by = primary ? k / 2 : which;
        bool fromStart = primary ? k != 2 * by : k != pairs;
        // The end's own b seeds the start's
        if (!fromStart) seed = 0.0;
        float stretch;
        vec3 leaving;
        vec2 move = imageShift(fromStart ? start : end, fromStart ? away.x : away.y, by == 0 ? mainHole : secondHole, eye, by == 0 ? spin : vec2(0.0), !primary, seed, !fromStart && by == which && near.y > 0.0, stretch, leaving);
        if (primary) {
          if (fromStart) shifted.xy += move;
          else shifted.zw += move;
          if (!fromStart && by == which) {
            primaryTo = move;
            primaryStretch = stretch;
            rayShift = near.x * (s_doppler * motionShift(did.motion, leaving) - did.doppler);
          }
        }
        else if (fromStart) secondFrom = move;
        else {
          secondTo = move;
          secondStretch = stretch;
          secondShift = s_doppler * motionShift(did.motion, leaving) - did.doppler;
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
        vec2 seenFrom = start + secondFrom - hole.xy;
        vec2 seenTo = end + secondTo - hole.xy;
        // A stroke the rays sweep round the ring is not drawn (rayTorn), from the centre as it is seen there
        if (!rayTorn(seenFrom, seenTo, hole.z)) {
          secondStroke = vec4(start + secondFrom, end + secondTo);
          float secondTone = did.shift + secondShift;
          secondLight = vec2(opacity * near.y * imageGain(across, secondTo, secondStretch, least) * shiftLight(secondShift, s_beam),
            did.hot ? s_discKelvin * exp2(did.heat + secondTone) : secondTone * s_shiftTint);
        }
        gain = mix(1.0, imageGain(across, primaryTo, primaryStretch, least), near.y);
      }
      // What passes straight behind a hole sweeps round its ring: a stroke the rays tear is not drawn
      if (imaged && rayTorn(shifted.xy, shifted.zw, max(s_holeSeen, s_companionSeen))) return;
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
      if (rayShift != 0.0) opacity *= shiftLight(rayShift, s_beam);
    }
    segment = vec4(start, end);
    // A disc's gas is a black body seen at its heat times the shift, whose colour the stroke takes; the rest
    // is the palette's, its colour turned by Doppler Tint for each doubling
    float tone = did.shift + rayShift;
    style = vec4(lineWidth, front ? -opacity : opacity, cut, did.hot ? 0.0 : tone * s_shiftTint);
    heat = did.hot ? s_discKelvin * exp2(did.heat + tone) : 0.0;
  }
`
