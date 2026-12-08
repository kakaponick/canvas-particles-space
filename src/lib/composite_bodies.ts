// The composite pass's bodies: what stands at the holes and is drawn over the bent sky. The shadows, the
// Horizon Grid, a white hole's light, the photon rings, the traced disc, and a neutron star or a planet in
// the main hole's stead. composite_shader.ts joins these into the pass's fragment shader; the laws are in
// docs/scene.md ("The lens", "The traced disc", "A second black hole")

import { RING_BINS } from './ring_energy'
import { DISC_GLSL } from './disc_glsl'
import { RAY_IMAGE_SIDE } from './ray_image'
import { BLACK_BODY_GLSL } from './black_body'
import type { UniformRows } from './uniform_rows'

// The halvings that find the place of a neutron star's surface a pixel shows (neutronSeen): a bound the
// frame's time holds, each one a read of Ray Image's table for every pixel of the star. Ten leave the place
// within a thousandth of the part of the star that is seen
const NEUTRON_HALVINGS = 10

// The traced disc's packed uniforms, declared in the program built for it alone (TRACED_DISC)
export const DISC_ROWS = {
  // The traced disc: its share (0 = off), how much of what is behind it a stroke hides, the Doppler shift as
  // a multiple of nature's, 1 / twice its map's reach in Schwarzschild radii
  disc: ['share', 'hide', 'doppler', 'mapScale'],
  // The disc's look: the power of the shift its brightness goes as, the share of its colour a doubling of the shift turns, the
  // power of a thin disc's heat its light takes (0: none)
  discLook: ['beam', 'tint', 'heat']
} as const satisfies UniformRows

// The bodies' packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const BODIES_ROWS = {
  // The grid on the horizon: its brightness (0 turns it off), 1 / the camera's distance in Schwarzschild
  // radii, pixels of tan(angle / 2) from the hole, half the width of a line in pixels of the screen
  horizonGrid: ['light', 'camera', 'scale', 'line'],
  // The axis the Horizon Grid is drawn about: cosine and sine of its angle to the line to the camera, its turn on screen
  // from up toward the left; and the most light lines too dense to draw give
  horizonAxis: ['cos', 'sin', 'turn', 'haze'],
  // The longitude of the camera's meridian less the turn the horizon has made, the horizon's rate of turn per
  // M, cells per radian of latitude, cells round the equator
  horizonTurn: ['meridian', 'rate', 'cells', 'around'],
  // The Horizon Grid's look: the cell size in pixels of the screen below which its lines start to turn to haze and that at which the
  // haze is whole, the share of the shift the horizon's turn gives its light, the share of its brightness the
  // second hole's grid has
  horizonLook: ['hazeFrom', 'hazeTo', 'shift', 'companion'],
  // The second hole's grid, as horizonCells's look: pixels of tan(angle / 2) from it, its axis's turn on
  // screen, the camera's meridian less its horizon's turn, its rate of turn per M
  companionGrid: ['scale', 'turn', 'meridian', 'rate'],
  // The second hole as horizonCells's hole: its spin, the cosine and sine of its axis's angle to the line to the camera, 1 / the
  // camera's distance in its Schwarzschild radii
  companionHole: ['a', 'cos', 'sin', 'camera'],
  // The photon ring's line: its floor in screen pixels, how far outside the shadow's edge it stands in its own widths, how
  // far from the hole the ring is drawn in shadow radii, the width of its bell of light as a share of its own
  ringLine: ['floor', 'offset', 'reach', 'soft'],
  // The photon ring's glow: how far its tight core (x) and its wide skirt (y) reach, in black hole radii, and the share of the glow
  // each holds at the line
  ringGlowShape: ['reach.x', 'reach.y', 'share.x', 'share.y'],
  // A planet in the hole's stead: its light (0 = none), its radius, the light its night keeps, its air at the
  // rim
  planet: ['light', 'radius', 'night', 'air'],
  // The planet's sun seen from the camera; the map's u at the place of it facing the camera
  planetSun: ['sun.x', 'sun.y', 'sun.z', 'facing'],
  // A second black hole: centre, shadow radius (0 = none), Einstein radius
  companion: ['centre.x', 'centre.y', 'radius', 'einstein'],
  // The second hole's own spin a/M (0 = none) and the turn of its axis on screen from up toward the left
  companionSpin: ['a', 'turn'],
  // The second hole's ring: Doppler contrast (0 = none), the angle of the bright side, the light of what falls in (0 =
  // none)
  companionRing: ['doppler', 'side', 'feed']
} as const satisfies UniformRows

// A neutron star's packed uniforms, declared in the programs built for it alone (NEUTRON_STAR)
export const NEUTRON_ROWS = {
  // A neutron star in the hole's stead: brightness (0 = none), its radius, how far its glow reaches in radii,
  // how bright its glow (0 = none)
  neutron: ['light', 'radius', 'glow', 'glowLight'],
  // The heat of its surface (star_surface.ts): its pole's as a far camera sees it in kelvin, the ratio of the
  // crust's conduction across the field to along it, how far its gravity leans the dipole's field (squared),
  // what its light is multiplied by (1 / the luminance of the pole's own black body)
  neutronHeat: ['kelvin', 'chi', 'lean', 'scale'],
  // Its hot spot round the magnetic north pole: the cosines of the angles out to which it is whole and past
  // which it is gone, its share of the pole's fourth power of heat (0 = none)
  neutronSpot: ['inside', 'outside', 'heat'],
  // Its face: how fast its equator moves, a share of light's speed, the Doppler shift as a multiple of
  // nature's, how much its limb darkens, how bright its lit limb (0 = none)
  neutronFace: ['speed', 'doppler', 'darkening', 'lit'],
  // The neutron star's veins: how many across, how thin, how bright (0 = none); how far a slower noise bends them
  neutronVeins: ['across', 'thin', 'light', 'warp'],
  // The neutron star's plasma: its veins' layers, how much each grows out of the last (branching), how far their brightest runs to the
  // hot core, how much the underlayer stirs the plasma
  neutronPlasma: ['layers', 'branch', 'core', 'stir'],
  // How far the neutron star's plasma has flowed, in cells of the coarsest veins; how much its layers flow against one
  // another
  neutronFlow: ['flowed', 'cross'],
  // The neutron star's own gravity on the light of its face: Schwarzschild radii in its radius (0 = a flat
  // ball), how far round it the rim's ray leaves its surface, in radians
  neutronBend: ['depth', 'edge'],
} as const satisfies UniformRows

// A neutron star in the hole's stead, in the programs built for it alone (NEUTRON_STAR): a scene with no star
// runs a pass that carries none of its code, since a branch the scene never takes still cost the pass
// (docs/frame_cost.md). The noise of three numbers before it is the nebula's too
export const NEUTRON_GLSL = `  vec3 hash33 (vec3 p) {
    vec3 p3 = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yxz + 33.33);
    return fract((p3.xxy + p3.yxx) * p3.zyx);
  }

  // Three value noises of a place in space at the cost of one: each corner of the cell draws three numbers.
  // Spread as valueNoise3 is
  vec3 valueNoise33 (vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    vec2 e = vec2(1.0, 0.0);
    return 0.5 + 1.1602 * (mix(
      mix(mix(hash33(i), hash33(i + e.xyy), u.x), mix(hash33(i + e.yxy), hash33(i + e.xxy), u.x), u.y),
      mix(mix(hash33(i + e.yyx), hash33(i + e.xyx), u.x), mix(hash33(i + e.yxx), hash33(i + e.xxx), u.x), u.y),
      u.z
    ) - 0.5);
  }

#ifdef NEUTRON_STAR
  // Where on a neutron star the ray through a pixel left its surface: the sine and cosine of the angle
  // round the star's middle from the line to the camera, for a pixel "share" of the way from the middle to
  // the rim. The star's own gravity bends the light of its face (u_neutronBend_depth: Schwarzschild radii in
  // its radius): the ray seen b from the middle left the sphere where a point of it is seen b from the
  // centre, b(R, psi), the law Ray Image draws matter by, read from its table (ray_image.ts: what the lens
  // adds to R sin(psi), as a multiple of the weak field's), so matter that lands on the star is drawn where
  // its surface is. The rim's ray grazes the surface u_neutronBend_edge round the star, past the quarter turn
  // a flat ball ends at, and from the middle to there b only grows, so the angle is found by halving
  vec2 neutronSeen (float share) {
    float u = u_neutronBend_depth;
    float seen = share / (u * sqrt(1.0 - u));
    float row = (sqrt(u) * RAY_LAST + 0.5) / RAY_SIDE;
    float low = 0.0;
    float high = u_neutronBend_edge;
    for (int i = 0; i < NEUTRON_HALVINGS; i++) {
      float psi = 0.5 * (low + high);
      float straight = sin(psi) / u;
      // 1 - cos(psi), which near the middle is the small difference of two near numbers
      float halfSine = sin(0.5 * psi);
      float turn = 2.0 * halfSine * halfSine;
      float lens = 2.0 * turn * turn / u;
      float adds = texture2D(u_rayImage, vec2((psi / PI * RAY_LAST + 0.5) / RAY_SIDE, row)).r * lens / max(2.0 * (straight + sqrt(straight * straight + lens)), 0.000001);
      if (straight + adds < seen) low = psi;
      else high = psi;
    }
    float psi = 0.5 * (low + high);
    return vec2(sin(psi), cos(psi));
  }

${BLACK_BODY_GLSL}

  // (T / T_pole)^4 at a place of a neutron star's surface whose cosine from the magnetic north pole is c
  // (surfaceHeat in star_surface.ts): heat leaves the crust along the dipole's field, so the surface is as hot
  // as the field stands upright there (Greenstein and Hartke), the field leaning from the normal by tan theta
  // / 2 in flat space and by u_neutronHeat_lean times that in the star's own gravity; the hot spot, where it
  // is on, sets the heat round the north pole
  float neutronHeat (float c) {
    float c2 = c * c;
    float along = 4.0 * c2 / (4.0 * c2 + u_neutronHeat_lean * (1.0 - c2));
    float heat = along + u_neutronHeat_chi * (1.0 - along);
    if (u_neutronSpot_heat > 0.0) heat = mix(heat, u_neutronSpot_heat, smoothstep(u_neutronSpot_outside, u_neutronSpot_inside, c));
    return heat;
  }

  // The light a place of a neutron star's surface sends the camera, made linear (surfaceLight in
  // star_surface.ts): "at" the place, a unit vector from the star's middle (right, up, toward the camera),
  // mu the cosine of the angle its light leaves the surface at, lean the sine of that angle over the sine of
  // the place's angle from the line to the camera. The surface is a black body at its heat, seen redder by
  // the climb out of the star's well (in u_neutronHeat_kelvin) and shifted by the turn's Doppler, the light's
  // way along the turn's being lean times its way toward the camera; its limb darkens as an atmosphere's, by
  // the angle in the surface's own frame
  vec3 neutronLight (vec3 at, float mu, float lean) {
    float kelvin = u_neutronHeat_kelvin * sqrt(sqrt(neutronHeat(dot(at, u_neutronMagnet))));
    float shift = 1.0;
    if (u_neutronFace_speed > 0.0) {
      vec3 v = u_neutronFace_speed * cross(u_neutronSpin, at);
      shift = pow(sqrt(max(1.0 - dot(v, v), 0.0)) / (1.0 - lean * v.z), u_neutronFace_doppler);
    }
    float limb = 1.0 - u_neutronFace_darkening * (1.0 - clamp(shift * mu, 0.0, 1.0));
    return blackBodyLight(kelvin * shift) * (limb * u_neutronHeat_scale);
  }

  // The veins of a plasma laid over the surface: a show, which nature does not draw (Vein Light 0 draws
  // none), read at the place in the star's own frame, so they turn with it about its axis and crowd toward
  // the limb as a sphere's markings do. A ridged multifractal: each layer of noise is twice as fine as the
  // last and grows only in the broad band round the ridge the layer before drew (Branching), so the fine
  // veins run on beside the coarse ones as streaks and swirls of current rather than lie in their own cells.
  // The plasma flows: each layer drifts through its noise along a direction of its own, faster the finer it
  // is, and Flow Cross turns every other layer against the one before, so where their ridges cross the veins
  // keep meeting, merging and parting; the slow noise that bends the veins drifts too. A slower noise bends
  // the place they are read at (Vein Wander), so they wander. Where a vein is brightest its colour runs to
  // the hot core's (Hot Core). Returns the veins' light, and in w how much a turbulent underlayer brightens
  // or darkens the surface between them (Turbulence). NEUTRON_LAYERS holds the loop for the GPU's unrolling;
  // Vein Layers stops it sooner, and each layer is another read of the noise for every pixel of the star
  vec4 neutronVeins (vec3 at, float px) {
    vec3 north = cross(u_neutronSpin, u_neutronMeridian);
    vec3 q = vec3(dot(at, u_neutronMeridian), dot(at, north), dot(at, u_neutronSpin)) * u_neutronVeins_across;
    float flowed = u_neutronFlow_flowed;
    vec3 slow = valueNoise33(q * 0.5 + vec3(0.31, 0.83, -0.47) * flowed * 0.35);
    if (u_neutronVeins_warp > 0.0) q += u_neutronVeins_warp * 2.0 * (slow - 0.5);
    float veins = 0.0;
    float weight = 1.0;
    float share = 1.0;
    // A layer's cell across the screen, in its pixels: a layer whose cells come down to a few pixels fades
    // out, or its thin ridges break into dots of single pixels
    float cell = u_neutron_radius / max(u_neutronVeins_across, 0.001) / px;
    for (int layer = 0; layer < NEUTRON_LAYERS; layer++) {
      if (float(layer) >= u_neutronPlasma_layers) break;
      // The layer's own direction of flow, its speed growing with how fine it is, every other one turned
      // against the last by Flow Cross
      float f = float(layer) + 1.0;
      vec3 way = normalize(vec3(sin(f * 2.4), cos(f * 1.7), sin(f * 3.1 + 1.0)));
      float side = mod(float(layer), 2.0) < 0.5 ? 1.0 : 1.0 - 2.0 * u_neutronFlow_cross;
      float broad = 1.0 - abs(2.0 * valueNoise3(q + way * side * flowed * (1.0 + 0.6 * float(layer))) - 1.0);
      veins += share * pow(broad, u_neutronVeins_thin) * weight * smoothstep(4.0, 12.0, cell);
      // The next layer grows in the broad band round this one's ridge, not in its thin line alone, so its
      // veins run on beside the ridge as lines rather than show through it as dots
      weight = clamp(broad * broad * weight * u_neutronPlasma_branch, 0.0, 1.0);
      // How much finer and fainter each layer is, and the lit limb's cube below, are constants for the
      // frame's time: as uniforms they cost the composite pass of a scene with no star (docs/frame_cost.md)
      q = q * 2.03 + vec3(1.7, 9.2, 4.1);
      cell /= 2.03;
      share *= 0.6;
    }
    veins = min(veins, 1.0);
    // The underlayer: the slow noise already read, its three numbers a coarse turbulence round the middle
    float stir = 1.0 + u_neutronPlasma_stir * (abs(slow.x - 0.5) + abs(slow.y - 0.5) - 0.5) * 2.0;
    vec3 vein = mix(u_neutronVein, u_neutronCore, u_neutronPlasma_core * veins * veins * veins);
    return vec4(vein * veins * u_neutronVeins_light, max(stir, 0.0));
  }

  // A neutron star drawn in the hole's stead (Neutron Star above 0), "fromHole" from its middle: a ball of the
  // radius its rim is seen at, each pixel the light of the place of the surface whose ray reaches the camera
  // there (neutronSeen, as the star's own gravity bends it), as hot as its dipole makes it, turning about the
  // star's spin's axis (neutronLight), made the screen's numbers. Over it, where they are on, the shows nature
  // does not draw: the veins, a lit limb, and a glow round the ball that falls off as the square of the share
  // of Glow Reach left
  vec3 neutronStar (vec3 color, vec2 fromHole, float px) {
    float d = length(fromHole) / u_neutron_radius;
    float edge = 2.0 * px / u_neutron_radius;
    vec3 glow = color;
    if (d > 1.0 - edge) {
      if (u_neutron_glowLight > 0.0) {
        float left = clamp(1.0 - (d - 1.0) / max(u_neutron_glow, 0.001), 0.0, 1.0);
        glow += u_neutronVein * u_neutron_light * u_neutron_glowLight * left * left;
      }
      if (d >= 1.0) return glow;
    }
    vec2 p = fromHole / u_neutron_radius;
    // The way the light leaves the surface: on a ball that bends no light the place facing the pixel, and
    // the cosine of its angle to the normal is sqrt(1 - (b / b_rim)^2) whether the light is bent or not
    vec3 n = vec3(p.x, -p.y, sqrt(max(1.0 - dot(p, p), 0.0)));
    vec3 at = n;
    float lean = 1.0;
    if (u_neutronBend_depth > 0.0) {
      vec2 place = neutronSeen(min(d, 1.0));
      at = vec3(vec2(p.x, -p.y) * (place.x / max(d, 0.000001)), place.y);
      lean = d / max(place.x, 0.000001);
    }
    vec3 body = pow(neutronLight(at, n.z, lean), vec3(1.0 / 2.2));
    if (u_neutronVeins_light > 0.0) {
      vec4 veins = neutronVeins(at, px);
      body = body * veins.w + veins.rgb;
    }
    if (u_neutronFace_lit > 0.0) body += u_neutronVein * pow(1.0 - n.z, 3.0) * u_neutronFace_lit;
    return mix(glow, body * u_neutron_light, smoothstep(1.0, 1.0 - edge, d));
  }
#endif`.replace('NEUTRON_HALVINGS', String(NEUTRON_HALVINGS))
  .replace(/RAY_LAST/g, `${RAY_IMAGE_SIDE - 1}.0`)
  .replace(/RAY_SIDE/g, `${RAY_IMAGE_SIDE}.0`)

export const PLANET_GLSL = `  // A planet drawn in the hole's stead (Planet above 0), "fromHole" from its middle: a ball of the radius of
  // its surface wrapped in its map, seen from far enough that its face is a disc, lit by its sun as a matte
  // surface is, its night keeping a share of the light and its air tinting the rim where the light crosses
  // most of it. The light is worked out on the map's colours made linear, as the eye adds light, and turned
  // back. The map is read in uniform control flow, every pixel alike, at the place of the ball nearest the
  // pixel (its rim for a pixel beyond it), so the GPU's level of detail holds along the limb (GLSL ES 1.00
  // under WebGL2 has no textureGrad nor derivatives to give it otherwise). It covers whatever is behind it, never lets it through: its light only dims it
  vec3 planetBody (vec3 color, vec2 fromHole, float px) {
    vec2 p = fromHole / u_planet_radius;
    float d = length(p);
    vec2 q = p / max(d, 1.0);
    vec3 n = vec3(q.x, -q.y, sqrt(max(1.0 - dot(q, q), 0.0)));
    vec3 w = vec3(dot(u_planetX, n), dot(u_planetY, n), dot(u_planetZ, n));
    // A hair off the pole's own point, where atan has no answer
    float u = atan(w.y, w.x + 1e-7) / (2.0 * PI) + 0.5;
    float v = 0.5 - asin(clamp(w.z, -1.0, 1.0)) / PI;
    // Two readings of the longitude, one cut on the far meridian and one on the near, each blended out where
    // its cut is: the GPU picks a read's level of detail from its neighbours' places, and across a cut, where
    // the place jumps a whole turn, it reads the smallest level, a dark line from a pole to the rim
    float off = fract(u - u_planetSun_facing + 0.5) - 0.5;
    float nearCut = smoothstep(0.3, 0.42, abs(off));
    vec3 farRead = texture2D(u_planetMap, vec2(u_planetSun_facing + off, v)).rgb;
    vec3 nearRead = texture2D(u_planetMap, vec2(u_planetSun_facing + fract(u - u_planetSun_facing), v)).rgb;
    vec3 ground = pow(mix(farRead, nearRead, nearCut), vec3(2.2));
    float sun = dot(n, u_planetSun_sun);
    vec3 light = ground * (u_planet_night + (1.0 - u_planet_night) * max(sun, 0.0));
    if (u_planet_air > 0.0) {
      // The power is a constant for the frame's time, as the neutron star's are (docs/frame_cost.md)
      float slant = pow(1.0 - n.z, 2.5);
      light = mix(light, pow(u_planetHaze, vec3(2.2)) * smoothstep(-0.3, 0.6, sun), clamp(u_planet_air * slant, 0.0, 1.0));
    }
    float edge = px / u_planet_radius;
    return mix(color, pow(light, vec3(1.0 / 2.2)) * u_planet_light, 1.0 - smoothstep(1.0 - edge, 1.0 + edge, d));
  }`

// The traced disc's light, in the program built for it alone (TRACED_DISC)
export const DISC_LIGHT_GLSL = `#ifdef TRACED_DISC
  // Where the ray crosses the equator (disc_glsl.ts): discRadii(slope, u, phi0, out b, out there)
  ${DISC_GLSL}

  // The traced disc seen through a pixel "offset" from the hole, "dist" from it in the lens's measure: the
  // ray the Ray Traced lens follows for the pixel crosses the equator at most DISC_CROSSINGS times, and at
  // each the map of the flows that lie there (u_discMap) is read, nearest the camera first, each crossing
  // hiding what lies behind it by its own coverage times u_disc_hide. Returns the light the disc sends, to be
  // added, and in w the share of what lies behind it that comes through.
  // The lens's camera looks at the hole: hole to camera is -ahead, and the ray's plane is spanned by that and
  // the pixel's direction on the screen. The matter turns on a circular orbit at nature's speed about
  // u_discAxis, and its light is shifted by g (discShift) raised to the Doppler multiple, brighter as g to
  // the power u_discLook_beam (4 is a surface's light) and turned toward the ring's approaching and receding
  // colours by u_discLook_tint for each doubling of g, and by the heat a thin disc has there (discHeat) to the
  // power u_discLook_heat
  vec4 discLight (vec2 offset, float dist) {
    float slope = dist / u_trace_scale;
    // A ray never comes nearer the hole than its impact parameter less one Schwarzschild radius, so one that
    // passes the map's reach by more than that crosses nothing on it. Its neighbours that do read the map
    // read it at its edge, where nothing is
    float aim = 2.0 * slope / ((1.0 + slope * slope) * u_trace_camera * sqrt(1.0 - u_trace_camera));
    if (aim > 0.5 / u_disc_mapScale + 1.0) return vec4(0.0, 0.0, 0.0, 1.0);
    vec2 across = offset / max(length(offset), 0.0001);
    // Where the plane is crossed: cos(phi) toward + sin(phi) side = 0, first in (0, pi]
    vec2 first = vec2(dot(across, u_discAxis.xy), u_discAxis.z);
    first = vec2(-first.x, -first.y);
    if (first.y < 0.0) first = -first;
    float phi0 = atan(first.y, first.x);
    if (phi0 <= 0.0) {
      phi0 += PI;
      first = -first;
    }
    first /= max(length(first), 0.000001);
    float b;
    vec3 there;
    vec3 radii = discRadii(slope, u_trace_camera, phi0, b, there);
    // The photon's angular momentum about the axis the matter turns about
    float spin = -b * (across.y * u_discAxis.x - across.x * u_discAxis.y);
    vec3 light = vec3(0.0);
    float through = 1.0;
    for (int i = 0; i < DISC_CROSSINGS; i++) {
      float r = radii[i];
      float side = mod(float(i), 2.0) < 0.5 ? 1.0 : -1.0;
      // The crossing in the camera's right, down and ahead, and in the equator's own two directions. The map
      // is read by every pixel, where the ray is no longer there too, and what it holds counts only where
      // it is and inside the map
      vec3 at = r * side * vec3(first.y * across, -first.x);
      vec2 onMap = 0.5 + vec2(dot(at, u_discX), dot(at, u_discY)) * u_disc_mapScale;
      vec4 matter = texture2D(u_discMap, onMap);
      if (there[i] > 0.0 && abs(onMap.x - 0.5) < 0.5 && abs(onMap.y - 0.5) < 0.5 && matter.a > 0.0) {
        float shift = pow(discShift(r, spin), u_disc_doppler);
        // Disc Heat: the gas there is that share of the disc's hottest, its colour's frequency goes as its
        // heat and its light as the fourth power, so the colour seen is the shift's times the heat's
        float warm = 1.0;
        if (u_discLook_heat > 0.0) warm = exp2(u_discLook_heat * discHeat(r));
        float seen = shift * warm;
        vec3 toward = (seen > 1.0 ? u_ringApproaching : u_ringReceding) * max(matter.r, max(matter.g, matter.b));
        light += through * mix(matter.rgb, toward, min(abs(log2(seen)) * u_discLook_tint, 1.0)) * pow(shift, u_discLook_beam) * (warm * warm * warm * warm) * u_disc_share;
        through *= 1.0 - matter.a * u_disc_hide * u_disc_share;
      }
    }
    return vec4(light, through);
  }
#endif`

export const HORIZON_GLSL = `  // The ray through a point of a shadow, offset from its hole and dist from it in the shadow's own measure,
  // seen at scale pixels of tan(angle / 2) from the hole about an axis turned axisTurn on the screen: psi
  // from the line to the hole and chi round it from the axis, each as (sine, cosine)
  void horizonAim (vec2 offset, float dist, float scale, float axisTurn, out vec2 psi, out vec2 chi) {
    float slope = dist / scale;
    psi = vec2(2.0 * slope, 1.0 - slope * slope) / (1.0 + slope * slope);
    vec2 across = vec2(offset.x, -offset.y) / max(length(offset), 0.0001);
    vec2 axis = vec2(cos(axisTurn), sin(axisTurn));
    chi = vec2(across.y * axis.x - across.x * axis.y, across.x * axis.x + across.y * axis.y);
  }

  // The grid on a horizon seen through a point of its shadow: the ray through it is followed back to where
  // it left the horizon (kerrHorizonFrom), and the latitude and longitude there are returned in cells, each
  // of its own size (u_horizonTurn_cells a radian of latitude, u_horizonTurn_around round the equator). The longitude
  // is the horizon's own: the camera's meridian's, plus how far round the ray took it, less how far the
  // horizon has turned by the time the light left it, Omega_H times the camera's time less the light's
  // delay. hole = (spin, cosine and sine of the axis's angle to the line to the camera, 1 / the camera's
  // distance in Schwarzschild radii); look = (pixels of tan(angle / 2) from the hole, the axis's turn on
  // screen, the camera's meridian less the horizon's turn, Omega_H)
  vec2 horizonCells (vec2 offset, float dist, vec4 hole, vec4 look) {
    vec2 psi;
    vec2 chi;
    horizonAim(offset, dist, look.x, look.y, psi, chi);
    vec4 left = kerrHorizonFrom(psi, chi, hole);
    float latitude = atan(length(left.xy), left.z);
    float longitude = atan(left.y, left.x) + look.z + look.w * left.w;
    return vec2(latitude * u_horizonTurn_cells, longitude * u_horizonTurn_around / (2.0 * PI));
  }

  // How much of the line light of a horizon's grid a point of its shadow shows. Its lines keep a width in
  // pixels of the screen: how many cells a pixel spans is read from two more rays a pixel to the right and a
  // pixel down, the derivative the width is measured by. Where the cells shrink to a few pixels, toward the
  // shadow's edge where the rays wind round the hole ever more times and toward the poles, the lines give
  // way to the light they would share, up to a ceiling, as a cell shrinks from u_horizonLook_hazeFrom pixels of the
  // screen to u_horizonLook_hazeTo
  float horizonLines (vec2 offset, float dist, float oval, float px, vec4 hole, vec4 look) {
    vec2 toRight = offset + vec2(px, 0.0);
    vec2 toBelow = offset + vec2(0.0, px);
    vec2 here = horizonCells(offset, dist, hole, look);
    vec2 alongX = horizonCells(toRight, length(toRight) * oval, hole, look) - here;
    vec2 alongY = horizonCells(toBelow, length(toBelow) * oval, hole, look) - here;
    alongX.y -= u_horizonTurn_around * floor(alongX.y / u_horizonTurn_around + 0.5);
    alongY.y -= u_horizonTurn_around * floor(alongY.y / u_horizonTurn_around + 0.5);
    vec2 perPixel = max(vec2(length(vec2(alongX.x, alongY.x)), length(vec2(alongX.y, alongY.y))), 0.000001);
    vec2 fromLine = abs(fract(here + 0.5) - 0.5) / perPixel;
    vec2 line = clamp(u_horizonGrid_line - fromLine + 0.5, 0.0, 1.0);
    vec2 haze = min(2.0 * u_horizonGrid_line * perPixel, u_horizonAxis_haze);
    line = mix(haze, line, smoothstep(u_horizonLook_hazeTo, u_horizonLook_hazeFrom, 1.0 / perPixel));
    return max(line.x, line.y);
  }

  // The shift of the light leaving a turning horizon toward the camera, its frequency there over its own:
  // 1 / (1 - Omega_H lambda), lambda the ray's angular momentum about the axis over its energy. That is the
  // part the horizon's turn gives, the side turning toward the camera blue, the other red; the part its
  // depth gives would redden all of it without end, since no light leaves a real horizon, and is left out
  float horizonShift (vec2 offset, float dist) {
    vec2 psi;
    vec2 chi;
    horizonAim(offset, dist, u_horizonGrid_scale, u_horizonAxis_turn, psi, chi);
    float radial;
    vec4 aim = kerrAim(psi, chi, u_spin_a, u_horizonAxis_cos, max(u_horizonAxis_sin, 1e-5), u_horizonGrid_camera, radial);
    return 1.0 / max(1.0 - u_horizonTurn_rate * aim.x, 0.2);
  }

  // A colour as light shifted by g: its three channels taken as a spectrum of three bins and moved toward
  // blue for g above 1, toward red below, a bin an octave at most, and brightened as g^4, the light of every
  // frequency together; all of it by the share given, 0 leaving the colour as it is
  vec3 shiftedLight (vec3 c, float g, float share) {
    float t = clamp(log2(g), -1.0, 1.0) * share;
    vec3 moved = t > 0.0
      ? vec3(c.r * (1.0 - t), c.g * (1.0 - t) + c.r * t, c.b + c.g * t)
      : vec3(c.r - c.g * t, c.g * (1.0 + t) - c.b * t, c.b * (1.0 + t));
    return moved * pow(g, 4.0 * share);
  }`

// main: the shadows, the Horizon Grid, a white hole's light and the two photon rings
export const BODIES_MAIN = `    // Each black hole's shadow also hides the part of the other's ring that lies behind it: the nearer one's
    // hides the farther one's ring, and side by side each hides the other's
    float besideCompanion = 1.0;
    if (u_companion_radius > 0.0) {
      besideCompanion = smoothstep(companionEdge - px, companionEdge + px, companionDist);
      color *= besideCompanion;
    }

    if (u_horizon > 0.0) {
      float besideHole = smoothstep(shadowEdge - px, shadowEdge + px, dist);
      if (u_spin_a > 0.0) besideHole *= 1.0 - fallen * u_trace_share;
      color *= besideHole;

      // The grid on the horizon, in the shadow it fills (horizonLines), in Grid Color shifted as far as Horizon
      // Shift says by the horizon's turn (horizonShift). A white hole's shadow is its surface instead: the
      // same lines run across its light as dark ones, so the grid is the surface's, and the light is what the
      // shadow shows as its share of the white hole grows
      float whiteShare = u_whiteHole * (1.0 - besideHole) * besideCompanion;
      float gridShade = 0.0;
      if (u_horizonGrid_light > 0.0 && (dist < shadowEdge + px || fallen > 0.0)) {
        float oval = dist / max(length(offset), 0.0001);
        float lines = horizonLines(offset, dist, oval, px, vec4(u_spin_a, u_horizonAxis_cos, u_horizonAxis_sin, u_horizonGrid_camera),
          vec4(u_horizonGrid_scale, u_horizonAxis_turn, u_horizonTurn_meridian, u_horizonTurn_rate));
        vec3 gridLight = u_gridColor;
        if (u_horizonLook_shift > 0.0 && u_horizonTurn_rate > 0.0) gridLight = shiftedLight(u_gridColor, horizonShift(offset, dist), u_horizonLook_shift);
        color += gridLight * u_horizonGrid_light * lines * (1.0 - besideHole) * besideCompanion * (1.0 - u_whiteHole);
        gridShade = u_horizonGrid_light * lines;
      }
      color += u_whiteColor * whiteShare * (1.0 - gridShade);
      // The second hole's horizon carries the same grid, about its own spin's axis (the main grid's while it does
      // not spin), twisted and turning as its spin gives; the main hole's shadow covers it as its covers the
      // main one's
      if (u_horizonGrid_light > 0.0 && u_horizonLook_companion > 0.0 && u_companion_radius > 0.0 && companionDist < companionEdge + px) {
        float lines = horizonLines(fromCompanion, companionDist, 1.0, px, u_companionHole, u_companionGrid);
        color += u_gridColor * u_horizonGrid_light * u_horizonLook_companion * lines * (1.0 - besideCompanion) * besideHole;
      }

      // The second black hole's ring: the main ring's line along its own outline, lit by what falls into it
      // (the second row of the field's light) and brighter on its Doppler side
      if (u_companion_radius > 0.0 && u_ring > 0.0 && companionDist < companionEdge * u_ringLine_reach) {
        float ringLine = u_ringLine_floor * px + u_ringWidth * u_companion_radius;
        float fromLine = companionDist - companionEdge - u_ringLine_offset * ringLine;
        float inner = fromLine / (u_ringLine_soft * ringLine);
        float line = exp(-inner * inner);
        if (u_ringGlow > 0.0) {
          vec2 spread = fromLine / (u_companion_radius * u_ringGlowShape_reach);
          line += u_ringGlow * dot(u_ringGlowShape_share, exp(-spread * spread));
        }
        float companionAngle = atan(fromCompanion.y, fromCompanion.x);
        float lit = u_ringBase;
        if (u_companionRing_feed > 0.0) {
          float turn = (companionAngle - u_ringPhase) / (2.0 * PI);
          float bin = 1.0 / ${RING_BINS}.0;
          float left = 0.5 * texture2D(u_ringLight, vec2(turn, 0.75)).r +
            0.25 * (texture2D(u_ringLight, vec2(turn - bin, 0.75)).r + texture2D(u_ringLight, vec2(turn + bin, 0.75)).r);
          lit += u_companionRing_feed * left / (1.0 + left);
        }
        vec3 tint = u_ringColor;
        float boost = 1.0;
        if (u_companionRing_doppler > 0.0) {
          float side = cos(companionAngle - u_companionRing_side);
          boost = (1.0 + 0.5 * u_companionRing_doppler * side) / (1.0 + 0.5 * u_companionRing_doppler);
          boost *= boost * boost;
          tint = mix(u_ringColor, side > 0.0 ? u_ringApproaching : u_ringReceding, abs(side) * u_companionRing_doppler * u_companionRing_doppler);
        }
        color += tint * u_ring * boost * lit * line * mix(besideHole, 1.0, clamp(u_pairDepth_nearer, 0.0, 1.0));
      }

      // Photon ring: light that circled the hole before escaping, a hair-thin line hugging the shadow, along
      // its outline when the hole spins
      if (u_ring > 0.0 && dist < shadowEdge * u_ringLine_reach) {
        // Added to a floor rather than clamped to it, so every step of Thickness shows
        float ringLine = u_ringLine_floor * px + u_ringWidth * u_horizon;
        float fromLine = dist - shadowEdge - u_ringLine_offset * ringLine;
        float inner = fromLine / (u_ringLine_soft * ringLine);
        float line = exp(-inner * inner);
        // The glow is the light a camera spreads around a line this bright: tight around the line with a
        // faint wide skirt, on both sides of it. It scales with the hole and is gone well inside the
        // reach of this branch (u_ringLine_reach, which grows with the glow), so it never ends in an edge
        if (u_ringGlow > 0.0) {
          vec2 spread = fromLine / (u_horizon * u_ringGlowShape_reach);
          line += u_ringGlow * dot(u_ringGlowShape_share, exp(-spread * spread));
        }

        // The ring burns brighter where the simulation drops matter into the hole
        float ringAngle = atan(offset.y, offset.x);
        float ringTurn = (ringAngle - u_ringPhase) / (2.0 * PI);
        float infall = texture2D(u_ringEnergy, vec2(ringTurn, 0.5)).r;
        if (u_ringField > 0.0) {
          // The field's light is spread over a bin's neighbours here and joins what the stars and the flows
          // left, before the whole saturates softly
          float bin = 1.0 / ${RING_BINS}.0;
          float left = infall / max(1.0 - infall, 0.004) + 0.5 * texture2D(u_ringLight, vec2(ringTurn, 0.25)).r +
            0.25 * (texture2D(u_ringLight, vec2(ringTurn - bin, 0.25)).r + texture2D(u_ringLight, vec2(ringTurn + bin, 0.25)).r);
          infall = left / (1.0 + left);
        }
        line *= u_ringBase + u_ringFeed * infall;

        // Doppler beaming: light moving towards the viewer is brighter and bluer, the far side dimmer and redder
        float side = cos(ringAngle - u_ringSide);
        // Scaled so the bright side peaks at the ring's brightness: clipping to white would thicken the line
        float boost = (1.0 + 0.5 * u_ringDoppler * side) / (1.0 + 0.5 * u_ringDoppler);
        // The colour follows the square of the contrast: a mild one only brightens and dims the sides of
        // a white ring, a strong one also turns them blue and red
        vec3 tint = mix(u_ringColor, side > 0.0 ? u_ringApproaching : u_ringReceding, abs(side) * u_ringDoppler * u_ringDoppler);
        color += tint * u_ring * boost * boost * boost * line * mix(besideCompanion, 1.0, clamp(-u_pairDepth_nearer, 0.0, 1.0));
      }
    }`

// main: the traced disc over all that is behind it
export const DISC_MAIN = `    // The traced disc lies over all that is behind it, the shadow and the rings too: a ray that falls in still
    // crosses the near side of the disc on its way. It needs the Ray Traced lens, which the scene sees to.
    // Only the program built for it has it (compositeDiscFragmentShaderSource)
#ifdef TRACED_DISC
    if (u_disc_share > 0.0) {
      vec4 disc = discLight(offset, dist);
      color = color * disc.w + disc.rgb * u_exposure;
    }
#endif`
