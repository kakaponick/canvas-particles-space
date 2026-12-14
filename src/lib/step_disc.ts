// A particle's disc on the picture and the picture's edges (field_step.ts joins it before step_stroke.ts): how wide
// and how bright a body seen from afar is drawn at its depth (footprint, discOf), and whether a stroke lies off the
// picture or how much of it is left inside (offPicture, clipAgainst), which seenStroke and stroke read

export const DISC_GLSL = `  // A stroke is cut to the picture and at least this margin round it, in CSS pixels, wide enough to hide
  // its ends
  const float MIN_CLIP_MARGIN = 4.0;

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
`
