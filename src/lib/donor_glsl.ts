// Shader of the pass that draws a close pair's neighbour, the gas it loses and the disc that gas falls through
// (numbers, and what is law and what is laid: donor.ts; the pass: donor_pass.ts).
//
// Each pixel's ray is followed through the pair's frame, the body fed at 0, the neighbour's middle at (1, 0, 0):
// - the neighbour: a surface of Roche's potential, found by the potential's slope, its face a black body's by the pull
//   there, by the heat the body fed throws on it past the disc's shadow, and by boiling cells and spots
// - the gas, marched in steps as long as it is thick there: the disc, the stream and the splash where it lands, each
//   opaque by its depth, and the gas the body's field lifts off the disc's inner edge and drops on its magnetic poles
// The ray is light's own path in the body's gravity, so the disc's far side stands up behind the body. Where the pair feeds the
// centre, what lies past the body fed is written apart from what lies before it, as a supernova's is, so the body stands between
// (body_layer.ts). A pair elsewhere is written whole over the bodies of the list, each ray up to the nearest of them in its way
// (system_pass.ts), the body fed among them.

import { STAR_LIGHT_GLSL } from './black_body'
import { PATH_POINTS } from './donor'
import { declareRows, type UniformRows } from './uniform_rows'

export const DONOR_ROWS = {
  // Where the picture's rays start: the camera's axis on the target, device pixels, the focal length, and the height
  dnView: ['axis.x', 'axis.y', 'focal', 'height'],
  // The body fed: its Schwarzschild radius in the distance between the two, and the same where it bends light (0 = the lens off)
  dnBody: ['well', 'bend'],
  // The neighbour's share of both masses, the first point, the potential there, the pull at the neighbour's pole
  dnPair: ['share', 'first', 'level', 'pole'],
  // The neighbour's light and the light of all that is drawn, heat, the heat the body fed throws on it at the distance between them, its spots
  dnStar: ['light', 'kelvin', 'heated', 'spots'],
  // The disc's edges, how thick it is against its radius at the outer one, its light
  dnDisc: ['inner', 'outer', 'thick', 'light'],
  // The disc's heat at its outer edge, its lumps, its gas's clock (radians turned at the inner edge), the stream's light
  dnGas: ['kelvin', 'lumps', 'clock', 'stream'],
  // The body's north magnetic pole in the pair's frame, and the light of the gas that falls on it
  dnFall: ['pole.x', 'pole.y', 'pole.z', 'light'],
  // The side of the centre a pair elsewhere is laid on, -1 behind and 1 before (0: it feeds the centre); the nearest the camera
  // sees, in the distance between the two, which the bodies' depth is counted from (rayOrder); and what the camera's own climb out
  // of the holes' wells makes of its light; and how far the neighbour reaches from its middle on the side turned from the body fed
  dnLaid: ['side', 'near', 'climb', 'reach']
} as const satisfies UniformRows

// The most steps a ray takes: some 30 through empty space, 60 through the disc seen slanted, near all of them along its plane
const STEPS = 260
// Kepler's turn winds the gas's eddies without end: two sets, each begun anew every WOUND radians of the inner edge's
// turn and faded out before that, so what is seen is always fresh and trailing
const WOUND = 11

// The potential the neighbour is shaped by, by the row dnPair, which its ground reads too (donor_ground.ts)
export const WELL_GLSL = `  // Roche's potential, which grows toward either body
  float well (vec3 p) {
    vec2 off = p.xy - vec2(u_dnPair_share, 0.0);
    return (1.0 - u_dnPair_share) / length(p) + u_dnPair_share / length(p - vec3(1.0, 0.0, 0.0)) + 0.5 * dot(off, off);
  }
`

export const donorFragment = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler3D;
  layout(location = 0) out vec4 far;
  layout(location = 1) out vec4 near;
${declareRows(DONOR_ROWS)}
  // The camera from the body fed, and its right, down and ahead, in the pair's frame
  uniform vec3 u_dnEye;
  uniform vec3 u_dnRight;
  uniform vec3 u_dnDown;
  uniform vec3 u_dnAhead;
  uniform float u_dnPath[${PATH_POINTS}];
  uniform sampler3D u_dnVolume;
  uniform highp sampler2DArray u_systemDepth; // how far off the nearest body of the list is
  uniform highp sampler2DArray u_systemSide;  // the share of a pixel that is a body's behind the centre, and that is any body's
  const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
  const float TAU = 6.283185307;

${STAR_LIGHT_GLSL}
  // A black body's colour at "kelvin", as bright as the fourth root of its light beside one of 5800 K: no exposure holds
  // a red star and a disc's inner edge both
  vec3 hotLight (float kelvin) {
    vec3 light = starLight(kelvin);
    return light * pow(max(dot(light, LUMA), 1e-5), -0.75);
  }
  // The take of molecules and thick cool gas from the light, blue first: full at 0, none at 1
  vec3 warm (float hot) { return pow(vec3(1.15, 0.50, 0.17), vec3(1.0 - hot)); }
  // How large the neighbour is, over one of 0.7 times the body fed, which its cells and its air were drawn at
  float starSize () { return (1.0 - u_dnPair_first) / 0.46; }
  vec4 eddy (vec3 at, float level) { return textureLod(u_dnVolume, at, level); }

${WELL_GLSL}  // and its slope
  vec3 slope (vec3 p) {
    vec3 q = p - vec3(1.0, 0.0, 0.0);
    float a = length(p), b = length(q);
    return -(1.0 - u_dnPair_share) * p / (a * a * a) - u_dnPair_share * q / (b * b * b) + vec3(p.x - u_dnPair_share, p.y, 0.0);
  }

  // How far outside the neighbour's surface a place is, by the slope of the potential, whose length is "pull". On the other side of the
  // first point it is not the neighbour's ("beside"); and far out the turning frame lifts the potential past the surface's again, right
  // behind a light neighbour: it reaches no farther from its middle than its far end does there, and than the first point before it
  float outside (vec3 p, float pull, float beside) {
    return max(max((u_dnPair_level - well(p)) / max(pull, 0.05), beside), length(p - vec3(1.0, 0.0, 0.0)) - (p.x > 1.0 ? u_dnLaid_reach : 1.0 - u_dnPair_first));
  }

  float thickAt (float r) { return u_dnDisc_thick * r * pow(max(r, 1e-3) / u_dnDisc_outer, 0.125); }

  vec3 starFace (vec3 p, vec3 up, float pull, vec3 way, float pixel) {
    float square = clamp(-dot(up, way), 0.0, 1.0);
    vec3 q = (p - vec3(1.0, 0.0, 0.0)) / starSize();
    // Boiling: sheets of cells drifting through each other, broad cells of many small ones
    vec3 drift = vec3(0.0031, 0.0043, 0.0026) * u_dnGas_clock;
    float level = clamp(log2(pixel / starSize() * 9.0 * 128.0), 0.0, 5.0);
    vec4 broad = eddy(q * 0.62 + 0.31, 0.0);
    vec4 wide = eddy(q * 1.55 + 0.035 * broad.xyz + drift, max(level - 2.5, 0.0));
    vec4 fine = eddy(q * 4.1 + 0.05 * wide.xyz - 1.7 * drift, max(level - 1.1, 0.0));
    vec4 grain = eddy(q * 9.7 + 0.06 * fine.xyz + 3.1 * drift, level);
    // Bright rising cells, dark sinking lanes: the creases of |noise|
    vec4 speck = eddy(q * 21.0 + 0.05 * grain.xyz - 5.0 * drift, level + 1.1);
    float lanes = 0.70 * (fine.b - 0.34) + 1.05 * (grain.b - 0.34) + 0.95 * (speck.b - 0.34) + 0.45 * (wide.b - 0.34) + 0.5 * (broad.r - 0.5);
    // Spots: a dark heart and a paler rim combed outward, in the two belts a fast star wears them in
    float belt = exp(-pow((abs(q.z) - 0.17) / 0.11, 2.0));
    float mark = broad.g + 0.30 * (wide.g - 0.5) + 0.16 * (fine.g - 0.5) + 0.09 * belt;
    float rim = smoothstep(0.600, 0.640, mark) * u_dnStar_spots, heart = smoothstep(0.650, 0.690, mark) * u_dnStar_spots;
    // Von Zeipel's law with a convective star's exponent (Lucy 1967): cooler where the pull is weak, at the drop's tip
    float own = u_dnStar_kelvin * pow(clamp(pull / u_dnPair_pole, 0.002, 2.0), 0.08);
    own *= 1.0 + 0.30 * lanes - 0.13 * rim * (1.0 + 1.6 * (grain.r - 0.5)) - 0.17 * heart;
    // Toward the limb the cells' walls show over their lanes as a bright net
    own *= 1.0 + 0.10 * (1.0 - square) * smoothstep(0.40, 0.62, wide.g + 0.5 * (grain.b - 0.34));
    // The body fed heats the side that faces it, but for what stands in its disc's shadow
    float away = length(p);
    float met = max(dot(up, -p) / away, 0.0);
    float rise = abs(p.z) / away;
    float shade = smoothstep(1.1 * u_dnDisc_thick, 3.0 * u_dnDisc_thick, rise + 0.012 * (fine.r - 0.5));
    shade = mix(1.0, shade, min(u_dnDisc_light, 1.0));
    float thrown = u_dnStar_heated * sqrt(sqrt(met * shade)) / sqrt(away) * (1.0 + 0.16 * lanes);
    float kelvin = sqrt(sqrt(own * own * own * own + thrown * thrown * thrown * thrown));
    // Eddington's grey air: the slanted ray comes from higher up, where it is cooler
    kelvin *= sqrt(sqrt(0.5 + 0.75 * square)) / 1.0574;
    vec3 light = hotLight(kelvin);
    // Extra contrast of cells: their heat alone would hardly show
    float lit = dot(light, LUMA);
    light *= pow(max(lit / dot(hotLight(u_dnStar_kelvin), LUMA), 0.02), 0.9);
    light *= warm(smoothstep(3300.0, 7600.0, kelvin));
    return 0.60 * light * mix(vec3(0.40, 0.20, 0.11), vec3(1.0), pow(square, 0.55));
  }

  // What stands over its limb: a red skin with jets of gas on it, and its thin hot air
  vec3 starAir (vec3 p, vec3 up, float gap) {
    vec3 q = normalize(p - vec3(1.0, 0.0, 0.0));
    vec4 tall = eddy(q * 0.73 + vec3(0.0, 0.0, 0.002 * u_dnGas_clock) + 0.2, 0.0);
    vec4 slim = eddy(q * 2.7 + 0.05 * tall.xyz + gap / starSize() * 0.9 - 0.004 * u_dnGas_clock, 0.0);
    gap /= starSize();
    float jet = 0.0045 * (0.4 + 1.6 * slim.b);
    vec3 red = vec3(1.0, 0.24, 0.10);
    // None at the tip, where the gas runs off as the stream
    return (red * (0.75 * exp(-gap / jet)) + hotLight(u_dnStar_kelvin) * 0.085 * exp(-gap / 0.014) * (0.5 + tall.r)) * smoothstep(u_dnPair_first + 0.03 * starSize(), u_dnPair_first + 0.12 * starSize(), p.x);
  }

  // The disc's gas at a place: how dense against its even middle, and how far from even its eddies are
  vec2 discGas (float r, float angle, float high, float level) {
    float log_ = log(r / u_dnDisc_inner);
    float rate = pow(r / u_dnDisc_inner, -1.5);
    float lumps = 0.0;
    for (int k = 0; k < 2; k++) {
      float life = u_dnGas_clock / ${WOUND}.0 + 0.5 * float(k);
      float aged = fract(life), born = floor(life);
      float weight = 1.0 - abs(2.0 * aged - 1.0);
      // Drawn out along the turn, and leaned back as a spiral before it winds
      float turned = (angle - rate * (aged - 0.25) * ${WOUND}.0 + 2.1 * log_) / TAU;
      vec3 at = vec3(1.30 * log_ + 0.37 * born, turned * 2.0 + 0.61 * born + 0.27 * float(k), 0.055 * high + 0.19 * born);
      vec4 wide = eddy(at, max(level - 1.5, 0.0));
      vec4 fine = eddy(vec3(at.x * 3.0 + 0.03 * wide.r, at.y * 2.0 + 0.02 * wide.g, at.z * 1.8 + 0.4), level);
      float own = (wide.r - 0.5) * 1.1 + 0.9 * (0.33 - wide.b) + 0.75 * (fine.r - 0.5) + 0.75 * (0.33 - fine.b);
      // Threads that show from near alone
      if (level < 1.8) {
        vec4 slim = eddy(vec3(at.x * 11.0 + 0.09 * fine.r, at.y * 5.0 + 0.05 * fine.g, at.z * 3.1 + 0.7), level + 1.6);
        own += (1.0 - level / 1.8) * (0.85 * (slim.r - 0.5) + 0.85 * (0.33 - slim.b));
      }
      lumps += weight * own;
    }
    // The neighbour's tide raises two arms, strongest at the edge
    float arm = cos(2.0 * angle + 6.5 * log_ - 1.1);
    float tide = pow(0.5 + 0.5 * arm, 3.0) * smoothstep(0.15, 1.0, r / u_dnDisc_outer);
    return vec2(exp(u_dnGas_lumps * 3.6 * lumps) * (0.62 + 1.05 * tide), lumps + 0.35 * tide);
  }

  float pathAngle (float r) {
    float x = clamp((u_dnPair_first - r) / (0.7 * u_dnPair_first) * ${PATH_POINTS - 1}.0, 0.0, ${PATH_POINTS - 1}.0 - 1e-3);
    int i = int(x);
    return mix(u_dnPath[i], u_dnPath[i + 1], x - float(i));
  }
  float wrapped (float angle) { return angle - TAU * floor(angle / TAU + 0.5); }

  // Light's direction after a step in the body's gravity: Schwarzschild's u'' = 3/2 r_s u^2 - u, as a pull of 3/2 r_s
  // h^2 / r^4 toward the body (h^2 = whirl), kicked mid-step, where p is left
  vec3 turned (inout vec3 p, vec3 go, float step_, float whirl) {
    p += 0.5 * step_ * go;
    float r2 = dot(p, p);
    return go - 1.5 * u_dnBody_bend * whirl * step_ / (r2 * r2 * sqrt(r2)) * p;
  }

  void main () {
    // (the list's own layer keeps its rows from the top)
    vec2 px = vec2(gl_FragCoord.x, u_dnLaid_side != 0.0 ? gl_FragCoord.y : u_dnView_height - gl_FragCoord.y);
    vec3 cam = vec3(px - u_dnView.xy, u_dnView_focal);
    vec3 way = normalize(cam.x * u_dnRight + cam.y * u_dnDown + cam.z * u_dnAhead);
    vec3 eye = u_dnEye;
    far = near = vec4(0.0, 0.0, 0.0, u_dnLaid_side != 0.0 ? 0.0 : 1.0);
    // The way a still camera there sees is steeper by the body's well than the path's own slope
    float off_ = length(eye);
    vec3 straight = dot(way, eye) / (off_ * off_) * eye;
    vec3 go = normalize(straight + (way - straight) / sqrt(1.0 - u_dnBody_bend / off_));
    float whirl = dot(cross(eye, go), cross(eye, go));
    // A ray passing by both the gas's ball and the neighbour's, its bend allowed for, meets nothing
    float wide_ = u_dnPair_first + 0.02;
    float ahead_ = max(-dot(eye, go), 0.0), starward = max(dot(vec3(1.0, 0.0, 0.0) - eye, go), 0.0);
    if (length(eye + go * ahead_) > 1.15 * wide_ && length(eye + go * starward - vec3(1.0, 0.0, 0.0)) > 1.22 - u_dnPair_first) return;
    far = near = vec4(0.0, 0.0, 0.0, 1.0);
    vec3 p = eye;
    float along = 0.0;
    // How far a pair laid over the list's bodies is seen: to the nearest of them on the ray, but the neighbour's own ground, which
    // this pass draws
    float ends = 1e9;
    if (u_dnLaid_side != 0.0) {
      float order = 2.0 * texelFetch(u_systemDepth, ivec3(gl_FragCoord.xy, 0), 0).r - 1.0;
      if (order < 0.0) {
        ends = u_dnLaid_near / -order * length(cam) / cam.z;
        vec3 met = eye + way * ends;
        if (met.x > u_dnPair_first - 0.02 && outside(met, length(slope(met)), u_dnPair_first - met.x) < 0.03) ends = 1e9;
      }
    }
    vec4 fore = vec4(0.0, 0.0, 0.0, 1.0), back = fore;
    bool past = false, stars_ = u_dnStar_light > 0.0, gassy = u_dnDisc_light > 0.0 || u_dnGas_stream > 0.0;
    float hotAngle = pathAngle(u_dnDisc_outer * 0.95);
    float before = 1e9, stepped = 0.0;
    // The gas at the last place: how opaque, and its light
    float heavy = 0.0;
    vec3 shone = vec3(0.0);
    // The disc's eddies where this ray meets it, read once a crossing
    bool read = false;
    vec2 gas = vec2(1.0, 0.0);
    float relief = 1.0;
    // The neighbour's rim where the ray passes it by: how near, its light and how much of the pixel it covers
    float nearest = 1e9, rimCover = 0.0;
    bool rimPast = false;
    vec3 rim = vec3(0.0);
    for (int i = 0; i < ${STEPS}; i++) {
      float ball = length(p);
      float outward = dot(p, go);
      if (!past && outward > 0.0) past = true;
      if (ball < 1.02 * u_dnBody_bend || (past && ball > 1.75) || along > ends) break;
      vec4 sum = past ? back : fore;
      if (sum.a < 0.003) { if (past) break; }

      // The neighbour: how far outside its surface the ray is, by the slope of the potential; on the other side of the first
      // point it is not the neighbour's
      float gap = 1e9;
      if (stars_) {
        float beside = (u_dnPair_first - p.x) * 0.98;
        gap = beside;
        if (beside < 0.05) {
          vec3 up = slope(p);
          float pull = length(up);
          gap = outside(p, pull, beside);
          float pixel = along / u_dnView_focal;
          if (gap < 1e-4) {
            float from = -stepped, to_ = 0.0;
            for (int k = 0; k < 7; k++) {
              float half_ = 0.5 * (from + to_);
              vec3 q = p + go * half_;
              if (u_dnPair_level > well(q) || q.x < u_dnPair_first) from = half_; else to_ = half_;
            }
            p += go * to_;
            up = slope(p);
            pull = length(up);
            // Its cover thins with its light, as gas running dry does: no dark ball is left
            float cover = min(u_dnStar_light, 1.0);
            sum.rgb += sum.a * cover * max(u_dnStar_light, 1.0) * starFace(p, -up / max(pull, 1e-4), pull, go, pixel);
            sum.a *= 1.0 - cover;
            if (past) back = sum; else fore = sum;
            stars_ = false;
            nearest = 1e9;
            if (cover > 0.99) break;
          } else if (gap > before && before < 0.10 && gap > beside) {
            // The ray has passed the rim: back to its closest approach, where the slope along the ray is 0. What is
            // seen there is kept, not yet composited: by the neck between the two the estimate is rough, and the ray
            // may still strike
            vec3 out_ = -up / max(pull, 1e-4);
            vec3 q = p - go * dot(out_, go) * length(p - vec3(1.0, 0.0, 0.0));
            up = slope(q);
            pull = length(up);
            float least = max(outside(q, pull, u_dnPair_first - q.x), 0.0);
            out_ = -up / max(pull, 1e-4);
            if (least < nearest && q.x > u_dnPair_first) {
              nearest = least;
              rimPast = past;
              rimCover = smoothstep(1.2 * pixel, 0.0, least) * min(u_dnStar_light, 1.0);
              rim = starAir(q, out_, least) * u_dnStar_light * smoothstep(0.10, 0.05, least / starSize());
              if (rimCover > 0.0) rim += rimCover * max(u_dnStar_light, 1.0) * starFace(q, out_, pull, go, pixel);
              rim *= sum.a;
            }
          }
          before = gap > beside ? gap : 1e9;
        }
      }

      // A step as long as the gas is thick there, or as far as it is away
      float r = length(p.xy);
      float thick = max(thickAt(min(r, u_dnDisc_outer)), 0.0035);
      if (abs(p.z) > 5.2 * thick) read = false;
      // The splash at the rim stands higher than the disc
      float tall_ = abs(r - 0.95 * u_dnDisc_outer) < 0.2 * u_dnDisc_outer ? 4.9 * thick : 3.4 * thick;
      float clear_ = max(0.55 * (abs(p.z) - tall_) / max(abs(go.z), 0.4), 0.8 * (r - wide_));
      if (!gassy) clear_ = 1.0;
      // A quarter of the disc's height, however long a slanted ray is about it, and never past what the stream is wide
      float step_ = max(0.25 * thick / max(abs(go.z), 0.28), clear_);
      // and into thick gas under half an optical depth a step, or its face shows the steps
      if (heavy > 0.0) step_ = min(step_, max(0.4 / heavy, 0.05 * thick));
      if (u_dnFall_light > 0.0) {
        // The curtains are thin shells of field lines: step by the distance to them
        float over = dot(p, u_dnFall_pole) / ball, wide3 = max(1.0 - over * over, 0.02);
        step_ = min(step_, u_dnDisc_inner * (ball < 1.05 * u_dnDisc_inner ? 0.022 * wide3 + 0.35 * abs(ball / u_dnDisc_inner - 0.93 * wide3) : max(ball / u_dnDisc_inner - 1.05, 0.028)));
      }
      // and no longer than the body's gravity lets the ray run straight
      step_ = min(step_, u_dnBody_bend > 0.0 ? 0.14 * ball : 0.5 * ball + 0.05);
      if (gap < 1e8) step_ = min(step_, max(0.75 * gap, 6e-4));
      vec3 light = vec3(0.0);
      float opaque = 0.0;
      float angle = atan(p.y, p.x);
      float level = clamp(log2(off_ / u_dnView_focal * 128.0 * 6.0), 0.0, 4.0);
      vec2 round2 = vec2(-p.y, p.x) / max(r, 1e-4);

      if (u_dnDisc_light > 0.0 && r > 0.9 * u_dnDisc_inner && r < 1.16 * u_dnDisc_outer) {
        // Where the stream lands the gas is thrown up and heated, and carried on round as it cools
        float after = wrapped(angle - hotAngle);
        float landed = exp(-pow((r - 0.95 * u_dnDisc_outer) / (0.075 * u_dnDisc_outer), 2.0)) * (after > 0.0 ? exp(-after / 0.55) : exp(-after * after / 0.03));
        landed *= min(u_dnGas_stream, 1.0);
        float tall = thick * (1.0 + 0.40 * landed);
        float high = p.z / tall;
        if (abs(high) < 3.6) {
          // The eddies are read once, as the ray comes in, where it will meet the disc's shining face (higher the more
          // it slants): a slanted step passes many of them, and reading each step shows the steps. A ray running along
          // the disc reads them as it goes, coarser
          float down = max(abs(go.z), 0.06), meets = smoothstep(0.10, 0.26, down);
          if (!read || meets < 1.0) {
            read = true;
            // The face's height from the disc's where the ray crosses its plane, so the same from any step
            vec2 run_ = go.xy / down;
            float high_ = p.z * sign(go.z), face_ = thickAt(clamp(length(p.xy - run_ * high_), u_dnDisc_inner, u_dnDisc_outer));
            vec2 there = p.xy - meets * run_ * (high_ + (1.15 - 0.45 * log(down)) * face_);
            float r_ = length(there), angle_ = atan(there.y, there.x), side_ = mix(high, -sign(go.z), meets), coarse = level + 1.5 * (1.0 - meets);
            gas = discGas(r_, angle_, side_, coarse);
            // The same eddies a little nearer the middle: a lump is lit on the side the light comes from
            relief = clamp(1.0 + 1.5 * (gas.y - discGas(r_ * 0.965, angle_, side_, coarse + 0.7).y), 0.35, 2.2);
          }
          float ragged = r * (1.0 - 0.15 * gas.y);
          float body = smoothstep(1.06 * u_dnDisc_outer, 0.90 * u_dnDisc_outer, ragged) * smoothstep(0.93 * u_dnDisc_inner, 1.10 * u_dnDisc_inner, ragged);
          float dense = gas.x * body * exp(-0.5 * high * high) * (0.55 + 0.45 * u_dnDisc_outer / r) + 2.2 * landed * exp(-0.5 * high * high) * smoothstep(1.13, 0.95, r / u_dnDisc_outer);
          // A circular orbit's light from afar: its speed sqrt(r_s / 2 r), its clock sqrt(1 - 3/2 r_s / r)
          float deep = min(u_dnBody_well / r, 0.6);
          float shift = sqrt(1.0 - 1.5 * deep) / (1.0 + sqrt(0.5 * deep) * dot(round2, go.xy));
          float kelvin = u_dnGas_kelvin * pow(r / u_dnDisc_outer, -0.75) * (0.94 + 0.30 * clamp(gas.y, -1.2, 1.4)) * shift;
          kelvin += 3600.0 * landed;
          float part = 1.35 * dense / tall;
          opaque += part * min(u_dnDisc_light, 1.0);
          light += hotLight(kelvin) * warm(smoothstep(3600.0, 13000.0, kelvin)) * (0.34 * part * relief * exp(1.2 * gas.y) * shift * shift * (1.0 + 0.5 * landed) * u_dnDisc_light);
        }
      }

      if (u_dnGas_stream > 0.0 && r < u_dnPair_first + 0.012 && r > 0.45 * u_dnDisc_outer) {
        float bend = (pathAngle(r + 0.004) - pathAngle(r - 0.004)) / 0.008;
        float off = r * wrapped(angle - pathAngle(r)) / sqrt(1.0 + r * r * bend * bend);
        float run = (u_dnPair_first - r) / u_dnPair_first;
        // It leaves the drop's point, widens to a sound's reach, draws together as it falls and frays at the edge
        float wide = mix(mix(0.008, 0.021, smoothstep(0.0, 0.12, run)), 0.013, smoothstep(0.12, 0.5, run));
        vec2 across = vec2(off, p.z) / wide;
        if (dot(across, across) < 14.0) {
          float gone = u_dnGas_clock * 0.060;
          vec4 broad = eddy(vec3(run * 0.75 - gone, 0.050 * across + 0.3), 0.0);
          vec4 thread = eddy(vec3(run * 1.7 - 2.0 * gone, 0.13 * across + 0.05 * broad.xy), 0.0);
          across += 1.5 * (broad.rg - 0.5) * smoothstep(0.02, 0.25, run);
          float held = exp(-0.5 * dot(across, across)) * exp(4.2 * (thread.r - 0.5) + 3.2 * (0.33 - thread.b) + 2.0 * (broad.b - 0.33)) * smoothstep(14.0, 5.0, dot(across, across));
          // The disc's edge stops most of the stream; a little skims on above and below
          float skims = mix(0.10, 1.0, smoothstep(0.86 * u_dnDisc_outer, 1.06 * u_dnDisc_outer, r)) * smoothstep(0.45 * u_dnDisc_outer, 0.75 * u_dnDisc_outer, r);
          float part = 0.95 * held * skims / wide;
          float lit = 0.55 + 0.55 * smoothstep(1.5, -1.5, -across.x * 0.4 + dot(across, vec2(0.0, sign(p.z))) * -0.3);
          float kelvin = mix(u_dnStar_kelvin * 0.98, 8200.0, smoothstep(0.0, 0.55, run)) * (0.90 + 0.35 * (thread.g - 0.4));
          opaque += part * min(u_dnGas_stream, 1.0);
          light += hotLight(kelvin) * warm(smoothstep(3600.0, 10000.0, kelvin)) * (0.75 * part * lit * u_dnGas_stream);
        }
      }

      if (u_dnFall_light > 0.0 && ball < 1.05 * u_dnDisc_inner) {
        // Off the disc's inner edge the gas follows the field's lines, r = L sin^2, to the pole that leans its way
        vec3 out3 = p / max(ball, 1e-4);
        float up = dot(out3, u_dnFall_pole);
        float line = ball / max(1.0 - up * up, 1e-3) / u_dnDisc_inner;
        vec2 lean = u_dnFall_pole.xy / max(length(u_dnFall_pole.xy), 1e-3);
        float side = sign(up) * dot(out3.xy / max(length(out3.xy), 1e-3), lean);
        float curtain = exp(-pow((line - 0.93) / 0.065, 2.0)) * smoothstep(0.10, 0.92, side);
        if (curtain > 0.004) {
          vec3 aside = normalize(cross(u_dnFall_pole, vec3(0.31, 0.17, 0.93)));
          float round_3 = atan(dot(out3, cross(u_dnFall_pole, aside)), dot(out3, aside)) / TAU;
          vec4 threads = eddy(vec3(round_3 * 4.0, ball / u_dnDisc_inner * 0.35 + 0.09 * u_dnGas_clock, 0.4 + 0.1 * line), 2.0);
          vec4 hairs = eddy(vec3(round_3 * 15.0 + 0.5 * threads.g, ball / u_dnDisc_inner * 0.5 + 0.15 * u_dnGas_clock, 0.7 + 0.4 * threads.b), 1.3);
          float falling = curtain * exp(11.0 * (threads.r - 0.5) + 7.0 * (hairs.r - 0.5)) * pow(u_dnDisc_inner / ball, 2.0);
          light += hotLight(21000.0) * (falling * u_dnFall_light * 0.32 / u_dnDisc_inner);
          opaque += 0.30 * falling * min(u_dnFall_light, 1.0) / u_dnDisc_inner;
        }
      }

      // The gas between the last place and this one, as the mean of the two
      float held = 0.5 * (opaque + heavy);
      vec3 lit = 0.5 * (light + shone);
      if (held > 1e-3 || dot(lit, lit) > 0.0) {
        float passed = exp(-held * stepped);
        sum.rgb += sum.a * (held > 1e-3 ? lit / held * (1.0 - passed) : lit * stepped);
        sum.a *= passed;
        if (past) back = sum; else fore = sum;
      }
      heavy = opaque;
      shone = light;
      go = turned(p, go, step_, whirl);
      p += 0.5 * step_ * go;
      along += step_;
      stepped = step_;
    }
    if (nearest < 1e8) {
      vec4 sum = rimPast ? back : fore;
      sum.rgb += rim;
      sum.a *= 1.0 - rimCover;
      if (rimPast) back = sum; else fore = sum;
    }
    far = back;
    near = fore;
    if (u_dnLaid_side != 0.0) {
      // Light and the share it covers, over what the bodies' layer holds, by the sign the layer tells the centre's sides by
      float cover = 1.0 - fore.a * back.a;
      vec3 light = (fore.rgb + fore.a * back.rgb) * u_dnLaid_climb;
      vec2 side = texelFetch(u_systemSide, ivec3(gl_FragCoord.xy, 0), 0).rg;
      bool behind = side.g > 0.0 ? side.r > 0.5 * side.g : u_dnLaid_side < 0.0;
      far = vec4(behind ? -(light + 0.00001 * cover) : light, cover);
    }
  }
`
