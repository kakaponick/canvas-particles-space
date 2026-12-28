// How a neutron star's face and its radio beams are drawn (system_pass.ts runs them, star_surface.ts and pulsar_beam.ts lay their
// numbers). The face: the list's lattice and edge (system_shaders.ts), and in it each pixel the place of the surface whose ray
// reaches the camera there, as hot as its field makes it, turning about its axis. Laws: scripts/laws/rays.mjs and bodies.mjs; docs/scene/neutron_star.md.
import { BEHIND_GLSL, CAMERA_LEG_GLSL } from './behind_glsl'
import { MOTION_GLSL, MOTION_ROWS } from './camera_motion'
import { PULSAR_GLSL, PULSAR_UNIFORMS } from './pulsar_beam'
import { SHIFT_GLSL } from './shift_light'
import { LEAN_CELLS } from './star_surface'
import { BODY_EDGE_MAIN, BODY_FACE_GLSL, BODY_SENT_MAIN, SYSTEM_BODY_ROWS } from './system_shaders'
import { declareRows, type UniformRows } from './uniform_rows'

export const NEUTRON_ROWS = {
  // The heat of its surface (star_surface.ts): its pole's as a far camera sees it in kelvin, the ratio of the crust's
  // conduction across the field to along it, what its light is multiplied by (1 / the luminance of the pole's own black body)
  neutronHeat: ['kelvin', 'chi', 'scale'],
  // Its hot spot round the magnetic north pole: the cosines of the angles out to which it is whole and past which it is
  // gone, its share of the pole's fourth power of heat (0 = none)
  neutronSpot: ['inside', 'outside', 'heat'],
  // Its face: how fast its equator moves, a share of light's speed, the Doppler shift as a multiple of nature's, how much
  // its limb darkens
  neutronFace: ['speed', 'doppler', 'darkening'],
  // Its own gravity on the light of its face: Schwarzschild radii in its radius (0 = a flat ball), and while the camera moves
  // with the growth (F41) (H R / c)^2 at the drawn surface, 0 else; growing space's stretch of its middle's light, doublings,
  // and its radius over the camera's distance, by which a place of its face stands nearer or farther than the middle
  neutronBend: ['depth', 'growth', 'stretch', 'near'],
  // The camera the face is seen from: the rim's impact parameter over the camera's distance, tan of the angle from the star's
  // middle the camera sees the rim at, and while it moves with the growth (F41) its g D / s (0 for a static camera) and the
  // sine a static camera there sees the rim's path at
  neutronCamera: ['reach', 'rim', 'carry', 'sine']
} as const satisfies UniformRows

// How far a neutron star's field leans from the normal, two of its table's cells to a vector (u_neutronLean)
export const LEAN_VECTORS = LEAN_CELLS / 2

export const NEUTRON_GLSL = `${CAMERA_LEG_GLSL}

  // Where on a neutron star the ray through a pixel "d" of the way from its middle to its rim on the picture left its surface,
  // seen from where the camera stands: x and y the sine and cosine of the angle round the star's middle from the line to the
  // camera, z the sine of the angle the light leaves the surface at. The camera is a static one u_neutronCamera_reach
  // rim-rays' impact parameters off: it sees the ray of impact parameter b at an angle whose sine is b sqrt(1 - r_s / D) / D,
  // and tan of that angle lies on the picture, u_neutronCamera_rim at the rim, so b over the rim's is the pixel's sine over
  // the rim's. A far camera sees the place faceTurn finds, a flat ball's asin(b / b_rim) at Surface Bend 0; this camera sees
  // the ray before it has swept the last of that, what it sweeps from the camera out to where it leaves (cameraLeg, the flat
  // ball's asin(b / D)), and so less of the star, a camera on the star's rim nothing past it.
  // A camera that moves with the growth (u_neutronCamera_carry, its g D / s, above 0; comovingRay of lens_trace.ts) sees at
  // theta the path a static camera there sees at the sine t / sqrt(t^2 + (1 + carry sqrt(1 + t^2))^2), t = tan(theta): s
  // sin(theta) over the length of (s sin(theta), g D + s cos(theta)). That path is Schwarzschild's of b', the static
  // camera's sine of it b' s / D, so its b' over the rim's is that sine over the rim's (u_neutronCamera_sine)
  vec3 neutronPlace (float d) {
    float rim = u_neutronCamera_rim;
    float share = min(d * sqrt((1.0 + rim * rim) / (1.0 + d * d * rim * rim)), 1.0);
    if (u_neutronCamera_carry > 0.0) {
      float t = d * rim;
      float along = 1.0 + u_neutronCamera_carry * sqrt(1.0 + t * t);
      share = min(t * inversesqrt(t * t + along * along) / u_neutronCamera_sine, 1.0);
    }
    float up = sqrt(max(1.0 - share * share, 0.0));
    vec2 far = vec2(share, up);
    float leg = asin(min(share * u_neutronCamera_reach, 1.0));
    if (u_neutronBend_depth > 0.0) {
      // The ray in the drawn star's Schwarzschild radii, the camera as many of its rims off
      float u = u_neutronBend_depth;
      float b = 1.0 / (u * sqrt(1.0 - u));
      float psi = faceTurn(share, up, u);
      far = vec2(sin(psi), cos(psi));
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
  // it: its table (fillSurfaceLean in magnetosphere.ts) holds the lean in even cells of |c|, two to a vector of
  // u_neutronLean, each its lean at its start and the step to its end. The hot spot, where it is on, sets the heat round the
  // north pole
  float neutronHeat (float c) {
    float c2 = c * c;
    float x = min(abs(c), 1.0) * LEAN_CELLS;
    float cell = min(floor(x), LEAN_CELLS - 1.0);
    int at = int(cell);
    vec4 cells = u_neutronLean[at >> 1];
    vec2 lean = (at & 1) == 0 ? cells.xy : cells.zw;
    float along = 4.0 * c2 / (4.0 * c2 + (lean.x + (x - cell) * lean.y) * (1.0 - c2));
    float heat = along + u_neutronHeat_chi * (1.0 - along);
    if (u_neutronSpot_heat > 0.0) heat = mix(heat, u_neutronSpot_heat, smoothstep(u_neutronSpot_outside, u_neutronSpot_inside, c));
    return heat;
  }

  // The light a place of a neutron star's surface sends the camera, made linear (surfaceLight in star_surface.ts): "at" the
  // place and "toward" the camera, unit vectors from the star's middle, mu the cosine of the angle its light leaves the
  // surface at, lean the sine of that angle over the sine of the place's angle from the line to the camera, "doublings" what
  // else its light is shifted by. The surface is a black body at its heat, seen redder by the climb out of the star's well
  // (in u_neutronHeat_kelvin) and shifted by the turn's Doppler, the light's way along the turn's being lean times its way
  // toward the camera; its limb darkens as an atmosphere's, by the angle in the surface's own frame. Growing space
  // stretches it over the straight line from the place to the camera (E9, stretched of step_light.ts): the middle's doublings
  // are in "doublings", and a place's stand to them as its line to the middle's, sqrt(1 - 2 k z + k^2) for k the star's radius
  // over the camera's distance, the stars' simplification, its three facts over starLight in line_shaders.ts
  vec3 neutronLight (vec3 at, vec3 toward, float mu, float lean, float doublings) {
    float kelvin = u_neutronHeat_kelvin * sqrt(sqrt(neutronHeat(dot(at, u_neutronMagnet))));
    float shift = 1.0;
    if (u_neutronFace_speed > 0.0) {
      vec3 v = u_neutronFace_speed * cross(u_neutronSpin, at);
      shift = pow(sqrt(max(1.0 - dot(v, v), 0.0)) / (1.0 - lean * dot(v, toward)), u_neutronFace_doppler);
    }
    float limb = 1.0 - u_neutronFace_darkening * (1.0 - clamp(shift * mu, 0.0, 1.0));
    float seen = log2(max(shift, 0.000001)) + doublings;
    if (u_neutronBend_stretch != 0.0) {
      float k = u_neutronBend_near;
      seen += u_neutronBend_stretch * (sqrt(max(1.0 - 2.0 * k * dot(at, toward) + k * k, 0.0)) - 1.0);
    }
    return shiftedHeat(kelvin, seen, u_bodyLook_beam) * (limb * u_neutronHeat_scale);
  }
`.replace(/LEAN_CELLS/g, `${LEAN_CELLS}.0`)

export const neutronFragmentShaderSource = BODY_FACE_GLSL + `
${declareRows(NEUTRON_ROWS)}
  uniform vec3 u_neutronSpin;    // the axis it turns about and its magnetic north pole, along the camera's right, down and ahead
  uniform vec3 u_neutronMagnet;
  uniform vec4 u_neutronLean[${LEAN_VECTORS}];

${NEUTRON_GLSL}
  void main () {
${BODY_EDGE_MAIN}
    // How far off the line to its middle the pixel's ray is, by its sine there, and so how far of the way to the rim on the
    // picture; and the way from its middle to the camera, which a hole beside it may have turned
    float sine = min(rim, 1.0) * u_neutronCamera_rim * inversesqrt(1.0 + u_neutronCamera_rim * u_neutronCamera_rim);
    float cosine = sqrt(1.0 - sine * sine);
    vec3 place = neutronPlace(min(sine / (cosine * u_neutronCamera_rim), 1.0));
    vec3 side = aside / max(rim, 0.000001);
    vec3 eye = side * sine + way * cosine;
    vec3 at = (side * cosine - way * sine) * place.x + eye * place.y;
    // As who moves with it sees it: the way its light leaves there is the one it goes past who stands still
    vec3 own = carriedWay(eye, bodyGoes());
    vec3 both = eye + own;
    at += own * (2.0 * dot(eye, at)) - both * (dot(both, at) / (1.0 + dot(eye, own)));
    vec3 sent = neutronLight(at, own, sqrt(max(1.0 - place.z * place.z, 0.0)), place.z / max(place.x, 0.000001), v_seen.x);
${BODY_SENT_MAIN}  }
`

// A star's beams over the whole picture, once every body is drawn, into the layer the composite reads: the light of each pixel's
// ray up to the nearest body or shadow in its way. It joins the side of the centre the body of its pixel is on (u_systemSide), and
// where there is none the side most of it comes from, by the sign the layer tells the two by (SYSTEM_FAR_MAIN)
export const beamsFragmentShaderSource = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler2DArray;
${declareRows(SYSTEM_BODY_ROWS)}
${PULSAR_UNIFORMS}
${declareRows(MOTION_ROWS)}
  uniform vec3 u_beamColor;             // their colour, as light
  uniform vec3 u_neutronSpin;           // the axis the star turns about and its magnetic north pole, along the camera's right, down and ahead
  uniform vec3 u_neutronMagnet;
  uniform sampler2DArray u_systemDepth; // how far off the nearest body is, as rayOrder and roundOrder have it
  uniform sampler2DArray u_systemSide;  // the share of a pixel that is a body's behind what the composite draws at the centre, and that is any body's
  out vec4 light;

${BEHIND_GLSL}${SHIFT_GLSL}${PULSAR_GLSL}
${MOTION_GLSL}
  // How deep a hole lies where the pixel's ray meets its shadow, in the star's radii, and the share of the pixel left beside it
  void holeInWay (int k, vec4 hole, vec2 spin) {
    if (hole.z <= 0.0) return;
    vec2 from = gl_FragCoord.xy - hole.xy;
    float left = clamp(length(from) - shadowToward(from, hole.z, spin) + 0.5, 0.0, 1.0);
    if (left >= 1.0) return;
    beamHoles[k] = hole.w / u_beamAt_radius;
    beamShades[k] = left;
  }

  void main () {
    // The frame of the line from the camera to the star: right, up and back along it (onLine of pulsar_beam.ts)
    vec3 back = -normalize(u_beamAt_place);
    vec3 right = normalize(vec3(-back.z, 0.0, back.x));
    vec3 up = cross(back, right);
    vec3 ray = normalize(vec3((gl_FragCoord.xy - u_bodyEye_vanish) / u_bodyEye_focal, 1.0));
    vec3 seen = vec3(dot(ray, right), dot(ray, up), -dot(ray, back));
    // While the camera moves with the growth, the way a static one there sees the same path
    if (u_beamSight_carry > 0.0) seen = normalize(vec3(seen.xy, seen.z + u_beamSight_carry));
    float sine = length(seen.xy);
    vec2 across = seen.xy / max(sine, 0.000001);
    vec3 aside = right * across.x + up * across.y;

    ivec3 at = ivec3(gl_FragCoord.xy, 0);
    float order = 2.0 * texelFetch(u_systemDepth, at, 0).r - 1.0;
    if (order < 1.0) beamEnds = (order < 0.0 ? u_beamNear_near / -order : u_beamNear_round) / u_beamAt_radius + 0.1;
    holeInWay(0, vec4(u_bodyMain_centre, u_bodyMain_radius, u_bodyMain_away), vec2(u_bodyShape_mainSpins, u_bodyShape_mainTurn));
    holeInWay(1, vec4(u_bodySecond_centre, u_bodySecond_radius, u_bodySecond_away), vec2(u_bodyShape_secondSpins, u_bodyShape_secondTurn));
    beamDeep = vec3(u_beamAt_place.z / u_beamAt_radius, aside.z, back.z);
    beamSide = vec3(dot(u_beamParts_way, u_beamAt_place) + u_beamParts_past, u_beamAt_radius * vec2(dot(u_beamParts_way, aside), dot(u_beamParts_way, back)));

    float sum = beamLight(across, sine, seen.z, u_beamSight_pixel * u_beamSight_pixel,
      vec3(dot(u_neutronSpin, right), dot(u_neutronSpin, up), dot(u_neutronSpin, back)), vec3(dot(u_neutronMagnet, right), dot(u_neutronMagnet, up), dot(u_neutronMagnet, back)));
    vec2 side = texelFetch(u_systemSide, at, 0).rg;
    bool behind = side.g > 0.0 ? side.r > 0.5 * side.g : 2.0 * beamBeyond > sum;
    // The layer is not brightened again by the camera's motion (camera_motion.ts), so its shift is taken here, by the ray
    float climb = u_beamSight_climb;
    if (u_cameraMotion_rest > 0.0) climb += motionBluer(ray);
    light = vec4(u_beamColor * (u_beam_light * sum * shiftLight(climb, u_particleBeam)) * (behind ? -1.0 : 1.0), 0.0);
  }
`
