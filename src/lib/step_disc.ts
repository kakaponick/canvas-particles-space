// A particle's disc on the picture and the picture's edges (field_step.ts joins it before step_stroke.ts): how wide
// and how bright a body seen from afar is drawn at its depth (footprint, discOf), and whether a stroke lies off the
// picture or how much of it is left inside (offPicture, clipAgainst), which seenStroke and stroke read

export const DISC_GLSL = `  // The sine of the most an image's stroke reaches round a hole's centre each way past its end (imageShape): a
  // forty-eighth of a turn, whose chord stands off the ring by 0.86% of the image's distance from the centre
  const float ARC_SINE = ${Math.sin(Math.PI / 24).toFixed(8)};

  // A stroke is cut to the picture and at least this margin round it, in CSS pixels, wide enough to hide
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

  // A particle's own width at the hole's depth, CSS pixels: Size, and each particle its own width, 2 to the power of
  // Size Spread times its number between -1 and 1
  float ownSize () {
    float size = s_particleSize;
    if (s_particleSizeSpread > 0.0) size *= exp2(s_particleSizeSpread * (2.0 * ownWidth() - 1.0));
    return size;
  }

  // The disc a particle "did" draws, its move ending at "end" on the screen and standing "away" (CSS
  // pixels seen straight on) at its ends: its own width (ownSize) at its depth (footprint)
  vec3 discOf (vec2 away, vec2 end) {
    return footprint(away / s_focal, (end - vec2(s_vanishX, s_vanishY)) / s_focal, ownSize(), s_particleSizeMin, s_depthFade);
  }

  // An image of a body as the rays lay it (docs/scene/front.md, "The image"): lensing keeps a body's surface
  // brightness (I / nu^3, the shift aside), so its image is the body's disc across its ray mapped by the rays, an
  // ellipse "axes.x" CSS pixels round the hole's centre "centre" on the picture and "axes.y" along the line from it,
  // every pixel of it as bright as the body. Its light is "light" times the body's, the light the stroke's opacity
  // lays over a disc "width" wide. The stroke is drawn so: as wide as the ellipse's narrower axis, its ends pushed
  // apart along the longer, round the centre or along the line from it, each way of the stroke's own move along that
  // axis, and as wide as makes the capsule the stamp lays as large as the area the ellipse sweeps over the frame along
  // the stroke's move (a capsule c wide whose ends stand L apart covers c L + pi c^2 / 4; the ellipse sweeps its own
  // area and its width across the move times the move), the exposure a moving body leaves on each pixel it passes.
  // Comes back the stroke's ends, and in "drawn" the width it is drawn at and the multiple
  // of the opacity the stamp is handed, the image's light over the drawn width's share of "width" squared, so each
  // pixel the stamp covers takes the body's.
  // A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is
  // taken as recommended), 15.12.2026 and 16.12.2026. What it leaves out: the arc's curve, a straight capsule standing
  // for an ellipse bent round the ring, and a map of the rays that turns the ellipse off the line from the centre
  // (shear); and the shape of the swept ellipse, one capsule along the move and the push whose area is the swept
  // area's, where an image long round the centre that moves along the line from it sweeps a band as wide as its long
  // axis (its light on each pixel the same on the mean, laid on a shorter, wider dash). Where it stops holding: an image stretched round the centre past ARC_SINE of its distance from it each
  // way, near the Einstein ring and the shadow's edge, whose capsule is held to that length and widened to the
  // ellipse's area, a shorter, wider dash of the body's surface brightness, its chord off the ring by up to 0.86% of
  // that distance; an image under a pixel wide looks the same either way. What nature's law would cost: a particle's
  // image drawn in slices round the ring as a line's is (pieceSlice of line_shaders.ts), a quad of the stamp a slice
  // for every image of every particle, and the stamp's chords through an ellipse
  vec4 imageShape (vec2 from, vec2 to, vec2 centre, vec2 axes, float light, float width, out vec2 drawn) {
    drawn = vec2(width, light);
    if (!(light > 0.0) || !(axes.x > 0.0) || !(axes.y > 0.0) || !(width > 0.0)) return vec4(from, to);
    vec2 offset = to - centre;
    float apart = length(offset);
    vec2 outward = apart > 0.0 ? offset / apart : vec2(1.0, 0.0);
    bool aroundCentre = axes.x >= axes.y;
    vec2 axis = aroundCentre ? vec2(-outward.y, outward.x) : outward;
    // How far each end is pushed: half of pi / 4 of the length the longer axis adds, round the centre no farther than
    // ARC_SINE of the image's distance from it, along the line from it no farther than the centre
    float reach = min(0.39269908 * abs(axes.x - axes.y), apart * (aroundCentre ? ARC_SINE : 1.0));
    vec2 move = to - from;
    float way = dot(move, axis) < 0.0 ? -reach : reach;
    vec2 ends = 2.0 * axis * way + move;
    // The area the ellipse sweeps over the frame, its own and its width across its move times the move (a convex
    // shape carried along a line): sqrt((axes.x (m . outward))^2 + (axes.y (m . round))^2), the width across m times
    // |m|. The stamp spreads the light over its capsule, so a capsule smaller than the area swept lays each pixel
    // brighter than the body: an image long round the centre that moves along the line from it, matter falling in
    // past the ring, was drawn as a narrow dash the long axis over the narrow one too bright (16.12.2026)
    float across = length(vec2(axes.x * dot(move, outward), axes.y * dot(move, vec2(-outward.y, outward.x))));
    float area = 0.78539816 * axes.x * axes.y + across;
    // The width whose capsule, its ends that far apart, is as large as that area: the narrower axis where the image
    // moves along its longer one and the reach is whole, wider where it is held or the move crosses the longer axis
    // (the root taken so that no difference of near numbers is)
    float span = length(ends);
    float wide = max(2.0 * area / (sqrt(span * span + 3.14159265 * area) + span), 0.001);
    drawn = vec2(wide, light * (width / wide) * (width / wide));
    if (!(reach > 0.0)) return vec4(from, to);
    return vec4(from - axis * way, to + axis * way);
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
