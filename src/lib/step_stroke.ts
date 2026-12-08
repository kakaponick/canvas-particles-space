// The picture: the stroke a particle that moved draws this frame (field_step.ts joins it). seenStroke is
// how the 3D camera sees a move, through its pose now and in the frame before; stroke gives the move its
// width and its opacity by its own speed on the screen, lays what lives on the sheet on the surface
// (RIDE_GLSL of sheet_glsl.ts), cuts it to the picture and sorts it into the layer in front of the
// holes or behind them (BEHIND_GLSL). Both take what the particle's loop hands on, Stepped of step_record.ts

export const STROKE_GLSL = `  // A stroke is cut to the picture and at least this margin round it, in CSS pixels, wide enough to hide
  // its ends
  const float MIN_CLIP_MARGIN = 4.0;
  // Strokes are cut where they pass this close in front of the 3D camera, in scene units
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

  // How the 3D camera sees a particle that went from "from" to "at" in this step: its stroke from where it
  // stood, through the camera of the frame before, to where it stands, through this one, cut where it
  // crosses the near plane; and its own move on the screen, from "ownFrom" to where it stands, both through
  // the camera of this frame, so a camera that turns or moves lights nothing that stands still (where either
  // is nearer than the near plane, the stroke's own length stands in for it). Writes the stroke's ends, its
  // distances and that move into "did", what the loop hands on, and gives where the particle stands as this
  // camera sees it; false for a stroke that is not seen, has no length or lies off the picture
  bool seenStroke (vec3 from, vec3 ownFrom, vec3 at, inout Stepped did, out vec3 seenTo) {
    float pivot = s_holeDepth;
    vec3 offset = vec3(u_pose[0].w, u_pose[1].w, u_pose[2].w);
    vec3 fromPivot = vec3(from.xy, from.z - pivot);
    vec3 seenFrom = vec3(dot(u_poseFrom[0].xyz, fromPivot), dot(u_poseFrom[1].xyz, fromPivot), dot(u_poseFrom[2].xyz, fromPivot)) +
      vec3(u_poseFrom[0].w, u_poseFrom[1].w, u_poseFrom[2].w);
    vec3 atPivot = vec3(at.xy, at.z - pivot);
    seenTo = vec3(dot(u_pose[0].xyz, atPivot), dot(u_pose[1].xyz, atPivot), dot(u_pose[2].xyz, atPivot)) + offset;
    vec3 ownPivot = vec3(ownFrom.xy, ownFrom.z - pivot);
    vec3 seenWas = vec3(dot(u_pose[0].xyz, ownPivot), dot(u_pose[1].xyz, ownPivot), dot(u_pose[2].xyz, ownPivot)) + offset;
    float own = seenWas.z >= NEAR && seenTo.z >= NEAR ? length(seenTo.xy / seenTo.z - seenWas.xy / seenWas.z) * s_focal : -1.0;
    if (seenFrom.z < NEAR || seenTo.z < NEAR) {
      if (seenFrom.z < NEAR && seenTo.z < NEAR) return false;
      float cut = (NEAR - seenFrom.z) / (seenTo.z - seenFrom.z);
      if (seenFrom.z < NEAR) seenFrom = vec3(seenFrom.xy + (seenTo.xy - seenFrom.xy) * cut, NEAR);
      else seenTo = vec3(seenFrom.xy + (seenTo.xy - seenFrom.xy) * cut, NEAR);
    }
    vec2 vanish = vec2(s_vanishX, s_vanishY);
    vec2 start = seenFrom.xy * (s_focal / seenFrom.z) + vanish;
    vec2 end = seenTo.xy * (s_focal / seenTo.z) + vanish;
    if (end == start || offPicture(start, end)) return false;
    if (own < 0.0) own = length(end - start);
    did.moved = true;
    did.start = start;
    did.end = end;
    did.away = vec2(seenFrom.z, seenTo.z) / (pivot / s_focal);
    did.own = own;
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

  // The stroke of a particle that moved, as its loop handed it on ("did"): from "start" to "end" on the
  // screen, "away" from the camera at its two ends (CSS pixels seen straight on), "distanceFactor" of the way
  // to the far end of the field. On the sheet it lies where the surface does over its two places in the main
  // hole's equator ("inFrom", "inTo"), as far as it rides there. "own" is how far the particle itself moved
  // on the screen, whatever the camera did, and "fromBlast" its distance from the blast, both in CSS pixels;
  // its light comes shifted by the doublings its loop found. An end of a stroke nearer
  // the camera than the nearer black hole (s_frontAway, 0 in the flat mode) is in front of the holes, and
  // within Front Depth behind that it stays in front while the share seen through the lens there is below
  // the particle's own (ownShare). The renderer draws what is in front into the layer the lens does not
  // bend: the opacity is written below 0 when the start is in front, and a stroke whose two ends are on two
  // sides crosses to the other layer where the boundary passes between them. With Ray Image an end within
  // Image Reach of a hole is drawn in front whatever its depth, where the hole's rays show it: its primary
  // image (rayMove in BEHIND_GLSL; ray_image.ts holds the law). What a shape holds is laid on the screen
  // where the shape has it, and what lives on the sheet on a diagram's surface: the rays move neither
  void stroke (Stepped did) {
    vec2 start = did.start;
    vec2 end = did.end;
    vec2 away = did.away;
    float distanceFactor = did.farShare;
    vec3 inFrom = did.rideFrom;
    vec3 inTo = did.rideTo;
    float shown = did.shown;
    float own = did.own;
    float fromBlast = did.fromBlast;
    float depthFactor = 1.0 - distanceFactor * s_depthFade;
    float lineWidth = max((1.0 - distanceFactor) * s_lineWidth, s_minLineWidth);
    // Each particle is its own width, 2 to the power of Size Spread times its number between -1 and 1
    if (s_sizeSpread > 0.0) lineWidth *= exp2(s_sizeSpread * (2.0 * ownWidth() - 1.0));
    float pulse = s_pulseIntensity != 0.0
      ? 1.0 + sin(s_time * (0.5 + 1.5 * ownPulse()) * s_pulseSpeedMultiplier + look.x) * s_pulseIntensity * distanceFactor
      : 1.0;
    // and its own light, (s + 1) u^s with s three times Light Spread: the mean is kept, a few shine and most
    // are dim, so a crowd stamped brighter-of-two shows its grain instead of its brightest particle everywhere
    float spread = 3.0 * s_lightSpread;
    float lit = spread > 0.0 ? (spread + 1.0) * pow(ownLight(), spread) : 1.0;
    float opacity = max(min(depthFactor * drift.w * pulse * s_baseBrightness * lit, s_maxOpacity), s_minOpacity) * s_opacityScale * shown;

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
          if (laidFrom.z < laidTo.z) {
            laidFrom = mix(laidFrom, laidTo, cut);
            start = mix(start, end, cut);
            away.x = mix(away.x, away.y, cut);
            shareFrom = mix(shareFrom, shareTo, cut);
          } else {
            laidTo = mix(laidFrom, laidTo, cut);
            end = mix(start, end, cut);
            away.y = mix(away.x, away.y, cut);
            shareTo = mix(shareFrom, shareTo, cut);
          }
        }
        float flown = length(end - start);
        start = laidOn(start, away.x, laidFrom, shareFrom);
        end = laidOn(end, away.y, laidTo, shareTo);
        // A stroke the sheet stretches spreads the light of its own move over its length, and one it squeezes
        // (a wall seen from above, foreshortened) crowds as many strokes into the place, so each keeps as
        // much less: the sheet's surface stays as bright as the matter on it (Ride Keeps Light)
        float laid = length(end - start);
        if (s_rideStretch > 0.0 && laid != flown) opacity *= pow(min(flown, laid) / max(max(flown, laid), 0.000001), s_rideStretch);
        // A ridden stroke stands as far away as laidOn sets it
        away = vec2(mix(away.x, mix(away.x, laidFrom.z, u_ride_shared), shareFrom), mix(away.y, mix(away.y, laidTo.z, u_ride_shared), shareTo));
        // Both ends of a ridden stroke are seen through the sheet as it lies now, so its length is the move
        own = mix(own, length(sheetScreen(laidTo) - sheetScreen(laidFrom)), 0.5 * (shareFrom + shareTo));
      }
    }

    // Brightness is set by the particle's own speed: the strokes are stamped with the brighter-of-two
    // blend, so overlapping stamps of a slow particle do not add up and its edge stays sharp. The speed is
    // taken per 60 Hz frame, so the result is the same at any refresh rate, and Speed Glow bends the link
    float reference = own / max(s_frameScale, 0.0001);
    float glow = max(reference / (reference + s_speedKnee), 0.000001);
    if (s_speedGlow != 1.0) glow = pow(glow, s_speedGlow);
    opacity *= glow;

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
    }
    bool front = false;
    float cut = 0.0;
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
      vec3 ray = vec3(s_rayImage, s_rayReach, s_frontLetGo);
      for (int i = 0; i < 2; i++) {
        vec2 at = i == 0 ? start : end;
        float depth = i == 0 ? away.x : away.y;
        vec3 by = vec3(0.0);
        if (imaged) {
          by = rayMove(at, depth, mainHole, secondHole, eye, ray, spin);
          if (i == 0) shifted.xy = by.xy;
          else shifted.zw = by.xy;
        }
        // An end that is the image's whole is in front whatever the lens would take of it
        float share = 0.0;
        if (by.z < 1.0) share = behindShare(depth, at, mainHole, secondHole, band, spin) * (1.0 - by.z);
        if (i == 0) behind.x = share;
        else behind.y = share;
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
    }
    segment = vec4(start, end);
    style = vec4(lineWidth, front ? -opacity : opacity, cut, did.shift);
  }
`
