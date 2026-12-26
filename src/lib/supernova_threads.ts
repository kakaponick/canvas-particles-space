// An old supernova remnant's threads, as the Veil Nebula shows them: the forward shock, folded and rippled, seen
// nearly along itself, and the net of cooled gas behind it. A pass of its own (supernova_pass.ts draws it over the two
// layers its march left), drawn while the shock is old (u_snShock_aged, supernova.ts).
//
// - The front is a surface: the shock's radius by direction, broad waves on it (Shock Folds) and ripples on those
//   (Ripples), both read from one volume of smooth noise that holds its slope beside its value. Near the limb it is seen at
//   some 14 degrees, so whatever lies on it is squeezed four times one way: it can draw ribbons, never a loop.
// - The net is the gas that cooled behind the front and crumpled: a film folded as much one way as any other, where the
//   waves pass one height, so seen through it is loops, cells and arcs. It is torn at three scales: crumpled again at a
//   third of its size, and its light broken by two readings of the turbulence, finer still.
// - The light is the length of the ray in the sheet (sheetStep). Between two steps the depth under the front is an arc
//   known by its two ends and their slopes, and the light of an arc through a thin sheet has a closed form, so a fold
//   is a line as sharp as the sheet is thin however long the step is.
// - Behind the front the gas cools: oxygen's light first, hydrogen's a little behind it, sulphur's behind that
//   (Cooling Depth). Three sheets are the front's: one that ran ahead through thin gas, faint, and the two bright ribbons.
//   The net's lines part by clumps, not across a thread.
// - What shines evenly over the face a photograph takes off with its sky, and what is brightest it holds down and lets
//   spill into its other plates: Sheet Veil and Photo Stretch.
//
// A simplification (the operator's standing word, 09.12.2026): surfaces laid by noise and zones of set depths stand in
// for the gas's own equations. Left out are the shock's true path through its clouds, the zones' own instabilities, whose
// place the net's noise takes, and how each line's strength follows the shock's speed. It holds as a picture over the
// whole of the knobs' ranges and tells no speed, heat or density of the gas anywhere; the zones' order and their light
// along a ray are nature's. Nature's law is a cooling gas in three dimensions at a thousandth of the radius, hours of the
// card for one moment.
//
// Lengths are in the forward shock's mean radius.

import { SUPERNOVA_NOISE_GLSL, SUPERNOVA_ROWS, SUPERNOVA_SHAPE_GLSL, SUPERNOVA_VOLUME } from './supernova_glsl'
import { declareRows, type UniformRows } from './uniform_rows'

/** Texels a side of the waves' volume */
export const THREAD_WAVES = 128

// A mesh of the net in tiles of the waves: their longest wave, a fifth of one
const MESH = 0.2006
// The slope the waves mostly have, by which a height of theirs is made a depth
const STEEP = 4.8

/** Tiles of the waves on a radius for a net whose mesh is `size` of it, and the depth a height of the waves is there */
export const netTiles = (size: number) => MESH / size
export const netHigh = (size: number) => size / (MESH * STEEP)

export const THREAD_ROWS = {
  // How far the front's broad waves stand out, its ripples, how many tiles of the waves the ripples lay on a radius,
  // and how long a step is beside the front
  snWaves: ['broad', 'ripple', 'tiles', 'step'],
  // How thick a sheet is where oxygen shines, how far behind it hydrogen does, how much of the gas has cooled, how much
  // of its light a sheet met squarely keeps
  snZones: ['thin', 'cooling', 'cooled', 'veil'],
  // How much of the front runs through cloud, how torn the sheets are, the light of the front outside the clouds, how
  // far the brightest is held down
  snClouds: ['cover', 'torn', 'bare', 'stretch'],
  // The net behind the front: tiles of the waves on a radius, how deep behind the front it ends, its light, and the depth
  // a height of the waves is there
  snNet: ['tiles', 'deep', 'light', 'high']
} as const satisfies UniformRows

// A sheet's light over a stretch of a ray. The depth d is how far the place stands outside the sheet's front, falling
// as the ray goes in; a line shines from "off" inwards and dies away as exp(d / w). Along an arc d bends evenly (c), and
// the integral of that light is exp((d - off) / w) times sheetReach, at one end less at the other.
export const SHEET_GLSL = `
  // The reach at slope s: w / s on a straight run, rounding off where the ray turns within the sheet, by Dawson's
  // integral where the ray dips in and comes out again (a rational form of it, 5% off at most) and by the complementary
  // error function where it turns inside (its bound by Abramowitz and Stegun, 6%). "squarely" takes off a sheet met
  // squarely
  vec3 sheetReach (vec3 s, float c, vec3 w, float squarely) {
    vec3 p = s * s, q = 2.0 * w * c, seen = 2.0 * w / (1.0 + p * squarely);
    if (c <= 0.0) return seen / (s + sqrt(p - 1.2732395 * q) + 1e-9);
    return seen * s * (q + 0.4582 * p) / (q * q + 0.8041 * p * q + 0.9164 * p * p + 1e-20);
  }
  // The integral's value at depth d and slope s, no farther out than the sheet's front, on an arc of bend c
  vec3 sheetEnd (float d, float s, float c, vec3 off, vec3 w, float squarely) {
    vec3 at = min(vec3(d), off);
    return exp((at - off) / w) * sheetReach(sqrt(max(s * s + 2.0 * c * (at - d), 0.0)), c, w, squarely);
  }
  // An arc of length l from depth d0 at slope s0. One that turns dips in and comes out again, both its ends counting
  // from nothing at the turn (c above 0), or rises to its turn and sinks back
  vec3 sheetArc (float d0, float s0, float c, float l, vec3 off, vec3 w, float squarely) {
    float s1 = s0 + c * l;
    vec3 a = sheetEnd(d0, s0, c, off, w, squarely), b = sheetEnd(d0 + (s0 + 0.5 * c * l) * l, s1, c, off, w, squarely);
    if (s0 * s1 >= 0.0) return abs(a - b);
    if (c > 0.0) return a + b;
    return 2.0 * sheetEnd(d0 - 0.5 * s0 * s0 / c, 0.0, c, off, w, squarely) - a - b;
  }
  // A run on which the depth changes evenly, by its two ends' own shares of the light
  vec3 sheetPass (float d0, vec3 e0, float d1, vec3 e1, float l, vec3 w, float squarely) {
    float m = (d1 - d0) / l;
    m = abs(m) < 1e-5 ? 1e-5 : m;
    return w * abs(e1 - e0) / (abs(m) * (1.0 + m * m * squarely));
  }
  // A step of length h whose ends stand at d0 and d1 with slopes s0 and s1: two arcs that meet in the middle, smoothly.
  // One on which the ray does not turn is near enough straight
  vec3 sheetStep (float d0, float s0, float d1, float s1, float h, vec3 off, vec3 w, float squarely) {
    float l = 0.5 * h, sm = (d1 - d0) / l - 0.5 * (s0 + s1), dm = d0 + 0.5 * (s0 + sm) * l;
    vec3 em = exp((min(vec3(dm), off) - off) / w), first, second;
    if (s0 * sm > 0.0) first = sheetPass(d0, exp((min(vec3(d0), off) - off) / w), dm, em, l, w, squarely);
    else first = sheetArc(d0, s0, (sm - s0) / l, l, off, w, squarely);
    if (sm * s1 > 0.0) second = sheetPass(dm, em, d1, exp((min(vec3(d1), off) - off) / w), l, w, squarely);
    else second = sheetArc(dm, sm, (s1 - sm) / l, l, off, w, squarely);
    return first + second;
  }
`

// The waves' volume, a slice a draw: three octaves of gradient noise that repeat, the value and its slope along the tile;
// and in as many slices after them how the value bends along each side from texel to texel, by which a reading between texels
// is smooth: not in a second target, which would have the program compiled again at its first draw (startProgram)
export const threadWavesFragment = `#version 300 es
  precision highp float;
  precision highp int;
  uniform float u_slice;
  uniform float u_salt;
  out vec4 laid;
${SUPERNOVA_NOISE_GLSL}
  vec4 waves (vec3 p) {
    uint salt = uint(u_salt) + 301u;
    vec4 a = noised(p * 5.0, 5, salt), b = noised(p * 11.0 + 0.4, 11, salt + 1u), c = noised(p * 23.0 + 0.7, 23, salt + 2u);
    return vec4(a.x + 0.42 * b.x + 0.18 * c.x, a.yzw * 5.0 + 0.42 * 11.0 * b.yzw + 0.18 * 23.0 * c.yzw);
  }
  void main () {
    const float TEXEL = 1.0 / ${THREAD_WAVES}.0;
    bool bends = u_slice > ${THREAD_WAVES}.0 - 0.5;
    vec3 p = vec3(gl_FragCoord.xy, (bends ? u_slice - ${THREAD_WAVES}.0 : u_slice) + 0.5) * TEXEL;
    if (!bends) {
      laid = waves(p);
      return;
    }
    vec2 on = vec2(0.5 * TEXEL, 0.0);
    laid = vec4(waves(p + on.xyy).y - waves(p - on.xyy).y, waves(p + on.yxy).z - waves(p - on.yxy).z, waves(p + on.yyx).w - waves(p - on.yyx).w, 0.0) * TEXEL;
  }
`

/** The share of the picture's width and height the threads are drawn at, for frame time: at all of it the pass takes 1.8 times as long and the picture is hardly told from this one */
export const THREAD_SHARE = 0.68
// Most steps a ray takes, for frame time: a ray that grazes the front all along needs some 200
const THREAD_STEPS = 260

export const threadFragment = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler3D;
  layout(location = 0) out vec4 far;
  layout(location = 1) out vec4 near;
${declareRows(SUPERNOVA_ROWS)}
${declareRows(THREAD_ROWS)}
  uniform vec3 u_snRight;
  uniform vec3 u_snDown;
  uniform vec3 u_snAhead;
  uniform vec3 u_snHydrogen;
  uniform vec3 u_snOxygen;
  uniform vec3 u_snSulphur;
  uniform sampler3D u_snVolume;
  uniform sampler3D u_snRipples;
  uniform sampler3D u_snBends;
  // The waves are read turned, so no two scales of them share their lattice
  const mat3 TURNED = mat3(0.36, 0.48, -0.80, -0.80, 0.60, 0.0, 0.48, 0.64, 0.60);
  // The way the field of the gas round the blast runs, across the sight of a camera at rest: a shock's waves are drawn
  // out along it
  const vec3 FIELD = vec3(0.806, -0.586, 0.080);
  // Broad waves' tiles on a radius
  const float BROAD = 1.2;
  // The front's three sheets: how far in each lies where the front bulges, and its share of the ripples. The first ran
  // ahead through thin gas and stands off alone; the other two are the front in its clouds, the bright ribbons
  const vec3 INNER = vec3(-0.034, 0.0, 0.0034);
  const vec3 RIPPLED = vec3(0.10, -0.40, 0.30);
  // The level the ripples are read at, whose finest wave is two steps long: a finer one falls between them
  const float RIPPLES_READ = 2.0;
  // The net: the gas behind the front that has cooled and crumpled, a film as folded one way as any other, so seen
  // through it is loops, cells and arcs where the front, seen nearly along itself, runs all one way. It is where the
  // waves pass one height, read at tiles of its own (Net Mesh), from just behind the front to Net Depth in
  const float NET_HEIGHT = 0.06;
  const float NET_FROM = 0.0008;
  // Its film is crumpled again at a third of its size, calm in the front's hollows and torn where it bulges: by how much
  // of its height, and by how much more as the broad waves rise
  const float CRUMPLED = 0.20;
  const float CRUMPLES = 0.30;
  // The front's three and the net: how much thicker each is than the thinnest, its light (the net's is Net Light), how
  // much further its gas has cooled, how torn it is
  const vec4 SOFTER = vec4(1.0, 1.2, 1.5, 1.2);
  const vec3 BRIGHT = vec3(0.2, 3.2, 2.0);
  const vec4 OLDER = vec4(-0.10, -0.14, 0.04, 0.20);
  const vec4 TEARS = vec4(0.4, 0.9, 1.1, 2.0);
  // The net's light in oxygen, hydrogen and sulphur, and how sharply its clumps part by them
  const vec3 NET_LINES = vec3(0.25, 1.0, 0.7);
  const float ZONES = 13.0;
  // How sharply the waves bend, in their own height and tile: some twice their mean bend over the volume, by which a ray
  // that leaps draws what one that never does draws, to a 30th of a level
  const float BEND = 800.0;

${SUPERNOVA_SHAPE_GLSL}
${SHEET_GLSL}
  // Lengths along the field shortened by how far the waves are drawn out
  mat3 drawnOut (float times) {
    vec3 less = FIELD * (1.0 / times - 1.0);
    return mat3(1.0) + mat3(less * FIELD.x, less * FIELD.y, less * FIELD.z);
  }
  // A photograph's stretch: the brightest held down by the area's own arc sine, its hue mostly kept, and oxygen's spilling
  // over into the other lines' plates, so a bright ribbon's middle is white; the faintest let go with the sky
  vec3 developed (vec3 light) {
    float all = light.r + light.g + light.b, held = 1e-4 + 6.0 * u_snClouds_stretch;
    light += 3.0 * u_snClouds_stretch * light.x * smoothstep(0.3, 2.5, light.x) * vec3(0.30, 0.45, 0.55);
    vec3 own = 2.2 * held * light;
    return light * mix(vec3(asinh(all * held) / (all * held + 1e-6)), asinh(own) / (own + 1e-6), 0.2) * (all / (all + 0.10));
  }

  void main () {
    vec2 px = vec2(gl_FragCoord.x, u_snView_height - gl_FragCoord.y);
    vec3 cam = vec3(px - u_snView.xy, u_snView_focal);
    vec3 way = normalize(cam.x * u_snRight + cam.y * u_snDown + cam.z * u_snAhead);
    vec3 eye = -u_snPlace.xyz;
    float nearest = -dot(eye, way);
    vec3 mid = eye + way * nearest;
    float miss = length(mid);
    // A mesh too fine for the picture to part shines evenly over the face and goes with the sky, or a remnant seen whole
    // is strewn with sand: by how many pixels a mesh, a fifth of the waves' tile, is across
    float shown = u_snNet_light > 0.0 ? smoothstep(10.0, 24.0, u_snPlace_pixels / (5.0 * u_snNet_tiles)) : 0.0;
    // How far the ripples stand out from the broad front, and how far in the innermost light ends
    float ripple = 1.6 * u_snWaves_ripple;
    float outward = 0.87 * ripple - 1.2 * INNER.x;
    vec3 off = -vec3(0.0, 1.0, 1.8) * u_snZones_cooling;
    float inward = max(0.87 * ripple + 2.4 * u_snZones_cooling, shown > 0.0 ? u_snNet_deep : 0.0);
    float uneven = 0.14 * u_snWind_lopsided + 0.75 * u_snWaves_broad;
    float top = 1.0 + uneven + outward, low = max(1.0 - uneven - inward, 0.0);
    if (miss > top) discard;
    float T = sqrt(top * top - miss * miss), hollow = miss < low ? sqrt(low * low - miss * miss) : 0.0;
    if (nearest + T < 0.0) discard;

    // A sheet thinner than a pixel is drawn as wide as one, its light the same, or it breaks into dots
    float pixel = 0.8 / u_snPlace_pixels;
    // The turbulence's level a pixel holds a texel of at its finest reading, or a whole remnant's gas is sand
    float level = max(log2(34.0 * ${SUPERNOVA_VOLUME}.0 / u_snPlace_pixels), 0.0);
    vec3 wide = u_snZones_thin * vec3(1.0, 2.0, 2.8);
    float squarely = 1.0 / max(u_snZones_veil * u_snZones_veil, 1e-4);
    // How deep behind each sheet's front its light ends
    vec4 tail = vec4(-1.4 * off.z) + 3.3 * max(wide.z * SOFTER, vec4(pixel));
    // Where the ray runs in the waves' own volume, drawn out along the field and
    // turned; the broad waves, the crests, by all of it, the ripples on them by its root alone, or every thread is combed
    // one way
    mat3 crests = TURNED * drawnOut(u_snGas_drawn), ripples = TURNED * TURNED * drawnOut(sqrt(u_snGas_drawn));
    vec3 broadMid = crests * mid * BROAD + 0.13, broadWay = crests * way * BROAD;
    vec3 fineMid = ripples * mid * u_snWaves_tiles + 0.31, fineWay = ripples * way * u_snWaves_tiles;
    // Every ray stands at the same depths, or the waves' own rounding jitters each fold from pixel to pixel
    // A step is a sixth of a ripple and no more than a third of a mesh, or the net falls between two
    float stride = max(shown > 0.0 ? min(u_snWaves_step, 0.064 / u_snNet_tiles) : u_snWaves_step, pixel);
    float t = max(-ceil(T / stride), ceil(-nearest / stride)) * stride;
    // The net is drawn out a little too, as all the gas there was swept one way
    mat3 swept = TURNED * drawnOut(1.5);
    vec3 netMid = swept * mid * u_snNet_tiles + 0.57, netWay = swept * way * u_snNet_tiles;
    float h = 0.0;
    float before = 0.0;
    vec4 D0 = vec4(0.0), S0 = vec4(0.0), stood = vec4(0.0);
    vec3 fore = vec3(0.0), back = vec3(0.0);
    for (int i = 0; i < ${THREAD_STEPS} && t < T + stride; i++) {
      float r = sqrt(miss * miss + t * t), shape = 1.0, leans = 0.0;
      if (u_snWind_lopsided > 0.0) {
        vec3 out3 = (mid + way * t) / r;
        shape = shapeOf(out3);
        leans = (shapeOf(out3 + (way - out3 * (t / r)) * (0.01 / r)) - shape) * 100.0;
      }
      vec3 crest = broadMid + broadWay * t, from = fract(crest * ${THREAD_WAVES}.0 - 0.5);
      vec4 broad = textureLod(u_snRipples, crest, 0.0);
      // A card reads a straight line between texels, and those of the broad waves are wide enough apart to be seen as
      // facets, a comb of threads side by side: the line is bent as the waves are
      broad.x -= 0.5 * dot(from * (1.0 - from), textureLod(u_snBends, crest, 0.0).xyz);
      // How far outside the broad front this place stands, and how fast that changes along the ray
      float d = (miss * miss - 1.0 + t * t) / (r + 1.0) - (shape - 1.0) - u_snWaves_broad * broad.x;
      float rises = dot(broad.yzw, broadWay), s = t / r - leans - u_snWaves_broad * rises;
      // Where the front bulges its sheets lie apart and its ripples stand high, in its hollows they join and are calm
      float lifts = max(0.55 + 0.95 * broad.x, 0.12), lifting = lifts > 0.12 ? 0.95 * rises : 0.0;
      vec3 stands = ripple * lifts * RIPPLED, high = 0.87 * abs(stands);
      // Out of the net's layer its depth is the layer's own, before it or behind
      vec4 D = vec4(d + INNER * lifts, d + NET_FROM), S = vec4(s + INNER * lifting, s);
      // How far each one's light is from here at the least, whatever its waves do: what is clear of the ray is not read
      vec4 gap = vec4(max(D.xyz - high, -D.xyz - high - tail.xyz), shown > 0.0 ? max(d + NET_FROM, -d - u_snNet_deep) : 9.0);
      vec4 bends = vec4(BEND * u_snWaves_broad * BROAD * BROAD + 1.0);
      // What the next step may come to is read already, or a sheet between two steps, clear of both, is lost
      float soon = 1.3 * stride * abs(s) + 0.5 * bends.x * stride * stride;
      vec4 stand = vec4(vec3(min(gap.x, min(gap.y, gap.z)) < soon ? 1.0 : 0.0), gap.w < soon && shown > 0.0 ? 1.0 : 0.0);
      if (stand.x > 0.0) {
        vec4 fine = textureLod(u_snRipples, fineMid + fineWay * t, RIPPLES_READ);
        D.xyz -= stands * fine.x;
        S.xyz -= stands * dot(fine.yzw, fineWay) + ripple * lifting * fine.x * RIPPLED;
        gap.xyz = max(D.xyz, -D.xyz - tail.xyz);
        bends.xyz += BEND * abs(stands) * u_snWaves_tiles * u_snWaves_tiles;
      }
      if (stand.w > 0.0) {
        vec3 film = netMid + netWay * t;
        vec4 net = textureLod(u_snRipples, film, 1.0), small = textureLod(u_snRipples, film.yzx * 3.0 + 0.21, 2.0);
        float much = max(CRUMPLED + CRUMPLES * broad.x, 0.03), more = much > 0.03 ? CRUMPLES * rises : 0.0;
        D.w = (net.x + much * small.x - NET_HEIGHT) * u_snNet_high;
        S.w = (dot(net.yzw, netWay) + much * 3.0 * dot(small.yzw, netWay.yzx) + more * small.x) * u_snNet_high;
        gap.w = max(D.w, -D.w - tail.w);
        bends.w = 2.0 * BEND * u_snNet_high * u_snNet_tiles * u_snNet_tiles;
      }
      // How far the ray may leap: past what lies between it and the light of any sheet, by how fast it nears that sheet
      // here and how sharply the waves bend
      vec4 nears = mix(S, -S, step(vec4(0.0), D));
      gap = max(gap, vec4(0.0));
      vec4 between = 2.0 * gap / (nears + sqrt(nears * nears + 2.0 * bends * gap) + 1e-6);
      float leap = min(min(between.x, between.y), min(between.z, between.w));
      // The sheets whose light this step holds: where they end, and how far an arc between bends past its ends
      vec4 room = 0.15 * h * (abs(S0) + abs(S));
      vec4 meets = stand * stood * step(min(D0, D) - room, vec4(0.0)) * step(-tail, max(D0, D) + room);
      if (dot(meets, vec4(1.0)) > 0.0) {
        vec3 at = mid + way * t;
        // The clouds it runs through, whose edges feather: what lies outside them is dark but for the outermost sheet and
        // the net's faintest. The gas in them lies in streaks along the threads, so of a bundle a few carry the light
        vec4 cloud = textureLod(u_snVolume, at * 1.6, 0.0);
        vec4 patches = textureLod(u_snVolume, crests * at * 8.0 + 0.7, max(level - 2.1, 0.0));
        float inside = cloud.r + 0.35 * (patches.r - 0.5) - 0.76 + 0.52 * u_snClouds_cover;
        float met = smoothstep(0.0, 0.2, inside);
        float bare = u_snClouds_bare * (1.0 - smoothstep(-0.02, 0.16, inside));
        // The finer gas in them: its creases, at two scales, tear a film into a lace whose edges end in hairs
        float torn = 1.3 * (patches.g - 0.5), runs = 1.0;
        if (met > 0.03) {
          vec4 grain = textureLod(u_snVolume, at * 34.0 + 0.02 * broad.yzw, level);
          vec4 fibre = textureLod(u_snVolume, TURNED * at * 97.0 + 0.10 * grain.gra, level + 1.5);
          // A thread of the net shines on short runs of its length and all but goes out between them
          runs = exp(6.0 * (grain.r + grain.g - 1.0) - 0.2);
          torn += 1.6 * (0.30 - grain.b) + 1.1 * (0.30 - fibre.b);
        }
        torn *= 0.4 * u_snClouds_torn;
        vec3 own = exp(7.0 * (vec3(patches.r, patches.b * 0.9 + 0.17, 0.45 * (patches.b * 0.9 + 0.17) + 0.55 * patches.a) - 0.5) + 3.0 * (cloud.a - 0.5));
        float late = cloud.g + 0.45 * (patches.g - 0.5) - 1.0 + u_snZones_cooled;
        // The net fades in behind the front and out where it ends, and a little of it is everywhere
        float deep = -0.5 * (before + d);
        float netted = shown * (0.15 + 0.85 * met) * smoothstep(NET_FROM, 3.0 * NET_FROM, deep) * smoothstep(u_snNet_deep, 0.5 * u_snNet_deep, deep);
        // What the clouds leave next to no light in is not drawn
        meets *= step(vec4(0.01), vec4(bare + met, met, met, netted));
        // Its threads gather in bunches along the creases of a slower turbulence, some three meshes across, with dark between
        float bunched = exp(10.0 * (0.30 - patches.b) + 4.0 * (patches.r - 0.5));
        // The net's gas is cooled unevenly, clump by clump a loop across: here oxygen is left, there hydrogen, there sulphur
        // with hydrogen among it, and sulphur nearly alone where the gas is thin
        vec3 clump = NET_LINES * exp(ZONES * vec3(patches.r - 0.5, 0.0, cloud.g + 0.8 * (patches.g - 0.5) - 0.5));
        // Right behind the front the gas still shines in oxygen, beside sulphur teal
        float lately = smoothstep(0.35 * u_snNet_deep, 0.0, deep);
        clump.x += 0.6 * lately * (0.3 + clump.z);
        clump.y = (clump.y + (0.25 + 0.55 * met) * clump.z) * (1.0 - 0.75 * lately);
        clump *= 1.9 / dot(clump, vec3(1.0));
        vec3 light = vec3(0.0);
        // A sheet at a time, each pixel its own, or every sheet is run for all the pixels drawn together
        for (int k = 0; k < 4 && dot(meets, vec4(1.0)) > 0.0; k++) {
          vec4 one = meets.x > 0.0 ? vec4(1.0, 0.0, 0.0, 0.0) : meets.y > 0.0 ? vec4(0.0, 1.0, 0.0, 0.0) : meets.z > 0.0 ? vec4(0.0, 0.0, 1.0, 0.0) : vec4(0.0, 0.0, 0.0, 1.0);
          meets -= one;
          vec3 drawn = max(wide * dot(SOFTER, one), vec3(pixel));
          float age = smoothstep(-0.12, 0.12, late + dot(OLDER, one));
          vec3 held = sheetStep(dot(D0, one), dot(S0, one), dot(D, one), dot(S, one), h, off * (0.4 + age) * mix(1.0, 0.15, one.w), drawn, mix(squarely, 3.0, one.w)) * wide.x / drawn;
          light.y += bare * held.x * one.x;
          // Fresh, oxygen alone; as the gas cools hydrogen and then sulphur take over
          light += held * mix(vec3(1.0 - 0.85 * age, 0.04 + 0.92 * age, 0.72 * age * age) * own, clump, one.w) * (mix(met, netted * runs * bunched, one.w) * dot(vec4(BRIGHT, u_snNet_light), one) * exp(torn * dot(TEARS, one)));
        }
        if (t - 0.5 * h < 0.0) fore += light; else back += light;
      }
      stood = stand;
      before = d;
      D0 = D;
      S0 = S;
      // Where no sheet shines the ray leaps by what must lie between, in its light it goes a stride at a time
      float next = (floor(t / stride + 0.01) + 1.0 + min(floor(leap / stride), 60.0)) * stride;
      if (t <= -hollow && next > -hollow && hollow > stride) {
        next = floor(hollow / stride) * stride;
        stood = vec4(0.0);
      }
      h = next - t;
      t = next;
    }
    float bright = 1700.0 * u_snShock_aged * u_snGas_sheets;
    mat3 lines = mat3(u_snOxygen, u_snHydrogen, u_snSulphur);
    near = vec4(lines * developed(fore * bright) * u_snStage_bright, 1.0);
    far = vec4(lines * developed(back * bright) * u_snStage_bright, 1.0);
  }
`

// The threads' two layers laid over the march's, from their own size to the picture's
export const threadLayFragment = `#version 300 es
  precision highp float;
  precision highp sampler2DArray;
  layout(location = 0) out vec4 far;
  layout(location = 1) out vec4 near;
  uniform sampler2DArray u_snThreads;
  uniform vec2 u_snSize;
  // A layer read by Catmull and Rom's spline, which keeps a thread as narrow as it was drawn, in five reads: the four
  // corners' are next to nothing. A spline swings below its points beside a bright one, and light does not
  vec4 layer (vec2 at, vec2 size, float side) {
    vec2 middle = floor(at * size - 0.5) + 0.5, f = at * size - middle;
    vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
    vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), w12 = w1 + w2;
    vec2 p0 = (middle - 1.0) / size, p12 = (middle + w2 / w12) / size, p3 = (middle + 2.0) / size;
    vec4 a = vec4(texture(u_snThreads, vec3(p12, side)).rgb, 1.0) * (w12.x * w12.y);
    a += vec4(texture(u_snThreads, vec3(p12.x, p0.y, side)).rgb, 1.0) * (w12.x * w0.y);
    a += vec4(texture(u_snThreads, vec3(p12.x, p3.y, side)).rgb, 1.0) * (w12.x * w3.y);
    a += vec4(texture(u_snThreads, vec3(p0.x, p12.y, side)).rgb, 1.0) * (w0.x * w12.y);
    a += vec4(texture(u_snThreads, vec3(p3.x, p12.y, side)).rgb, 1.0) * (w3.x * w12.y);
    return vec4(max(a.rgb / a.a, 0.0), 1.0);
  }
  void main () {
    vec2 at = gl_FragCoord.xy / u_snSize, size = vec2(textureSize(u_snThreads, 0).xy);
    far = layer(at, size, 0.0);
    near = layer(at, size, 1.0);
  }
`
