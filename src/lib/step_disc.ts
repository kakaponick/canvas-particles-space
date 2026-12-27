// A particle's disc on the picture as the rays lay it, and the edges that cut it, the picture's and a hole's before the
// sheet; field_step.ts joins it before step_stroke.ts, whose seenStroke and stroke read it

export const DISC_GLSL = `  // The sine of the most an image's stroke reaches round a hole's centre each way past its end (imageShape): a
  // forty-eighth of a turn, whose chord stands off the ring by 0.86% of the image's distance from the centre
  const float ARC_SINE = ${Math.sin(Math.PI / 24).toFixed(8)};

  // A stroke is cut to the picture and at least this margin round it, in CSS pixels: wide enough to hide its ends, and as
  // wide as a camera in motion sees past the picture's sides (layMotionLens of camera_motion.ts)
#define MIN_CLIP_MARGIN s_clipMargin

  // The disc of a body seen from afar: width as 1 / z from the camera, so at a steady brightness light as area, the
  // inverse square (law: scripts/laws/light.mjs, "A particle's light falls as the inverse square of its distance").
  // - "size": its width at the hole's depth (s_holeDepth) straight ahead, CSS pixels
  // - "away": its depth at the two ends of its move, in shares of the hole's; "seen": where its end stands off the
  //   picture's middle, in focal lengths
  // - "fade" (Depth Fade): the power of the inverse square in multiples of nature's, 1 nature's: the light of each
  //   pixel of the disc goes as its area to the power fade - 1, read as the share of the hole's depth
  // - "least" (Min Size): a narrower disc is drawn that wide, its light spread over it, as the stamp does below a
  //   pixel: a body smaller than the least footprint keeps its light
  // Returns the width drawn, the share of the light Depth Fade gives each pixel, and the share the spread leaves.
  // Over a move at a steady pace from z0 to z1 the inverse square's mean is 1 / (z0 z1): the disc is that wide and lays
  // the frame's light whole. Off the middle a flat picture stretches a body's image along the line from its middle by D
  // / z, D its distance: its area goes as D / z^3, and the disc takes that area.
  // A simplification, yes of 11.12.2026 by the operator's standing word of 09.12.2026: drawn round, of the ellipse's
  // area, where the stretch makes it an ellipse D / z as long along the line from the middle as across. Left out: the
  // ellipse's shape (its light is whole). Stops holding: off the middle, the stretch 1.52 at the corners of a 16:9
  // frame (the focal length half its long side), seen only on a disc some pixels wide. Nature's would cost the stamp
  // (stroke_shaders.ts) an ellipse turned to each stroke, its fragment's chords taken through a stretched disc on every
  // pixel, and two floats more a particle
  vec3 footprint (vec2 away, vec2 seen, float size, float least, float fade) {
    float width = size * inversesqrt(max(away.x * away.y, 1e-12) * inversesqrt(1.0 + dot(seen, seen)));
    float bright = 1.0;
    if (fade != 1.0) bright = pow(width / size, 2.0 * (fade - 1.0));
    float wide = max(width, least);
    return vec3(wide, bright, width < wide ? (width / wide) * (width / wide) : 1.0);
  }

  // CSS pixels, at the hole's depth
  float ownSize () {
    float size = s_particleSize;
    if (s_particleSizeSpread > 0.0) size *= exp2(s_particleSizeSpread * (2.0 * ownWidth() - 1.0));
    return size;
  }

  // The disc a particle draws, its move ending at "end" on the screen, standing "away" at its ends (CSS pixels seen
  // straight on)
  vec3 discOf (vec2 away, vec2 end) {
    return footprint(away / s_focal, (end - vec2(s_vanishX, s_vanishY)) / s_focal, ownSize(), s_particleSizeMin, s_depthFade);
  }

  // The stroke a body's image is drawn as, the image as the rays lay it (docs/scene/front.md, "The image"). Lensing
  // keeps surface brightness (I / nu^3, the shift aside), so the image is the body's disc across its ray mapped by the
  // rays: an ellipse "axes.x" CSS pixels round the hole's centre "centre" on the picture and "axes.y" along the line
  // from it, every pixel of it as bright as the body. Its light is "light" times the body's, the light the stroke's
  // opacity lays over a disc "width" wide.
  // The stroke: its ends pushed apart along the longer axis (round the centre or along the line from it), each the way
  // of the stroke's own move along that axis; its width makes the stamp's capsule as large as the area the ellipse
  // sweeps over the frame along the move, the exposure a moving body leaves on each pixel it passes (a capsule c wide
  // whose ends stand L apart covers c L + pi c^2 / 4; the ellipse sweeps its own area and its width across the move
  // times the move).
  // Returns the ends; "drawn" gets the width and the multiple of the opacity the stamp is handed, light x (width /
  // drawn width)^2, so each pixel the stamp covers takes the body's.
  // A simplification, yes of 15.12.2026 and 16.12.2026 by the operator's standing word of 09.12.2026. Left out: the
  // arc's curve, a straight capsule standing for an ellipse bent round the ring; the shear of a map of the rays that
  // turns the ellipse off the line from the centre; and the shape of the swept ellipse, one capsule of the swept area
  // along the move and the push, where an image long round the centre that moves along the line from it sweeps a band
  // as wide as its long axis (its light on each pixel the same on the mean, laid on a shorter, wider dash). Stops
  // holding: an image stretched round the centre past ARC_SINE of its distance from it each way, near the Einstein ring
  // and the shadow's edge: its capsule is held to that length and widened to the ellipse's area, a shorter, wider dash
  // of the body's surface brightness, its chord off the ring by up to 0.86% of that distance; an image under a pixel
  // wide looks the same either way. Nature's law would cost: a particle's image drawn in slices round the ring as a
  // line's is (pieceSlice of line_shaders.ts), a quad of the stamp a slice for every image of every particle, and the
  // stamp's chords through an ellipse
  vec4 imageShape (vec2 from, vec2 to, vec2 centre, vec2 axes, float light, float width, out vec2 drawn) {
    drawn = vec2(width, light);
    if (!(light > 0.0) || !(axes.x > 0.0) || !(axes.y > 0.0) || !(width > 0.0)) return vec4(from, to);
    vec2 offset = to - centre;
    float apart = length(offset);
    vec2 outward = apart > 0.0 ? offset / apart : vec2(1.0, 0.0);
    bool aroundCentre = axes.x >= axes.y;
    vec2 axis = aroundCentre ? vec2(-outward.y, outward.x) : outward;
    // Each end's push, half of pi / 4 of the length the longer axis adds: round the centre at most ARC_SINE of the
    // image's distance from it, along the line from it at most to the centre
    float reach = min(0.39269908 * abs(axes.x - axes.y), apart * (aroundCentre ? ARC_SINE : 1.0));
    vec2 move = to - from;
    float way = dot(move, axis) < 0.0 ? -reach : reach;
    vec2 ends = 2.0 * axis * way + move;
    // A convex shape carried along its move m sweeps its area plus its width across m times |m|, that product here
    // sqrt((axes.x (m . outward))^2 + (axes.y (m . round))^2). The stamp spreads the light over its capsule, so a
    // capsule smaller than the area swept lays each pixel brighter than the body: an image long round the centre that
    // moves along the line from it (matter falling in past the ring), drawn as a narrow dash, would be the long axis
    // over the narrow one too bright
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

  // The primary image of a body beside a pair: its own hole's rays draw its disc out "round" times round that hole's
  // centre "own" and make its area "area" times what it was, and "beyond" is what the other hole's make of it past that,
  // round the centre "other" (x) and in area (y). The two come back with the other's in them, the ellipse about the
  // centre handed back: the hole's that draws it out the more, what the other makes of its area taken alike both ways.
  // A simplification, the operator's yes under the standing word of 09.12.2026, taken 27.12.2026. What it leaves out:
  // how the two holes' stretches turn the ellipse between them, each along its own way. Where it stops holding: an
  // image both draw out about as much, a dash of the right area and light turned by up to the angle between the two
  // ways. What nature's law would cost: the two maps multiplied and the long axis of what they make solved for, two
  // roots and an arctangent for every image of every particle beside a pair
  vec2 pairedImage (vec2 own, vec2 other, vec2 beyond, inout float round, inout float area) {
    // (how many times longer one way than the other each hole's rays leave a disc)
    float drawnOut = round * round / max(area, 0.000001);
    float beyondOut = beyond.x * beyond.x / max(beyond.y, 0.000001);
    bool byOther = max(beyondOut, 1.0 / max(beyondOut, 0.000001)) > max(drawnOut, 1.0 / max(drawnOut, 0.000001));
    round = byOther ? beyond.x * sqrt(area) : round * sqrt(beyond.y);
    area *= beyond.y;
    return byOther ? other : own;
  }

#if STEP_SHEET
  // What rides the sheet over the picture is hidden where it passes behind a hole: cuts the stroke of a rider to what is
  // seen of it, "tone" its colour's number in the second image's place, false for one hidden whole. A stroke in on one
  // side and out on the other is drawn as two, the last in the second image's place, which nothing on the sheet has. A
  // simplification, the operator's yes under the standing word of 09.12.2026, taken 23.12.2026: at Ray Image 0,
  // which draws no second strokes, such a stroke is drawn as the longer of its two ends alone. Left out: the
  // shorter end, under half the stroke, with its light. Where it stops holding: at Ray Image 0 only, for a stroke
  // longer than its way behind the shadow, which one L px long is within L^2 / (8 R) px of the outline of a shadow
  // R px in radius (0.2 px for 10 px at 54) and anywhere can be at L over 2 R. Nature's law would cost: the second
  // strokes' draw of the whole field there too, 6 us a frame at 22 000 particles on the sheet (the stamp 27.1 and
  // 27.2 us with it, 21.0 and 21.5 without; RTX 3070, 1080p, bench.mjs passes). Behind two holes: hiddenWithin
  bool riderSeen (inout vec2 start, inout vec2 end, vec2 away, vec4 mainHole, vec4 secondHole, vec4 spin, float width, float tone, inout float opacity) {
    vec2 hidden = hiddenWithin(start, end, away, mainHole, spin.xy, u_ride_body);
    if (secondHole.z > 0.0) {
      vec2 other = hiddenWithin(start, end, away, secondHole, spin.zw, 1.0);
      hidden = vec2(min(hidden.x, other.x), max(hidden.y, other.y));
    }
    if (hidden.y <= hidden.x) return true;
    float past = 1.0 - hidden.y;
    bool lastAlone = hidden.x <= 0.0 || (s_rayImage <= 0.0 && past > hidden.x);
    vec2 entry = mix(start, end, hidden.x);
    vec2 leave = mix(start, end, hidden.y);
    if (!lastAlone && past > 0.0 && s_rayImage > 0.0) {
      secondStroke = vec4(leave, end);
      secondLight = vec3(opacity * past, tone, width);
    }
    opacity *= lastAlone ? past : hidden.x;
    if (lastAlone) start = leave;
    else end = entry;
    return opacity > 0.0;
  }
#endif

  // Whether stroke would clip all of it away, by the margin it clips to: a loop that finds it so leaves its light,
  // shifts and image alone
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
