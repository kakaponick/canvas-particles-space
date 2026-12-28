// Shader of the pass that draws a close pair's neighbour, the gas it loses and the disc that gas falls through
// (numbers, and what is law and what is laid: donor.ts; the pass: donor_pass.ts).
//
// Each pixel's ray is followed through the pair's frame, the body fed at 0, the neighbour's middle at (1, 0, 0):
// - the neighbour: a surface of Roche's potential, found by the potential's slope, its face a black body's by the pull
//   there, by the heat the body fed throws on it past the disc's shadow, and by boiling cells and spots
// - the gas, marched in steps as long as it is thick there: what its equations hold (donor_gas.ts), as deep, as high, as hot and as
//   fast at each place as they leave it, and the gas the body's field lifts off the disc's inner edge and drops on its magnetic poles
// The ray is light's own path in the body's gravity, so the disc's far side stands up behind the body. Where the pair feeds the
// centre, what lies past the body fed is written apart from what lies before it, as a supernova's is, so the body stands between
// (body_layer.ts). A pair elsewhere is written whole over the bodies of the list, each ray up to the nearest of them in its way
// (system_pass.ts), the body fed among them.

import { STAR_LIGHT_GLSL } from './black_body'
import { GAS_CELL, NECK } from './donor_gas'
import { GAS_LOOK_GLSL } from './donor_gas_glsl'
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
  // Where the gas ends on the body fed, its light, how far in its equations' last ring is, what the pair's speed is in light's
  dnDisc: ['inner', 'light', 'last', 'speed'],
  // The heat its light is told against, the clock of what boils, the depth that stands for none
  dnGas: ['kelvin', 'clock', 'none', 'since'],
  // The body's north magnetic pole in the pair's frame, and the light of the gas that falls on it
  dnFall: ['pole.x', 'pole.y', 'pole.z', 'light'],
  // The side of the centre a pair elsewhere is laid on, -1 behind and 1 before (0: it feeds the centre); the nearest the camera
  // sees, in the distance between the two, which the bodies' depth is counted from (rayOrder); and what the camera's own climb out
  // of the holes' wells makes of its light; and how far the neighbour reaches from its middle on the side turned from the body fed
  dnLaid: ['side', 'near', 'climb', 'reach'],
  // How far past its lobe's potential the neighbour's air is seen into, and over how much of its tip the gas is its face
  dnTip: ['skin', 'over']
} as const satisfies UniformRows

// The most steps a ray takes: some 30 through empty space, 60 through the disc seen slanted, near all of them along its plane
const STEPS = 260
// The most of a place's depth the march counts: past it no light comes through whatever stands there
const DEEPEST = 200
// The light of thick gas beside the neighbour's face
const GAS_LIGHT = 0.5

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
  uniform sampler3D u_dnVolume;
  uniform highp sampler2DArray u_systemDepth; // how far off the nearest body of the list is
  uniform highp sampler2DArray u_systemSide;  // the share of a pixel that is a body's behind the centre, and that is any body's
  const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
  const float TAU = 6.283185307;
  const float EDGE = ${NECK.toFixed(6)}; // how far the gas's grid reaches, over the first point's distance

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

${GAS_LOOK_GLSL}  // Inward of the equations' last ring the gas is a quiet disc's, its light as r^-3
  vec4 gasOver (vec2 p, float level) {
    float r = length(p), in_ = max(u_dnDisc_last * 1.03 / max(r, 1e-4), 1.0);
    vec4 gas = textureLod(u_dnGasMap, vec3(gasPlace(p * in_), 0.0), level);
    gas.y += 3.0 * log2(in_);
    return gas;
  }

${WELL_GLSL}  // and its slope
  vec3 slope (vec3 p) {
    vec3 q = p - vec3(1.0, 0.0, 0.0);
    float a = length(p), b = length(q);
    return -(1.0 - u_dnPair_share) * p / (a * a * a) - u_dnPair_share * q / (b * b * b) + vec3(p.x - u_dnPair_share, p.y, 0.0);
  }

  // The potential of the face: its air is seen into as far as the skin over the lobe's own; by the first point the gas itself is what is seen,
  // and under it the lobe comes to its point
  float faceAt (float x) { return u_dnPair_level + u_dnTip_skin * (1.0 - smoothstep(0.0, u_dnTip_over, x - u_dnPair_first)); }

  // How far outside the neighbour's surface a place is, by the slope of the potential, whose length is "pull". On the other side of the
  // first point it is not the neighbour's ("beside"); and far out the turning frame lifts the potential past the surface's again, right
  // behind a light neighbour: it reaches no farther from its middle than its far end does there, and than the first point before it
  float outside (vec3 p, float pull, float beside) {
    return max(max((faceAt(p.x) - well(p)) / max(pull, 0.05), beside), length(p - vec3(1.0, 0.0, 0.0)) - (p.x > 1.0 ? u_dnLaid_reach : 1.0 - u_dnPair_first));
  }

  vec3 starFace (vec3 p, vec3 up, float pull, vec3 way, float pixel) {
    // What runs off by the tip is drawn out and boils no more
    float boils = smoothstep(u_dnPair_first - 0.01, u_dnPair_first + 0.08, p.x);
    float square = clamp(-dot(up, way), 0.0, 1.0);
    // By the tip its air is as deep as the face is curved, and no slant look meets a cooler skin
    square = mix(0.65, square, smoothstep(0.05, 0.6, pull / u_dnPair_pole));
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
    lanes *= boils;
    // Spots: a dark heart and a paler rim combed outward, in the two belts a fast star wears them in
    float belt = exp(-pow((abs(q.z) - 0.17) / 0.11, 2.0));
    float mark = broad.g + 0.30 * (wide.g - 0.5) + 0.16 * (fine.g - 0.5) + 0.09 * belt;
    float rim = smoothstep(0.600, 0.640, mark) * u_dnStar_spots * boils, heart = smoothstep(0.650, 0.690, mark) * u_dnStar_spots * boils;
    // Von Zeipel's law with a convective star's exponent (Lucy 1967): cooler where the pull is weak, down to the heat
    // its gas leaves the tip at, 0.846 of its own: what flows is no air at rest
    float own = u_dnStar_kelvin * pow(clamp(pull / u_dnPair_pole, 0.124, 2.0), 0.08);
    own *= 1.0 + 0.30 * lanes - 0.13 * rim * (1.0 + 1.6 * (grain.r - 0.5)) - 0.17 * heart;
    // Toward the limb the cells' walls show over their lanes as a bright net
    own *= 1.0 + 0.10 * (1.0 - square) * boils * smoothstep(0.40, 0.62, wide.g + 0.5 * (grain.b - 0.34));
    // The body fed heats the side that faces it, but for what stands in its disc's shadow
    float away = length(p);
    float met = max(dot(up, -p) / away, 0.0);
    float rise = abs(p.z) / away;
    // The gas on the way hides it as high as it lets no light by
    float top = 0.0;
    vec2 toward = normalize(p.xy);
    for (int k = 0; k < 7; k++) {
      vec4 gas = gasOver(toward * u_dnPair_first * exp(-0.12 - 0.27 * float(k)), 4.0);
      top = max(top, gas.z * sqrt(max(1.386 * (gas.x - 1.0), 0.0)));
    }
    // (what heats it is the inner disc, no point: its shadow has a wide half-light)
    float shade = mix(1.0, smoothstep(0.0, 2.4 * top + 1e-4, rise), min(u_dnDisc_light, 1.0));
    // (and none is thrown before the gas has come in to the body fed)
    float fed = smoothstep(-6.0, 1.0, gasOver(vec2(2.0 * u_dnDisc_last, 0.0), 7.0).x);
    float thrown = u_dnStar_heated * sqrt(sqrt(met * shade * mix(1.0, fed, min(u_dnDisc_light, 1.0)))) / sqrt(away) * (1.0 + 0.16 * lanes);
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
    float wide_ = EDGE * u_dnPair_first + 0.01;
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
    bool past = false, stars_ = u_dnStar_light > 0.0, gassy = u_dnDisc_light > 0.0;
    float before = 1e9, stepped = 0.0;
    // The gas at the last place: how opaque, and its light
    float heavy = 0.0;
    vec3 shone = vec3(0.0);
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
              if (faceAt(q.x) > well(q) || q.x < u_dnPair_first) from = half_; else to_ = half_;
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
            // (nor is there a rim where the gas is the face)
            if (least < nearest && min(p.x, q.x) > u_dnPair_first + u_dnTip_over) {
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
      vec3 light = vec3(0.0);
      float opaque = 0.0;
      vec4 gas = vec4(u_dnGas_none, -40.0, 0.0, 0.0);
      float height = 0.0, step_ = 1.0;
      if (gassy) {
        if (r > EDGE * u_dnPair_first) step_ = max(0.8 * (r - EDGE * u_dnPair_first), 0.002);
        else {
          float level = clamp(log2(along / u_dnView_focal / (r * ${GAS_CELL.toFixed(6)})), 0.0, 4.0);
          gas = gasOver(p.xy, level);
          height = max(textureLod(u_dnGasMap, vec3(gasPlace(p.xy * max(u_dnDisc_last * 1.03 / r, 1.0)), 0.0), max(level, 2.0)).z * r, 1e-5);
          // Over the gas as far as it is away, through it a quarter of its height and under two of its map's cells, and where there is none near none is missed
          bool bare = textureLod(u_dnGasMap, vec3(gasPlace(p.xy), 0.0), 3.0).x < u_dnGas_none + 0.04;
          // (nor a hot place that stands high beside a cool one)
          float tall = max(height, r * max(2.0 * textureLod(u_dnGasMap, vec3(gasPlace(p.xy), 0.0), 4.0).z, 3.0 * textureLod(u_dnGasMap, vec3(gasPlace(p.xy), 0.0), 6.0).z)), over_ = 0.4 * (abs(p.z) - 4.4 * tall);
          step_ = max(over_, bare ? 0.05 * r : abs(p.z) > 4.4 * height ? 0.02 * r : gas.x < u_dnGas_none + 1.5 ? 0.012 * r : min(0.25 * height / max(abs(go.z), 0.28), 0.018 * r));
          // and into thick gas under half an optical depth a step, or its face shows the steps
          if (heavy > 0.0) step_ = min(step_, max(0.4 / heavy, 0.06 * height));
        }
      }
      if (u_dnFall_light > 0.0) {
        // The curtains are thin shells of field lines: step by the distance to them
        float over = dot(p, u_dnFall_pole) / ball, wide3 = max(1.0 - over * over, 0.02);
        step_ = min(step_, u_dnDisc_inner * (ball < 1.05 * u_dnDisc_inner ? 0.022 * wide3 + 0.35 * abs(ball / u_dnDisc_inner - 0.93 * wide3) : max(ball / u_dnDisc_inner - 1.05, 0.028)));
      }
      // and no longer than the body's gravity lets the ray run straight
      step_ = min(step_, u_dnBody_bend > 0.0 ? 0.14 * ball : 0.5 * ball + 0.05);
      if (gap < 1e8) step_ = min(step_, max(0.75 * gap, 6e-4));
      // By the tip the face falls away under the gas faster than its slope tells: no step leaps over what gas stands there
      if (stars_ && gassy) step_ = min(step_, max(0.004, 0.5 * (length(p - vec3(u_dnPair_first, 0.0, 0.0)) - 0.09)));

      if (height > 0.0 && r > 0.93 * u_dnDisc_inner && gas.x > u_dnGas_none + 0.5) {
        float high = p.z / height;
        if (abs(high) < 4.4) {
          float deep = exp2(gas.x) * smoothstep(0.93 * u_dnDisc_inner, 1.05 * u_dnDisc_inner, r) * smoothstep(u_dnGas_none + 0.5, u_dnGas_none + 2.0, gas.x);
          // Where the grid ends the neighbour's own face stands as high as the gas: over it no more is drawn
          float under = max((p.x - u_dnPair_first) / u_dnPair_first - 0.06, 0.0) / 0.03;
          deep *= exp2(-6.0 * under * under);
          // and past the first point it rests in the neighbour's well, so it ends where the face does
          float beyond = smoothstep(-0.02, 0.02, p.x - u_dnPair_first);
          if (beyond > 0.0) deep *= mix(1.0, smoothstep(-0.15, 0.10, (well(p) - u_dnPair_level) / max(u_dnTip_skin, 1e-6)), beyond);
          float part = min(deep, ${DEEPEST}.0) * exp(-0.5 * high * high) / (2.50663 * height);
          // Its heat at the depth it is seen to, by Eddington's grey air, over what the light that falls on it keeps it at: the neighbour's, by the
          // share of the sky its ball fills there (a half at the first point, so the stream leaves as warm as the face and cools on its
          // way), and that of the hot gas about it: means over ever wider squares of the plane add up to
          // what falls off as the distance squared
          float x_ = abs(high) * 0.70711, covers = deep * 0.56419 * exp(-x_ * x_) / (x_ + sqrt(x_ * x_ + 1.27324));
          float own = u_dnGas_kelvin * exp2(0.25 * gas.y), glow = 0.0;
          for (int k = 3; k < 10; k += 2) glow += 0.16 / (r * r) * textureLod(u_dnGasMap, vec3(gasPlace(p.xy), 0.0), float(k)).w;
          // Which way its face looks there, by where it thins: the light of either side falls on that side, and a slanted look meets a cooler skin
          vec2 on = gasPlace(p.xy), out1 = p.xy / r;
          float thinsRound = textureLod(u_dnGasMap, vec3(on + vec2(${(2 / 512).toFixed(8)}, 0.0), 0.0), 1.0).x - textureLod(u_dnGasMap, vec3(on - vec2(${(2 / 512).toFixed(8)}, 0.0), 0.0), 1.0).x;
          float thinsIn = textureLod(u_dnGasMap, vec3(on + vec2(0.0, ${(2 / 256).toFixed(8)}), 0.0), 1.0).x - textureLod(u_dnGasMap, vec3(on - vec2(0.0, ${(2 / 256).toFixed(8)}), 0.0), 1.0).x;
          float by = 0.6931 / (4.0 * ${GAS_CELL.toFixed(6)} * r);
          vec3 face = normalize(vec3(by * (thinsIn * out1 - thinsRound * vec2(-out1.y, out1.x)), p.z / (height * height)) - 0.02 / height * go);
          vec3 star_ = vec3(1.0, 0.0, 0.0) - p;
          float far2 = dot(star_, star_), sky = 0.5 - 0.5 * sqrt(max(1.0 - pow(1.0 - u_dnPair_first, 2.0) / far2, 0.0));
          float warmed = pow(u_dnStar_kelvin, 4.0) * sky * (1.0 + dot(face, star_) / sqrt(far2)) + pow(u_dnGas_kelvin, 4.0) * glow * (1.0 - 0.8 * dot(face, p) / ball);
          float kelvin = sqrt(sqrt((own * own * own * own * 0.75 * (min(covers, 2.0) + 0.6667) + warmed) * (0.4 + 0.6 * abs(dot(face, go)))));
          // Its light as its speed and its clock beside the body shift it
          vec4 told = textureLod(u_dnGasMap, vec3(gasPlace(p.xy * max(u_dnDisc_last * 1.03 / r, 1.0)), 1.0), 0.0);
          vec2 moves = told.xy * u_dnDisc_speed;
          // What fell from the star keeps the warmth of the cell of its face it left by: a cell some 0.02 wide and a quarter of a radian old,
          // which the fall, forty times a sound's speed at its end, draws out into a thread
          float threads = 1.0;
          if (told.z > 0.0) {
            vec4 cells_ = eddy(vec3(0.5 * (u_dnGas_since - told.z), 0.8 * told.w, 0.3 * high), 0.0);
            vec4 lanes = eddy(vec3(0.5 * (u_dnGas_since - told.z) + 0.4, 1.9 * told.w, 0.7 * high), 0.0);
            threads = 1.0 + 1.1 * smoothstep(0.0, 0.6, told.z) * (0.9 * (cells_.b - 0.34) + 0.9 * (lanes.b - 0.34) + 0.5 * (cells_.r - 0.5));
          }
          moves.y *= sqrt(max(u_dnDisc_last / r, 1.0));
          vec2 out2 = p.xy / r;
          float beta2 = min(dot(moves, moves), 0.8);
          float shift = sqrt((1.0 - beta2) * (1.0 - min(u_dnBody_well / r, 0.9))) / max(1.0 + moves.x * dot(out2, go.xy) + moves.y * dot(vec2(-out2.y, out2.x), go.xy), 0.1);
          kelvin *= shift;
          opaque += part * min(u_dnDisc_light, 1.0);
          vec3 glows = hotLight(kelvin) * warm(smoothstep(3600.0, 13000.0, kelvin)) * (${GAS_LIGHT} * shift * shift);
          // By the first point its light goes over into the face's it rose from
          float rises = smoothstep(u_dnPair_first - 0.2, u_dnPair_first, p.x);
          if (rises > 0.0 && stars_) {
            vec3 up = slope(p);
            float pull = length(up);
            glows = mix(glows, starFace(p, normalize(mix(face, -up / max(pull, 1e-4), beyond)), pull * smoothstep(-0.02, 0.05, p.x - u_dnPair_first), go, along / u_dnView_focal), rises);
          }
          glows *= mix(clamp(threads, 0.6, 1.5), 1.0, smoothstep(-0.05, -0.005, p.x - u_dnPair_first));
          light += glows * (part * u_dnDisc_light);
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
