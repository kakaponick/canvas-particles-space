// The composite pass's bodies: what stands at the holes and is drawn over the bent sky. The shadows, the
// Horizon Grid (a white hole's light over it is the show's, whiteHoleLight of composite_show.ts), the photon
// rings, the traced disc, and a neutron star or a planet in the main hole's stead. composite_shader.ts joins
// these into the pass's fragment shader; the laws are in
// docs/scene.md ("The lens", "The traced disc", "A second black hole")

import { RING_BINS } from './ring_energy'
import { DISC_GLSL } from './disc_glsl'
import { RAY_IMAGE_ROWS, RAY_IMAGE_SIDE } from './ray_image'
import { CAMERA_LEG_GLSL } from './behind_glsl'
import { LEAN_CELLS } from './star_surface'
import { MERGER_LEAN_ROW, MERGER_SAMPLES, MERGER_TEXTURE_ROWS } from './merger_ring'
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
  // The disc's look: the share of the flows' colour a doubling of the shift turns, the power of a thin disc's
  // heat its light takes (0: none, the flows' own colours), the heat of its hottest ring, kelvin, and what its
  // black body's colour is multiplied by (heatScale in shift_light.ts)
  discLook: ['tint', 'heat', 'kelvin', 'scale'],
  // The disc's gas: its inner edge, the last stable orbit of the disc's tilt round the spin, in Schwarzschild
  // radii; log2 of its hottest ring's flux (discHeatPeak in disc_heat.ts); the spin of the equator's disc with
  // that edge, a / M along the axis the gas turns about (discSpin); the doublings growing space stretches its light
  // by for each of the lens's Schwarzschild radii of the straight line from it to the camera (E9; 0 with no growth)
  discOrbit: ['last', 'peak', 'spin', 'growth']
} as const satisfies UniformRows

// The bodies' packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const BODIES_ROWS = {
  // The grid on the horizon: its brightness (0 turns it off), 1 / the camera's distance in Schwarzschild
  // radii, pixels of tan(angle) from the hole, half the width of a line in pixels of the screen
  horizonGrid: ['light', 'camera', 'scale', 'line'],
  // The main hole's growth H r_s / c while the camera moves with the growth (F41; 0 for the static camera), whose
  // pixels' paths the grid follows as the static camera's (comovingStill)
  horizonGrowth: ['growth', ''],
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
  // The second hole's grid, as horizonCells's look: pixels of tan(angle) from it, its axis's turn on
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
  // Growing space's stretch of what is drawn at the holes (E9; all 0 with no growth): the doublings of the straight
  // line from the main hole to the camera and of the line from the second (grownPerPixel of shift_light.ts times
  // each), and the radius of a neutron star and of a planet in the main hole's stead over the camera's distance from
  // its middle, by which a place of its face stands nearer the camera than the middle or farther
  holeStretch: ['main', 'companion', 'star', 'planet'],
  // A second black hole: its shadow's radius (0 = none) and its Einstein ring's, on the plane square to its
  // direction (u_companionAhead), where a static camera where the scene's stands sees them
  companion: ['radius', 'einstein'],
  // The second hole's own spin a/M (0 = none), the turn of its axis on screen from up toward the left, and the cosine
  // and sine of its axis's angle to the line to the camera
  companionSpin: ['a', 'turn', 'cos', 'sin'],
  // The second hole's ring: Doppler contrast (0 = none), the angle of the bright side, the light of what falls in (0 =
  // none), the light it has with nothing falling in (Base Light; the main ring's gives way to the traced disc,
  // which crosses round the main hole alone)
  companionRing: ['doppler', 'side', 'feed', 'base']
} as const satisfies UniformRows

// A neutron star's packed uniforms, declared in the programs built for it alone (NEUTRON_STAR)
export const NEUTRON_ROWS = {
  // A neutron star in the hole's stead: brightness (0 = none), its radius
  neutron: ['light', 'radius'],
  // The heat of its surface (star_surface.ts): its pole's as a far camera sees it in kelvin, the ratio of the
  // crust's conduction across the field to along it, what its light is multiplied by (1 / the luminance of
  // the pole's own black body). How far its field leans from the normal is a table, the last row of the merger's texture (u_mergerTable)
  neutronHeat: ['kelvin', 'chi', 'scale'],
  // Its hot spot round the magnetic north pole: the cosines of the angles out to which it is whole and past
  // which it is gone, its share of the pole's fourth power of heat (0 = none)
  neutronSpot: ['inside', 'outside', 'heat'],
  // Its face: how fast its equator moves, a share of light's speed, the Doppler shift as a multiple of
  // nature's, how much its limb darkens
  neutronFace: ['speed', 'doppler', 'darkening'],
  // The neutron star's own gravity on the light of its face: Schwarzschild radii in its radius (0 = a flat
  // ball), how far round it the rim's ray leaves its surface, in radians, and while the camera moves with the growth
  // (F41) (H R / c)^2 at the drawn surface, 0 else
  neutronBend: ['depth', 'edge', 'growth'],
  // The camera the face is seen from: the rim's impact parameter over the camera's distance, tan of the angle
  // from the star's middle the camera sees the rim at, and while it moves with the growth (F41) its g D / s (0 for
  // a static camera) and the sine a static camera there sees the rim's path at
  neutronCamera: ['reach', 'rim', 'carry', 'sine'],
} as const satisfies UniformRows

// A neutron star in the hole's stead, in the programs built for it alone (NEUTRON_STAR): a scene with no star
// runs a pass that carries none of its code, since a branch the scene never takes still cost the pass
// (docs/frame_cost.md)
export const NEUTRON_GLSL = `#ifdef NEUTRON_STAR
  // Where on a neutron star the ray to a far camera left its surface: the sine and cosine of the angle
  // round the star's middle from the line to the camera, for a ray whose impact parameter is "share" of the
  // rim's, which a far camera sees that share of the way from the middle to the rim. The star's own gravity bends the light of its face (u_neutronBend_depth: Schwarzschild radii in
  // its radius): the ray seen b from the middle left the sphere where a point of it is seen b from the
  // centre, b(R, psi), the law Ray Image draws matter by, read from its table (ray_image.ts: what the lens
  // adds to R sin(psi), as a multiple of the weak field's, the primary image's block of its rows), so matter
  // that lands on the star is drawn where its surface is. The rim's ray grazes the surface
  // u_neutronBend_edge round the star, past the quarter turn a flat ball ends at, and from the middle to
  // there b only grows, so the angle is found by halving
  vec2 neutronSeen (float share) {
    float u = u_neutronBend_depth;
    float seen = share / (u * sqrt(1.0 - u));
    float row = (sqrt(u) * RAY_LAST + 0.5) / RAY_ROWS;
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

${CAMERA_LEG_GLSL}

  // Where on a neutron star the ray through a pixel "d" of the way from its middle to its rim on the picture
  // left its surface, seen from where the camera stands: x and y the sine and cosine of the angle round the
  // star's middle from the line to the camera, z the sine of the angle the light leaves the surface at. The
  // camera is a static one u_neutronCamera_reach rim-rays' impact parameters off: it sees the ray of impact
  // parameter b at an angle whose sine is b sqrt(1 - r_s / D) / D, and tan of that angle lies on the picture,
  // u_neutronCamera_rim at the rim, so b over the rim's is the pixel's sine over the rim's. A far camera sees
  // the place neutronSeen finds, a flat ball's asin(b / b_rim) at Surface Bend 0; this camera sees the ray
  // before it has swept the last of that, what it sweeps from the camera out to where it leaves (cameraLeg,
  // the flat ball's asin(b / D)), and so less of the star, a camera on the star's rim nothing past it.
  // A camera that moves with the growth (u_neutronCamera_carry, its g D / s, above 0; comovingRay of lens_trace.ts)
  // sees at theta the path a static camera there sees at the sine t / sqrt(t^2 + (1 + carry sqrt(1 + t^2))^2), t =
  // tan(theta): s sin(theta) over the length of (s sin(theta), g D + s cos(theta)). That path is Schwarzschild's of
  // b', the static camera's sine of it b' s / D, so its b' over the rim's is that sine over the rim's (u_neutronCamera_sine)
  vec3 neutronPlace (float d) {
    float rim = u_neutronCamera_rim;
    float share = min(d * sqrt((1.0 + rim * rim) / (1.0 + d * d * rim * rim)), 1.0);
    if (u_neutronCamera_carry > 0.0) {
      float t = d * rim;
      float along = 1.0 + u_neutronCamera_carry * sqrt(1.0 + t * t);
      share = min(t * inversesqrt(t * t + along * along) / u_neutronCamera_sine, 1.0);
    }
    vec2 far = vec2(share, sqrt(max(1.0 - share * share, 0.0)));
    float leg = asin(min(share * u_neutronCamera_reach, 1.0));
    if (u_neutronBend_depth > 0.0) {
      // The ray in the drawn star's Schwarzschild radii, the camera as many of its rims off
      float u = u_neutronBend_depth;
      float b = 1.0 / (u * sqrt(1.0 - u));
      far = neutronSeen(share);
      leg = cameraLeg(max(share * b, 0.000001), b / max(u_neutronCamera_reach, 0.000001));
    }
    float c = cos(leg);
    float s = sin(leg);
    // In a growing space (u_neutronBend_growth, (H R / c)^2 at the surface, above 0) the observer at rest on the
    // surface sees the path of b' leave at the sine of b' sqrt(f) / (R sqrt(1 - (H b' / c)^2)), f = 1 - r_s / R - (H R /
    // c)^2 (Kottler's b = b' / sqrt(1 - (H b' / c)^2)): with w = 1 - r_s / R, x = b' over the rim's, x sqrt((w - (H R /
    // c)^2) / (w - (H R / c)^2 x^2)), 1 at the rim, x at no growth
    float leaves = share;
    if (u_neutronBend_growth > 0.0) {
      float w = 1.0 - u_neutronBend_depth - u_neutronBend_growth;
      leaves = share * sqrt(max(w, 0.0) / max(w + u_neutronBend_growth * (1.0 - share * share), 0.000001));
    }
    return vec3(far.x * c - far.y * s, far.y * c + far.x * s, leaves);
  }

  // (T / T_pole)^4 at a place of a neutron star's surface whose cosine from the magnetic north pole is c
  // (surfaceHeat in star_surface.ts): heat leaves the crust along the field, so the surface is as hot as the
  // field stands upright there (Greenstein and Hartke). The field leans from the normal by tan theta / 2 in
  // flat space, the dipole's, and by sqrt(lean) times that as the star's gravity and a magnetar's twist have
  // it: its table (fillSurfaceLean in magnetosphere.ts), the last row of the merger's texture (u_mergerTable,
  // MERGER_LEAN_ROW in merger_ring.ts), holds the lean in even cells of |c|, a texel each from the row's start,
  // its lean at its start and the step to its end in red and green, read at the texel's middle so no filtering
  // moves it (surfaceLean). The hot spot, where it is on, sets the heat round the north pole
  float neutronHeat (float c) {
    float c2 = c * c;
    float x = min(abs(c), 1.0) * LEAN_CELLS;
    float cell = min(floor(x), LEAN_CELLS - 1.0);
    vec2 lean = texture2D(u_mergerTable, vec2((cell + 0.5) / LEAN_TABLE_WIDTH, (LEAN_TABLE_ROW + 0.5) / LEAN_TABLE_HEIGHT)).rg;
    float along = 4.0 * c2 / (4.0 * c2 + (lean.x + (x - cell) * lean.y) * (1.0 - c2));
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
  // the angle in the surface's own frame. Growing space stretches it over the straight line from the place to the
  // camera (E9, stretched of step_light.ts): the hole's doublings times that line over the camera's distance from
  // the middle, D sqrt(1 - 2 k at.z + k^2) over D for k the star's radius over D, the stars' simplification, its
  // three facts over starLight in line_shaders.ts; nothing with no growth
  vec3 neutronLight (vec3 at, float mu, float lean) {
    float kelvin = u_neutronHeat_kelvin * sqrt(sqrt(neutronHeat(dot(at, u_neutronMagnet))));
    float shift = 1.0;
    if (u_neutronFace_speed > 0.0) {
      vec3 v = u_neutronFace_speed * cross(u_neutronSpin, at);
      shift = pow(sqrt(max(1.0 - dot(v, v), 0.0)) / (1.0 - lean * v.z), u_neutronFace_doppler);
    }
    float limb = 1.0 - u_neutronFace_darkening * (1.0 - clamp(shift * mu, 0.0, 1.0));
    float seen = log2(max(shift, 0.000001)) + u_cameraClimb;
    if (u_holeStretch_main != 0.0) {
      float k = u_holeStretch_star;
      seen += u_holeStretch_main * sqrt(max(1.0 - 2.0 * k * at.z + k * k, 0.0));
    }
    return shiftedHeat(kelvin, seen, u_particleBeam) * (limb * u_neutronHeat_scale);
  }

  // A neutron star drawn in the hole's stead (Neutron Star above 0), "fromHole" from its middle: a ball of the
  // radius its rim is seen at, each pixel the light of the place of the surface whose ray reaches the camera
  // there (neutronPlace, as the star's own gravity bends it and as far off as the camera stands), as hot as
  // its field makes it, turning about the star's spin's axis (neutronLight), over the light behind it
  vec3 neutronStar (vec3 color, vec2 fromHole, float px) {
    float d = length(fromHole) / u_neutron_radius;
    if (d >= 1.0) return color;
    float edge = 2.0 * px / u_neutron_radius;
    // The place, on the pixel's side of the middle; the cosine of the angle the light leaves the surface at is
    // sqrt(1 - (b / b_rim)^2) whether the light is bent or not, and its way along the surface toward the
    // camera that sine over the place's
    vec3 place = neutronPlace(d);
    vec2 side = vec2(fromHole.x, -fromHole.y) / max(length(fromHole), 0.000001);
    vec3 at = vec3(side * place.x, place.y);
    float lean = place.z / max(place.x, 0.000001);
    float mu = sqrt(max(1.0 - place.z * place.z, 0.0));
    // Neutron Star's brightness is a share of the screen's numbers, its light that share to the gamma
    return mix(color, neutronLight(at, mu, lean) * pow(u_neutron_light, SCREEN_GAMMA), smoothstep(1.0, 1.0 - edge, d));
  }
#endif`.replace('NEUTRON_HALVINGS', String(NEUTRON_HALVINGS))
  .replace(/RAY_LAST/g, `${RAY_IMAGE_SIDE - 1}.0`)
  .replace(/RAY_SIDE/g, `${RAY_IMAGE_SIDE}.0`)
  .replace(/RAY_ROWS/g, `${RAY_IMAGE_ROWS}.0`)
  .replace(/LEAN_CELLS/g, `${LEAN_CELLS}.0`)
  .replace(/LEAN_TABLE_WIDTH/g, `${MERGER_SAMPLES}.0`)
  .replace(/LEAN_TABLE_ROW/g, `${MERGER_LEAN_ROW}.0`)
  .replace(/LEAN_TABLE_HEIGHT/g, `${MERGER_TEXTURE_ROWS}.0`)

export const PLANET_GLSL = `  // A planet drawn in the hole's stead (Planet above 0), "fromHole" from its middle: a ball of the radius of
  // its surface wrapped in its map, seen from far enough that its face is a disc, lit by its sun as a matte
  // surface is, its night keeping a share of the light and its air tinting the rim where the light crosses
  // most of it. The light is worked out on the map's colours made light, as the eye adds light. The map is read in uniform control flow, every pixel alike, at the place of the ball nearest the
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
    vec3 ground = screenLight(mix(farRead, nearRead, nearCut));
    float sun = dot(n, u_planetSun_sun);
    vec3 light = ground * (u_planet_night + (1.0 - u_planet_night) * max(sun, 0.0));
    if (u_planet_air > 0.0) {
      // The power is a constant for the frame's time: as a uniform it cost the composite pass of a scene with
      // no planet (docs/composite_cost.md, "Constants that stay constants")
      float slant = pow(1.0 - n.z, 2.5);
      // The air glows over the band of the sun's height Twilight From to Twilight Full, the second held a hair
      // above the first where both stand at the horizon, as smoothstep needs
      float twilight = smoothstep(u_planetTwilightFrom, max(u_planetTwilightFull, u_planetTwilightFrom + 0.01), sun);
      light = mix(light, screenLight(u_planetHazeColor) * twilight, clamp(u_planet_air * slant, 0.0, 1.0));
    }
    float edge = px / u_planet_radius;
    // Planet's brightness is a share of the screen's numbers, its light that share to the gamma, and g^Beaming
    // brighter by the camera's own climb out of the holes' wells, as all light it sees, and dimmer by growing
    // space's stretch over the straight line from the place to the camera (E9, as neutronLight's: n.z its way
    // toward the camera, the stars' simplification over starLight in line_shaders.ts; nothing with no growth); its
    // colours, a map's, have no rate a doubling and stay
    float shift = u_cameraClimb;
    if (u_holeStretch_main != 0.0) {
      float k = u_holeStretch_planet;
      shift += u_holeStretch_main * sqrt(max(1.0 - 2.0 * k * n.z + k * k, 0.0));
    }
    return mix(color, light * (pow(u_planet_light, SCREEN_GAMMA) * shiftLight(shift, u_particleBeam)), 1.0 - smoothstep(1.0 - edge, 1.0 + edge, d));
  }`

// The traced disc's light, in the program built for it alone (TRACED_DISC)
export const DISC_LIGHT_GLSL = `#ifdef TRACED_DISC
  // Where the ray crosses the equator (disc_glsl.ts): discRadii(slope, u, phi0, out b, out there, out rising)
  // round a hole that does not spin, discKerr round one that does
  ${DISC_GLSL}

  // The doublings of g the camera sees the disc's gas "r" M from the hole at, for a photon of angular momentum
  // "ell" about the orbit's axis and radial momentum "pr" there, round the last stable orbit x0^2 M: the gas's own
  // (discShift) to the Doppler multiple, and the camera's own climb out of the holes' wells (u_cameraClimb),
  // which every light it sees takes
  float discSeen (float r, float ell, float pr, float x0) {
    return u_disc_doppler * log2(max(discShift(r, ell, pr, u_discOrbit_spin, x0), 1e-12)) + u_cameraClimb;
  }

  // The traced disc seen through a pixel "offset" from the hole, "dist" from it in the lens's measure: the
  // ray the Ray Traced lens follows for the pixel crosses the disc's plane at most DISC_CROSSINGS times, and
  // at each the map of the flows that lie there (u_discMap) is read, nearest the camera first, each crossing
  // its own map, side by side in the texture, of the flows where they stood when the light of that crossing's
  // image left them (the primary, the second, the third; F4, drawDiscMap), each crossing
  // hiding what lies behind it by its own coverage times u_disc_hide. Returns the light the disc sends, to be
  // added, and in w the share of what lies behind it that comes through.
  // The lens's camera looks at the hole: hole to camera is -ahead. Round a hole that does not spin the ray's
  // plane is spanned by that and the pixel's direction on the screen, and the crossings are in closed form
  // (discRadii); round one that spins the ray is followed as the lens's own (discKerr), in the frame of its
  // spin, u_spin. The gas turns about u_discAxis on a circular orbit outside its last stable one and plunges
  // inside it (discShift, round the equator's spin with the disc's inner edge, u_discOrbit), and its light is
  // shifted by that g raised to the Doppler multiple, brighter as shiftLight gives (g^Beaming). With Disc Heat
  // the gas is a black body at the heat Novikov and Thorne's disc has there (discHeat, to the power
  // u_discLook_heat), seen at that heat times g; without, the flows' own colours turn toward the ring's
  // approaching and receding colours by u_discLook_tint for each doubling of g. The camera's own climb out of
  // the holes' wells shifts it as it does all light (discSeen)
  vec4 discLight (vec2 offset, float dist) {
    // The pixel's angle from the hole is atan(dist / F) through the scene's camera, the path a static camera there
    // sees at the angle comovingStill gives while it moves with the growth (F41); the crossings take its half
    // angle's tangent
    float seen = dist / u_trace_scale;
    if (u_traceGrowth_growth != 0.0) {
      vec2 still = comovingStill(slopeAngle(seen), u_trace_camera, u_traceGrowth_growth);
      seen = still.x / max(still.y, 0.000001);
    }
    float slope = seen / (1.0 + sqrt(1.0 + seen * seen));
    // A ray never comes nearer the hole than its impact parameter less one Schwarzschild radius, and half a
    // radius more round a spinning hole, whose drag moves a ray that much at most; so one that passes the
    // map's reach by more than that crosses nothing on it. Its neighbours that do read the map read it at its
    // edge, where nothing is
    float aim = seen / (sqrt(1.0 + seen * seen) * u_trace_camera * sqrt(1.0 - u_trace_camera));
    if (aim > 0.5 / u_disc_mapScale + 1.0 + 0.5 * u_spin_a) return vec4(0.0, 0.0, 0.0, 1.0);
    vec2 across = offset / max(length(offset), 0.0001);
    // Each crossing's place in the camera's right, down and ahead, in Schwarzschild radii, and its radius,
    // the photon's angular momentum about the disc's axis and its p_r there, in M
    vec3 at0;
    vec3 at1;
    vec3 at2;
    vec3 radii;
    vec3 there;
    vec3 momentum;
    vec3 climb;
    if (u_spin_a > 0.0) {
      // The pixel as the lens takes it (composite_lens.ts), and the disc's axis in the frame of the spin:
      // x toward the camera's meridian, y the way the hole turns there, z along the spin (discAxisOfSpin)
      vec2 psi = slopeAngle(seen);
      vec2 axis = vec2(cos(u_spin_turn), sin(u_spin_turn));
      vec2 chi = spinAngle(across, axis);
      float right = axis.x * u_discAxis.x - axis.y * u_discAxis.y;
      float up = -axis.y * u_discAxis.x - axis.x * u_discAxis.y;
      vec3 normal = vec3(-u_spin_cos * up - u_spin_sin * u_discAxis.z, right, u_spin_sin * up - u_spin_cos * u_discAxis.z);
      vec3 place0;
      vec3 place1;
      vec3 place2;
      discKerr(psi, chi, vec4(u_spin_a, u_spin_cos, u_spin_sin, u_trace_camera), normal, radii, there, place0, place1, place2, momentum, climb);
      // Each place to the lens's right, up and forward, then to the screen's right and down, its radius in
      // Schwarzschild radii
      vec3 lens0 = vec3(place0.y, u_spin_sin * place0.z - u_spin_cos * place0.x, -(u_spin_sin * place0.x + u_spin_cos * place0.z));
      vec3 lens1 = vec3(place1.y, u_spin_sin * place1.z - u_spin_cos * place1.x, -(u_spin_sin * place1.x + u_spin_cos * place1.z));
      vec3 lens2 = vec3(place2.y, u_spin_sin * place2.z - u_spin_cos * place2.x, -(u_spin_sin * place2.x + u_spin_cos * place2.z));
      at0 = 0.5 * radii.x * vec3(lens0.x * axis.x - lens0.y * axis.y, -(lens0.x * axis.y + lens0.y * axis.x), lens0.z);
      at1 = 0.5 * radii.y * vec3(lens1.x * axis.x - lens1.y * axis.y, -(lens1.x * axis.y + lens1.y * axis.x), lens1.z);
      at2 = 0.5 * radii.z * vec3(lens2.x * axis.x - lens2.y * axis.y, -(lens2.x * axis.y + lens2.y * axis.x), lens2.z);
    } else {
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
      vec3 rising;
      vec3 rs = discRadii(slope, u_trace_camera, phi0, b, there, rising);
      // Each crossing a half turn past the one before, on the other side of the hole
      vec3 toward = vec3(first.y * across, -first.x);
      at0 = rs.x * toward;
      at1 = -rs.y * toward;
      at2 = rs.z * toward;
      // In M: the photon's angular momentum about the axis the matter turns about, and p_r = sqrt(R) / Delta
      // as it travels forward, + where it climbs out
      radii = 2.0 * rs;
      momentum = vec3(-2.0 * b * (across.y * u_discAxis.x - across.x * u_discAxis.y));
      vec3 v = 1.0 / max(radii, vec3(1e-6));
      float b2 = 4.0 * b * b;
      climb = rising * sqrt(max(1.0 - b2 * v * v + 2.0 * b2 * v * v * v, 0.0)) / max(1.0 - 2.0 * v, vec3(1e-4));
    }
    vec3 light = vec3(0.0);
    float through = 1.0;
    float x0 = sqrt(2.0 * u_discOrbit_last);
    // The disc's share dims the screen's numbers it draws, so its light by the share to the gamma
    float shared = pow(u_disc_share, SCREEN_GAMMA);
    for (int i = 0; i < DISC_CROSSINGS; i++) {
      // The map is read by every pixel, where the ray is no longer there too, and what it holds counts only
      // where it is and inside the map
      vec3 at = i == 0 ? at0 : (i == 1 ? at1 : at2);
      vec2 onMap = 0.5 + vec2(dot(at, u_discX), dot(at, u_discY)) * u_disc_mapScale;
      vec4 matter = texture2D(u_discMap, vec2((float(i) + onMap.x) / float(DISC_CROSSINGS), onMap.y));
      if (there[i] > 0.0 && abs(onMap.x - 0.5) < 0.5 && abs(onMap.y - 0.5) < 0.5 && matter.a > 0.0) {
        float r = radii[i];
        // The doublings of g there, and growing space's stretch over the straight line's time from the crossing to
        // the camera, 1 / u_trace_camera behind the hole (stretched of step_light.ts, E9): the stars' simplification,
        // its three facts over starLight in line_shaders.ts
        float shift = discSeen(r, momentum[i], climb[i], x0);
        if (u_discOrbit_growth != 0.0) shift += u_discOrbit_growth * length(at + vec3(0.0, 0.0, 1.0 / u_trace_camera));
        // The map holds the screen's numbers, made light here
        if (u_discLook_heat > 0.0) {
          // Disc Heat: the gas there is a black body at that share of Disc Temperature, its whole light the
          // fourth power of its heat and g^Beaming, seen at its heat times g (heatColor): at the hottest ring,
          // unshifted, as bright to the eye as the flows' own light there
          float heat = u_discLook_heat * discHeat(0.5 * r, SHADOW_RADII, u_discOrbit_last, u_discOrbit_peak);
          vec3 hot = heatColor(u_discLook_kelvin * exp2(heat + shift)) * u_discLook_scale;
          float flows = dot(screenLight(matter.rgb), LUMA);
          light += through * hot * (flows * exp2(4.0 * heat) * shiftLight(shift, u_particleBeam) * shared);
        } else {
          light += through * screenLight(shiftTint(matter.rgb, shift * u_discLook_tint, u_ringApproaching, u_ringReceding)) * (shiftLight(shift, u_particleBeam) * shared);
        }
        through *= 1.0 - matter.a * u_disc_hide * u_disc_share;
      }
    }
    return vec4(light, through);
  }
#endif`


export const HORIZON_GLSL = `  // The ray through a point of a shadow, offset from its hole and dist from it in the shadow's own measure,
  // seen at scale pixels of tan(angle) from the hole about an axis turned axisTurn on the screen: psi
  // from the line to the hole and chi round it from the axis, each as (sine, cosine)
  void horizonAim (vec2 offset, float dist, float scale, float axisTurn, out vec2 psi, out vec2 chi) {
    float slope = dist / scale;
    psi = slopeAngle(slope);
    chi = spinAngle(offset / max(length(offset), 0.0001), vec2(cos(axisTurn), sin(axisTurn)));
  }

  // The grid on a horizon seen through a point of its shadow: the ray through it is followed back to where
  // it left the horizon (kerrHorizonFrom), and the latitude and longitude there are returned in cells, each
  // of its own size (u_horizonTurn_cells a radian of latitude, u_horizonTurn_around round the equator). The longitude
  // is the horizon's own: the camera's meridian's, plus how far round the ray took it, less how far the
  // horizon has turned by the time the light left it, Omega_H times the camera's time less the light's
  // delay. hole = (spin, cosine and sine of the axis's angle to the line to the camera, 1 / the camera's
  // distance in Schwarzschild radii); look = (pixels of tan(angle) from the hole, the axis's turn on
  // screen, the camera's meridian less the horizon's turn, Omega_H)
  vec2 horizonCells (vec2 offset, float dist, vec4 hole, vec4 look, float growth) {
    vec2 psi;
    vec2 chi;
    horizonAim(offset, dist, look.x, look.y, psi, chi);
    psi = comovingStill(psi, hole.w, growth);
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
  float horizonLines (vec2 offset, float dist, float oval, float px, vec4 hole, vec4 look, float growth) {
    vec2 toRight = offset + vec2(px, 0.0);
    vec2 toBelow = offset + vec2(0.0, px);
    vec2 here = horizonCells(offset, dist, hole, look, growth);
    vec2 alongX = horizonCells(toRight, length(toRight) * oval, hole, look, growth) - here;
    vec2 alongY = horizonCells(toBelow, length(toBelow) * oval, hole, look, growth) - here;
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
  // depth gives would redden all of it without end, since no light leaves a real horizon, and is left out. The
  // floor 0.2 is precision's (G9): light that leaves toward a far camera has 1 - Omega_H lambda above 0, and only
  // the grid's sampled aim reaches 0 there, where the division would have no answer
  float horizonShift (vec2 offset, float dist) {
    vec2 psi;
    vec2 chi;
    horizonAim(offset, dist, u_horizonGrid_scale, u_horizonAxis_turn, psi, chi);
    float radial;
    vec4 aim = kerrAim(psi, chi, u_spin_a, u_horizonAxis_cos, max(u_horizonAxis_sin, 1e-5), u_horizonGrid_camera, radial);
    return 1.0 / max(1.0 - u_horizonTurn_rate * aim.x, 0.2);
  }

  // A black hole's shadow (G2 of docs/physics_plan.md), each hole's by the same text: its edge toward "from" on the
  // plane square to its direction, "radius" round, or along the outline of its spin a/M "spin" that the main thread
  // worked out (kerr_shadow.ts), turned with its axis by "turn" on the screen, in the row "row" of u_shadowShape (the
  // main hole's 0.25, the second's 0.75); and the share of what lies behind it that a point "dist" from its middle
  // shows, 0 inside and 1 outside, over a pixel of the screen "px" either side of the edge
  float shadowEdgeOf (vec2 from, float radius, float spin, float turn, float row) {
    if (spin <= 0.0) return radius;
    float around = (atan(-from.y, from.x) - turn) / (2.0 * PI);
    return radius * texture2D(u_shadowShape, vec2(around + 0.5 / SHADOW_SAMPLES, row)).r;
  }

  float shadowBeside (float dist, float edge, float px) {
    return smoothstep(edge - px, edge + px, dist);
  }

  // A black hole's photon ring (G2), each hole's by the same text: light that circled the hole before escaping, a
  // hair-thin line outside its shadow's edge "edge" at a point "dist" from its middle, along its outline. Its width
  // is Thickness of the shadow's radius "radius" added to a floor of pixels of the screen "px", so every step of
  // Thickness shows; its glow is the light a camera spreads round a line this bright, a tight core and a faint wide
  // skirt, which scales with the hole and is gone well inside the reach the ring is drawn to (u_ringLine_reach).
  // Doppler beaming (the half and the square below are Contrast's unit, G9): g is 1 + Contrast / 2 times the cosine of its angle "angle" from the bright side "side", its
  // light g^Beaming, scaled so the bright side peaks at the ring's light seen from far, as clipping to white would
  // thicken the line; "shift" brings the doublings all its light takes (the camera's climb, the growth's stretch
  // from the hole). Its colour, which has no heat, turns by the square of the contrast: a mild one only brightens
  // and dims the sides of a white ring, a strong one also turns them blue and red. "lit" is what lights it. The
  // ring's look is the screen's numbers, made light and added to the light behind it
  vec3 ringLight (float dist, float edge, float radius, float px, float angle, float side, float doppler, float shift, float lit) {
    float ringLine = u_ringLine_floor * px + u_ringWidth * radius;
    float fromLine = dist - edge - u_ringLine_offset * ringLine;
    float inner = fromLine / (u_ringLine_soft * ringLine);
    float line = exp(-inner * inner);
    if (u_ringGlow > 0.0) {
      vec2 spread = fromLine / (radius * u_ringGlowShape_reach);
      line += u_ringGlow * dot(u_ringGlowShape_share, exp(-spread * spread));
    }
    float facing = cos(angle - side);
    shift += log2((1.0 + 0.5 * doppler * facing) / (1.0 + 0.5 * doppler));
    vec3 tint = shiftTint(u_ringColor, facing * doppler * doppler, u_ringApproaching, u_ringReceding);
    return screenLight(tint * u_ring * line * lit) * shiftLight(shift, u_particleBeam);
  }
`

// main: a ringing horizon's oval, the measure the shadow, its ring, its grid, the traced disc and the lens near
// the shadow take their distance in (dist), and ringLet, how far the struck hole's quadrupole bends the light there
export const OVAL_MAIN = `    // A ringing horizon is an oval: longer along one axis by the share it is shorter along the other, so
    // it keeps its area, as a quadrupole does, and the hole two leave has the higher modes' shapes on it too.
    // Its outline seen from any side is, to first order, 1 + S(n) for n the direction on the picture and S
    // the horizon's shape as the camera sees it (the struck hole's tones and the merger's modes, worked out on
    // the main thread as harmonics of the angle: mean + sum_k Re(h_k (n.x + i n.y)^k), to k = 5). First
    // order holds to 1% of the radius while the squash is within 0.1 of it (Wobble Size's top).
    // The shadow, its photon ring, the horizon's grid, the traced disc and the lens near the shadow measure
    // their distance in that oval, so they wobble together. Farther out a struck hole's light is bent by its
    // tones' quadrupole at the light's own distance (ringBend, read in LENS_MAIN: each tone's quadrupole bends a
    // ray as a still one round a hole without spin at the time it passes), and the struck hole's part of the
    // oval is let go from the shadow's edge to RING_BEND_JOIN shadow radii, the law taking over as it goes
    // (ringLet). Inside RING_BEND_JOIN this is a simplification, taken 13.12.2026 by the operator's standing
    // word of 09.12.2026 (CLAUDE.md, "Working here": a decision is taken as recommended), until F9 of
    // docs/physics_plan.md. What it leaves out: the bend the ringing gives light near the shadow, which only
    // the ringing's metric reconstructed along Kerr's ray says; the shadow's edge wobbles by the oval's share
    // and the law is blended in from the edge. Where it stops holding: within 1.5 shadow radii of the hole at
    // every Wobble Size and spin, where the still law itself grows past 5 times flat space's toward the photon
    // sphere and a ray lingers there through a phase of the ringing (docs/physics_plan/f_light.md, F9). What
    // nature's law would cost: the ringing's metric reconstructed from the Teukolsky functions along Kerr's
    // ray, the linearised geodesic through it in time, solved ahead into a table over b, the angle round the
    // hole, the spin and the tone (days of work), and one read of it a pixel while the hole rings.
    // The merger's modes and the closing pair's oval keep the stretch at every distance by the yes of
    // 09.12.2026 (a simplification taken by the same standing word): what it leaves out is their own bend at the
    // light's distance, which falls off faster than the oval; it stops holding away from the shadow's edge (at
    // the default Einstein ring a struck hole's far law is 3.6% of the stretch without spin); nature's law
    // would cost each merger mode's quadrupole beside the struck tones' and the same read
    float ringLet = 0.0;
    if (u_holeOval_on > 0.0) {
      vec2 n = offset / max(dist, 0.0001);
      vec2 n2 = vec2(n.x * n.x - n.y * n.y, 2.0 * n.x * n.y);
      vec2 n3 = vec2(n2.x * n.x - n2.y * n.y, n2.x * n.y + n2.y * n.x);
      vec2 n4 = vec2(n3.x * n.x - n3.y * n.y, n3.x * n.y + n3.y * n.x);
      vec2 n5 = vec2(n4.x * n.x - n4.y * n.y, n4.x * n.y + n4.y * n.x);
      float shape = u_holeOval_mean + dot(u_holeOval_one, vec2(n.x, -n.y)) + dot(u_holeOvalTwo_two, vec2(n2.x, -n2.y))
        + dot(u_holeOvalTwo_three, vec2(n3.x, -n3.y)) + dot(u_holeOvalFour_four, vec2(n4.x, -n4.y)) + dot(u_holeOvalFour_five, vec2(n5.x, -n5.y));
      if (u_ringBend_on > 0.0 && u_einstein > 0.0 && LENS_TRACED) {
        // The ray's b in shadow radii, b = D sin(theta) / sqrt(1 - r_s / D) against b_c, theta the static camera's
        // direction of the path (comovingStill, F41)
        float slope = dist / u_trace_scale;
        float seenB = comovingStill(slopeAngle(slope), u_trace_camera, u_traceGrowth_growth).x /
          (u_trace_camera * sqrt(1.0 - u_trace_camera) * CRITICAL_IMPACT);
        ringLet = smoothstep(1.0, RING_BEND_JOIN, seenB);
        shape -= ringLet * (u_ringBendRest_mean + dot(u_ringOval_two, vec2(n2.x, -n2.y)) + dot(u_ringOval_four, vec2(n4.x, -n4.y)));
      }
      dist /= 1.0 + shape;
    }`

// main: the shadows, the Horizon Grid, a white hole's light (whiteHoleLight of composite_show.ts) and the two photon rings
export const BODIES_MAIN = `    // Each black hole's shadow also hides the part of the other's ring that lies behind it: the nearer one's
    // hides the farther one's ring, and side by side each hides the other's; a traced ray that fell into the second
    // hole outside the outline drawn (secondFell) is its shadow's too
    float besideCompanion = 1.0;
    if (u_companion_radius > 0.0) {
      besideCompanion = shadowBeside(companionDist, companionEdge, px) * (1.0 - secondFell * u_companionTrace_share);
      color *= besideCompanion;
    }

    if (u_horizon > 0.0) {
      // Growing space stretches all that is drawn at the holes by the straight line from its hole to the camera
      // (u_holeStretch_main, u_holeStretch_companion, E9: stretched of step_light.ts), beside the camera's climb, 0
      // with no growth. The stars' simplification, its three facts over starLight in line_shaders.ts: the line from
      // the hole's middle leaves out the bent path's delay, and the place a ring's light last circled, 1.5 r_s from
      // it, or the horizon's 1 r_s, is less than that delay
      float besideHole = shadowBeside(dist, shadowEdge, px);
      if (u_spin_a > 0.0) besideHole *= 1.0 - fallen * u_trace_share;
      color *= besideHole;

      // The grid on the horizon, in the shadow it fills (horizonLines), in Grid Color shifted as far as Horizon
      // Shift says by the horizon's turn (horizonShift). A white hole's shadow is its surface instead
      // (whiteHoleLight in composite_show.ts): the same lines run across its light as dark ones, so the grid is
      // the surface's, its own light giving way as the white hole grows
      float gridShade = 0.0;
      if (u_horizonGrid_light > 0.0 && (dist < shadowEdge + px || fallen > 0.0)) {
        float oval = dist / max(length(offset), 0.0001);
        float lines = horizonLines(offset, dist, oval, px, vec4(u_spin_a, u_horizonAxis_cos, u_horizonAxis_sin, u_horizonGrid_camera),
          vec4(u_horizonGrid_scale, u_horizonAxis_turn, u_horizonTurn_meridian, u_horizonTurn_rate), u_horizonGrowth_growth);
        vec3 gridLight = u_gridColor;
        // The doublings of g, as far as Horizon Shift says, and the camera's own climb and the growth's stretch,
        // which all it sees takes: the colour, which has no heat, turns toward the ring's two colours a whole turn a
        // doubling, and its light goes as g^Beaming
        float shift = u_cameraClimb + u_holeStretch_main;
        if (u_horizonLook_shift > 0.0 && u_horizonTurn_rate > 0.0) shift += u_horizonLook_shift * log2(horizonShift(offset, dist));
        if (shift != 0.0) gridLight = shiftTint(u_gridColor, shift, u_ringApproaching, u_ringReceding);
        color += screenLight(gridLight * u_horizonGrid_light * lines * (1.0 - besideHole) * besideCompanion * (1.0 - u_whiteHole)) * shiftLight(shift, u_particleBeam);
        gridShade = u_horizonGrid_light * lines;
      }
      color += whiteHoleLight(besideHole, besideCompanion, gridShade, climbed);
      // The second hole's horizon carries the same grid, about its own spin's axis (the main grid's while it does
      // not spin), twisted and turning as its spin gives; the main hole's shadow covers it as its covers the
      // main one's
      if (u_horizonGrid_light > 0.0 && u_horizonLook_companion > 0.0 && u_companion_radius > 0.0 && companionDist < companionEdge + px) {
        float lines = horizonLines(fromCompanion, companionDist, 1.0, px, u_companionHole, u_companionGrid, 0.0);
        // Shifted by the camera's own climb and the growth's stretch from its hole as the main grid is: a whole turn
        // of its colour a doubling
        float shift = u_cameraClimb + u_holeStretch_companion;
        vec3 gridLight = shiftTint(u_gridColor, shift, u_ringApproaching, u_ringReceding);
        color += screenLight(gridLight * u_horizonGrid_light * u_horizonLook_companion * lines * (1.0 - besideCompanion) * besideHole) *
          (u_holeStretch_companion != 0.0 ? shiftLight(shift, u_particleBeam) : climbed);
      }

      // The second black hole's ring (ringLight): the main ring's line along its own outline, lit by what falls into
      // it (the second row of the field's light) and brighter on its Doppler side, its light bluer by the camera's own
      // climb, as all light is, and stretched by the growth from its hole
      if (u_companion_radius > 0.0 && u_ring > 0.0 && companionDist < companionEdge * u_ringLine_reach) {
        float companionAngle = atan(fromCompanion.y, fromCompanion.x);
        float lit = u_companionRing_base;
        if (u_companionRing_feed > 0.0) {
          float turn = (companionAngle - u_ringPhase) / (2.0 * PI);
          float bin = 1.0 / ${RING_BINS}.0;
          float left = 0.5 * texture2D(u_ringLight, vec2(turn, 0.75)).r +
            0.25 * (texture2D(u_ringLight, vec2(turn - bin, 0.75)).r + texture2D(u_ringLight, vec2(turn + bin, 0.75)).r);
          lit += u_companionRing_feed * left / (1.0 + left);
        }
        color += ringLight(companionDist, companionEdge, u_companion_radius, px, companionAngle, u_companionRing_side, u_companionRing_doppler,
          u_cameraClimb + u_holeStretch_companion, lit * mix(besideHole, 1.0, clamp(u_pairDepth_nearer, 0.0, 1.0)));
      }

      // Photon ring (ringLight): light that circled the hole before escaping, along its outline when the hole spins.
      // Under the traced disc the ring is the disc's own later crossings (discLight), so the line's base light
      // (u_ringBase) gives way to the disc's share and what is left of it is the captures' glow, a look
      if (u_ring > 0.0 && dist < shadowEdge * u_ringLine_reach) {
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
        color += ringLight(dist, shadowEdge, u_horizon, px, ringAngle, u_ringSide, u_ringDoppler, u_cameraClimb + u_holeStretch_main,
          (u_ringBase + u_ringFeed * infall) * mix(besideCompanion, 1.0, clamp(-u_pairDepth_nearer, 0.0, 1.0)));
      }
    }`

// main: the traced disc over all that is behind it
export const DISC_MAIN = `    // The traced disc lies over all that is behind it, the shadow and the rings too: a ray that falls in still
    // crosses the near side of the disc on its way. It needs the lens on, which the scene sees to.
    // Only the program built for it has it (compositeDiscFragmentShaderSource)
#ifdef TRACED_DISC
    if (u_disc_share > 0.0) {
      vec4 disc = discLight(offset, dist);
      color = color * disc.w + disc.rgb * u_exposure;
    }
#endif`
