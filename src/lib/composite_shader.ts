// The composite pass: one full-screen fragment shader that reads the scene's layers through the holes'
// lens and draws the sky, the bodies, the blast, the title and the film look over them. Its text is cut by
// subject into the composite_*.ts modules: the show's (the title and its dust, the blast's dust and colours,
// the sky with the cosmic web and the primordial plasma, a white hole's light, the film look) each declare the
// uniforms only they read, joined here where those stand. Here are what the parts share (the uniforms, the
// constants, the noise, the layers) and main, whose order is the order light takes: the lens bends the ray,
// the matter front slides it, the scene and the sky are read where it comes from, the bodies are drawn over
// them, then what stands in front, and the film. It works in light from the layers' read to the film, every light it draws
// added there, and takes the gamma once, before the film (docs/scene/light.md, "What the composite draws adds
// in light"). Written in the words of GLSL ES 1.00 and built as 3.00 (startProgram of gl_program.ts)

import { SHADOW_SAMPLES } from './kerr_shadow'
import { declareRows, declareSent, type UniformRows } from './uniform_rows'
import { SHOW_ROWS, SHOW_UNIFORMS, DUST_SENT, TITLE_SENT, DUST_GLSL, TITLE_GLSL, WHITE_HOLE_GLSL, BLAST_FRONT_MAIN, FRONT_MISS_GLSL, TITLE_MAIN, BLAST_ECHO_MAIN, BLAST_GLARE_MAIN } from './composite_show'
import { ECHO_ROWS, ECHO_GLSL, ECHO_KERR_GLSL, ECHO_PAIR_GLSL, ECHO_PAIR_READ_GLSL } from './blast_echo'
import { ECHO_MOVING_ROWS, ECHO_MOVING_GLSL, ECHO_MOVING_READ_GLSL } from './blast_echo_moving'
import { FILM_ROWS, FILM_UNIFORMS, FILM_SENT, FRINGE_GLSL, FRINGED_GLSL, KNEE_GLSL, HASH_GLSL, FILM_MAIN } from './composite_film'
import { GRID_ROWS, GRID_GLSL, GRID_MAIN } from './composite_grid'
import { SKY_ROWS, SKY_UNIFORMS, SKY_SENT, WEB_GLSL, SPACE_NOISE_GLSL, PLASMA_GLSL, NEBULA_GLSL, SKY_GLSL, STARS_GLSL, SKY_MAIN, SKY_LIT_MAIN, SKY_FAR_MAIN } from './composite_sky'
import { BODIES_ROWS, DISC_ROWS, NEUTRON_ROWS, NEUTRON_GLSL, DISC_LIGHT_GLSL, HORIZON_GLSL, OVAL_MAIN, BODIES_MAIN, DISC_MAIN } from './composite_bodies'
import { BEAM_ROWS, PULSAR_GLSL, PULSAR_UNIFORMS } from './pulsar_beam'
import { PLANET_ROWS, PLANET_SENT, PLANET_UNIFORMS, PLANET_GLSL } from './composite_planet'
import { FALL_ROWS, FALL_GLOBALS, FALL_GLSL, fallMain } from './falling_camera'
import { FALL_SPUN_GLSL, FALL_SPUN_ROWS } from './falling_spin'
import { LENS_ROWS, LENS_GLOBALS, LENS_GLSL, LENS_MAIN, ABSORB_MAIN } from './composite_lens'
import { CRITICAL_IMPACT, SHADOW_RADII } from './units'
import { RING_BEND_JOIN } from './ring_modes'
import { LAYERS_FAR_MAIN, LAYERS_NEAR_MAIN, LAYERS_ROWS, LAYERS_UNIFORMS, LAYERS_WIDE_MAIN } from './composite_layers'
import { SYSTEM_UNIFORMS, SYSTEM_GLSL, SYSTEM_FAR_MAIN, SYSTEM_NEAR_MAIN } from './system_shaders'
import { SYSTEM_LENS_GLSL, SYSTEM_LENS_MAIN } from './system_lens'
import { CAMERA_WAVE_GLSL, CAMERA_WAVE_VECTORS } from './camera_wave'
import { MOTION_EYE_ROWS, MOTION_GLSL, MOTION_ROWS } from './camera_motion'
import { SHIFT_GLSL } from './shift_light'
import { MODERN_FRAGMENT, MODERN_VERTEX } from './gl_program'

// The most stars a cell of the sky holds (the top of Stars per Cell) and the most rings of neighbouring cells a star is drawn from:
// the composite shader's loops stop there
export const STARS_PER_CELL = 4
export const STAR_RINGS = 2

// The packed uniforms of the layers the pass reads (uniform_rows.ts): a row's components in the order they
// are packed
const LAYER_ROWS = {
  // The zoom the particles and the orbits were drawn at: its fixed point, pixels, and the zoom
  layerZoom: ['centre.x', 'centre.y', 'zoom', ''],
  // 1 while something can stand in front of the holes (0 leaves both layers unread), 1 while the second holds
  // lines; Front Waves, the share of the matter front's slide the light in front takes; the light a unit of its trails stands
  // for, which u_trailScale is not beside a galaxy, whose layer holds the trails behind already scaled
  front: ['on', 'lines', 'waves', 'trail'],
  // The ringing horizon's shape on the picture, a share of its radius for the direction n there, as harmonics of
  // its angle: mean + sum_k Re(h_k (n.x + i n.y)^k) to k = 5 (scene.ts); on, 1 while it is not round
  holeOval: ['mean', 'one.x', 'one.y', 'on'],
  holeOvalTwo: ['two.x', 'two.y', 'three.x', 'three.y'],
  holeOvalFour: ['four.x', 'four.y', 'five.x', 'five.y'],
  // The struck hole's mass quadrupole in the camera's right, down and ahead, M^3, which bends light far from it
  // (ringBend in ring_modes.ts): its diagonal, on 1 while it rings, then the rest; and its part of the oval above
  // (the mean, h_2 and h_4), let go where the quadrupole's bend takes over
  ringBend: ['xx', 'yy', 'zz', 'on'],
  ringBendRest: ['xy', 'xz', 'yz', 'mean'],
  ringOval: ['two.x', 'two.y', 'four.x', 'four.y']
} as const satisfies UniformRows

// Every packed uniform of the pass: each part's table is declared where its part's plain uniforms are, and
// the renderer makes its uniforms from this one (rowUniforms in particle_renderer.ts)
export const COMPOSITE_ROWS = {
  ...LAYER_ROWS, ...MOTION_ROWS, ...MOTION_EYE_ROWS, ...LAYERS_ROWS, ...LENS_ROWS, ...FALL_ROWS, ...FALL_SPUN_ROWS, ...DISC_ROWS, ...BODIES_ROWS, ...NEUTRON_ROWS, ...BEAM_ROWS, ...ECHO_ROWS, ...ECHO_MOVING_ROWS, ...PLANET_ROWS, ...SHOW_ROWS, ...SKY_ROWS, ...GRID_ROWS, ...FILM_ROWS
}

// The settings the pass reads as they are, by the store's keys: each is a float of its own, u_<key>, declared
// from these lists in the store's unit, and the renderer sends them all in one loop (composite in
// particle_renderer.ts), the title's while it is shown. What its spec means is the number the store holds: a
// floor or a ceiling the GLSL needs, a length in device pixels (times u_pixelRatio) or a half is taken where the
// GLSL reads it. They begin COMPOSITE_COPIES and TITLE_COPIES (particle_renderer.ts), so copyFrameSettings copies
// them into the frame; a copy packed into a row of its part beside numbers worked out stays in the rest of those
// lists, sent by its row. A new slider the pass reads unchanged is a key here and its reading in the shader
// The laws' and the shared ones here, declared here (OWN_SENT); the show's from its modules, each declared there
const OWN_SENT = ['lensingAbsorption', 'ringWidth', 'ringGlow', 'particleBeam', 'gridSky', 'gridSkyLine'] as const
export const COMPOSITE_SENT = [...OWN_SENT, ...DUST_SENT, ...SKY_SENT, ...PLANET_SENT, ...FILM_SENT] as const
export { TITLE_SENT }
const SENT_GLSL = declareSent(OWN_SENT)

export const compositeVertexShaderSource = `
  attribute vec2 a_position;

  void main () {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

/** The vertex shader a variant of the pass is linked with: of its own version of GLSL */
export const compositeVariantVertex = (variant: number) => variant >= FALLING_VARIANT ? MODERN_VERTEX + compositeVertexShaderSource : compositeVertexShaderSource

// Every length uniform is in device pixels with a top-left origin
export const compositeFragmentShaderSource = `
  precision highp float;

  uniform sampler2D u_image;     // the particle scene: the trails' light in half floats, linear light above black
  uniform float u_galaxy;        // 1 while u_image holds a galaxy's or a star cluster's light under the trails', and in its alpha the share of the sky's light its dust lets by (body_layer.ts)
  uniform vec3 u_background;     // the background colour as linear light, which the trails' light adds to
  uniform float u_trailScale;    // the trails' light for each unit they hold: one over the share of it they carry while they owe a fade (trailCarried in particle_renderer.ts)
  uniform vec2 u_resolution;
  uniform float u_pixelRatio;
  uniform float u_time;
  // The settings the laws read as they are, each under its store's key (OWN_SENT; the show's are declared by its parts)
${SENT_GLSL}

  // Black hole
  uniform vec2 u_hole;
  // The main hole's direction from the scene's camera (the sky's, skyRay), and two that stand square to it,
  // along the picture's right and down where the hole stands in the middle: the plane they span is where a
  // direction theta from the hole lies F tan(theta) from it (gnomonic), F the focal length in device pixels,
  // the measure the shadow, its lens and its ring take
  uniform vec3 u_holeAhead;
  uniform vec3 u_holeRight;
  uniform vec3 u_holeDown;
  // The same of the second hole, which its shadow, its ring, its grid and its traced lens take (seenFromCompanion)
  uniform vec3 u_companionAhead;
  uniform vec3 u_companionRight;
  uniform vec3 u_companionDown;
  uniform float u_horizon;       // shadow radius; 0 before the black hole forms
  uniform float u_einstein;      // Einstein ring radius; 0 turns the lens off
${declareRows(LENS_ROWS)}
#ifdef FALLING
${declareRows(FALL_ROWS)}
${declareRows(FALL_SPUN_ROWS)}
#endif
  // The Ray Traced lens is on (u_trace_camera, 1 / the camera's distance, is 0 with no lens)
#define LENS_TRACED (u_trace_camera > 0.0)
  uniform sampler2D u_shadowShape; // a spinning hole's shadow: its radius all the way round, in round-shadow radii, from the axis's right toward its up; the main hole's in the first row, the second hole's in the second
#ifdef TRACED_DISC
${declareRows(DISC_ROWS)}
  uniform vec3 u_discX;          // the equator's two directions and the axis the disc turns about (anticlockwise seen from its tip), in the camera's right, down and ahead
  uniform vec3 u_discY;
  uniform vec3 u_discAxis;
  uniform sampler2D u_discMap;   // the flows of the equator seen from straight above it, out to the map's reach each way
#endif
${declareRows(BODIES_ROWS)}
${declareRows(ECHO_ROWS)}
${declareRows(ECHO_MOVING_ROWS)}
  uniform float u_ring;          // photon ring brightness
  uniform vec3 u_ringColor;      // the ring's colour, and what its approaching and receding sides turn toward
#ifdef NEUTRON_STAR
${declareRows(NEUTRON_ROWS)}
${PULSAR_UNIFORMS}
  uniform vec3 u_neutronSpin;    // a neutron star's spin's axis and its magnetic north pole, right, up and toward the camera as the camera looks at the star (holeFrame in camera_pose.ts)
  uniform vec3 u_neutronMagnet;
  uniform sampler2D u_rayImage;  // what a hole's rays add to a point's straight projection, as a multiple of the weak field's, with its slopes, and under it its second image's (ray_image.ts): two blocks of rows of sqrt(r_s / r), each of the angle round the hole from 0 to pi
#endif
#ifdef BLAST_ECHO
  uniform sampler2D u_echoTable; // the blast's light round a pair (blast_echo.ts): how much later than its distance at c it reaches a place, a row a distance from the blast, each of the angle round the axis from the second hole
#endif
#ifdef ECHO_MOVING
  uniform sampler2D u_echoSheetTable; // the same round a pair that moves or spins (blast_echo_moving.ts), over the dust's sheet: a row a distance from the foot of the blast on the sheet, each of the angle round it
  uniform sampler2D u_echoGridTable; // the coarse grid of the camera's rays (echoMovingSeen, F30): the place on the sheet and the light-time each meets it at, the time -1 where it meets none, a texel the ray of every second pixel each way
#endif
${PLANET_UNIFORMS}
  uniform vec3 u_ringApproaching;
  uniform vec3 u_ringReceding;
  uniform float u_ringDoppler;   // contrast between the approaching and the receding side
  uniform float u_ringSide;      // direction of the approaching side, radians
  uniform float u_cameraClimb;   // the doublings all light reaches the camera bluer by for its own climb out of the holes' wells (climbSeen of shift_light.ts), which every shift drawn here adds
  uniform sampler2D u_mergerTable; // in its last row (MERGER_LEAN_ROW, merger_ring.ts), a texel a cell, what the cell starts at and the step to its end in red and green: how far a neutron star's field leans from the normal at its surface (star_surface.ts), a cell of the cosine from its magnetic pole; and from MERGER_RING_FROM on the light left around the ring by the orbiting stars and the flows, a bin a direction (ringFedAt)
  uniform sampler2D u_ringLight;  // light the particle field left there, a bin a direction, neither spread nor saturated; round the main hole in the first row, round the second in the second
  uniform float u_ringField;      // 1 while the field's light is kept
  uniform float u_ringPhase;     // radians the energy pattern has turned
  uniform float u_ringBase;      // share of the ring's light that shines with nothing falling in
  uniform float u_ringFeed;      // share of the ring's light that infalling matter adds

  // Explosion, all centred on u_center (what only the show reads of it is its: SHOW_UNIFORMS)
  uniform vec2 u_center;
  uniform float u_exposure;      // the camera's exposure while the blast blinds it, a multiple of light
  uniform float u_lightRadius;   // light front
  uniform float u_lightPowerNow;
  uniform float u_lightSpeed;    // pixels per second
  uniform vec3 u_turnRight;      // the camera's turn, row by row: where its right,
  uniform vec3 u_turnDown;       // its down
  uniform vec3 u_turnAhead;      // and its line of sight point in the scene
${SKY_UNIFORMS}
  uniform sampler2D u_orbitTrails; // the orbiting stars and the traces they leave
  uniform float u_orbits;          // 1 while there are orbiting stars; 0 leaves their layer unread
  uniform sampler2D u_frontImage;  // the particles nearer the camera than the black holes, trails of their own in linear light
  uniform sampler2D u_frontLines;  // and the traces, the lattice and the flows nearer than them
  uniform float u_gridCell;        // CSS pixels per cell of that grid
${declareRows(GRID_ROWS)}
  uniform float u_gridPull;        // how far the Lensed Grid is drawn in towards the hole, the Pull; 0 leaves it flat
  uniform vec3 u_gridColor;        // colour of its lines

${SHOW_UNIFORMS}

${LAYERS_UNIFORMS}

${SYSTEM_UNIFORMS}

  // Camera and film
  uniform float u_cameraZoom;    // zoom of the whole frame around u_zoomCenter; 1 is none
  uniform vec2 u_zoomCenter;     // the point of the frame the zoom leaves where it is, pixels
${declareRows(LAYER_ROWS)}
${declareRows(MOTION_ROWS)}
${declareRows(MOTION_EYE_ROWS)}
  uniform vec2 u_shake;          // jolt of the camera, pixels
${FILM_UNIFORMS}

  const float PI = 3.14159265359;
  // Halvings that find the node the Lensed Grid's pull brings to a point; a straight line across the last
  // one leaves it well under a pixel off
  const int GRID_PULL_STEPS = 8;
  const int STARS_PER_CELL = ${STARS_PER_CELL};
  const int STAR_RINGS = ${STAR_RINGS};
  // Nature's constants (units.ts), in Schwarzschild radii: the impact parameter of the photon sphere, under
  // which a ray falls in, and the shadow's radius
  const float CRITICAL_IMPACT = ${CRITICAL_IMPACT};
  const float SHADOW_RADII = ${SHADOW_RADII};
  // Farthest a traced ray reads the scene, in focal lengths across the picture: a ray that comes from 90
  // degrees or more off the camera's axis has no place on it (cameraPoint in composite_lens.ts): precision, the
  // tangent's end, not a look (G9)
  const float TRACE_FAR = 64.0;
  const float SHADOW_SAMPLES = ${SHADOW_SAMPLES}.0;
  // Shadow radii out to which a struck hole's part of the oval is let go for its quadrupole's bend (ring_modes.ts)
  const float RING_BEND_JOIN = ${RING_BEND_JOIN.toFixed(2)};

${HASH_GLSL}

  float valueNoise (vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
      mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

${LENS_GLOBALS}
  // The doublings by which the camera's own motion brings the light of this pixel in bluer, which every shift drawn here
  // adds to the camera's climb (camera_motion.ts); 0 for a camera seen at rest
  float seenTone = 0.0;

${SHIFT_GLSL}
#ifdef FALLING
${FALL_GLOBALS}
#endif

  // The light a number of the screen stands for. A setting gives its colours and brightnesses, and a look its
  // shape, in the screen's numbers: each light drawn is made light where it is read, so alone on black it
  // shows as it did, and where two meet they add
  vec3 screenLight (vec3 screen) {
    return pow(max(screen, 0.0), vec3(SCREEN_GAMMA));
  }

${DUST_GLSL}

${FRONT_MISS_GLSL}

#ifdef BLAST_ECHO
${ECHO_GLSL}

${ECHO_PAIR_GLSL}

${ECHO_PAIR_READ_GLSL}
#ifdef ECHO_MOVING

${ECHO_MOVING_GLSL}

${ECHO_MOVING_READ_GLSL}
#endif
#endif

${FRINGE_GLSL}

${GRID_GLSL}

${WEB_GLSL}

${SPACE_NOISE_GLSL}

${PLASMA_GLSL}

${NEUTRON_GLSL}

${PLANET_GLSL}

${NEBULA_GLSL}

${SKY_GLSL}

${STARS_GLSL}

${TITLE_GLSL}

${WHITE_HOLE_GLSL}

${KNEE_GLSL}

  // Where a point of the scene lies in the layers the particles and the orbits are drawn into, which
  // hold the scene already magnified
  vec2 layerPoint (vec2 px) {
    return u_layerZoom_centre + (px - u_layerZoom_centre) * u_layerZoom_zoom;
  }

  // The particle scene at a point of its layer: the trails' light added to the background's, in light. A
  // trail the fade left a hair under 0 holds none, and what is past the most a half float holds is that
  // most, before the share it is carried at is taken back. Rays that leave the screen reflect off its edge
  // instead of smearing the edge pixels
  vec3 scene (vec2 layerPx) {
    vec3 light = clamp(texture2D(u_image, 1.0 - abs(1.0 - mod(layerPx / u_resolution, 2.0))).rgb, 0.0, 65504.0) * u_trailScale;
    return u_background + light;
  }

  // What is drawn at a point of the layers: the particles and, while there are any, the orbiting stars
  // and the lattice, the brighter of the two. The lines' layer holds the screen's numbers, made light here
  vec3 drawn (vec2 layerPx) {
    vec3 color = scene(layerPx);
    if (u_orbits > 0.0) color = max(color, screenLight(texture2D(u_orbitTrails, 1.0 - abs(1.0 - mod(layerPx / u_resolution, 2.0))).rgb));
    return color;
  }

  // What is drawn at a point of the front layers, the same way: the light of the particles in front of the
  // holes and, while there are any, the lines in front of them
  vec3 drawnInFront (vec2 layerPx) {
    vec2 at = 1.0 - abs(1.0 - mod(layerPx / u_resolution, 2.0));
    vec3 color = clamp(texture2D(u_frontImage, at).rgb, 0.0, 65504.0) * u_front_trail;
    if (u_front_lines > 0.0) color = max(color, screenLight(texture2D(u_frontLines, at).rgb));
    return color;
  }

${FRINGED_GLSL}

${SYSTEM_GLSL}

${LENS_GLSL}

${SYSTEM_LENS_GLSL}

${CAMERA_WAVE_GLSL}

${MOTION_GLSL}

${PULSAR_GLSL}

#ifdef FALLING
${FALL_GLSL}

${FALL_SPUN_GLSL}
#endif

#ifdef BLAST_ECHO
  // Round a spinning hole the echo's ray is Kerr's (blast_echo.ts), after the lens's kerrAim it starts from
${ECHO_KERR_GLSL}
#endif

${DISC_LIGHT_GLSL}

${HORIZON_GLSL}

  void main () {
    // Where this pixel is on the screen, and where the zoomed and jolted camera looks through it
    vec2 fc = gl_FragCoord.xy;
#ifdef ECHO_MOVING
    // In the coarse grid's pass a texel is the ray of every second pixel each way (echoMovingSeen)
    if (u_echoGrid_pass > 0.0) fc = 2.0 * floor(fc) - 1.5;
#endif
    vec2 screen = vec2(fc.x, u_resolution.y - fc.y);
    vec2 frag = u_zoomCenter + (screen - u_zoomCenter) / u_cameraZoom + u_shake;
#ifndef FALLING
    // A camera in motion sees each direction where one at rest sees another (camera_motion.ts): the whole picture is read
    // from there. "wider": how many pixels of that one's picture lie under one of this
    float wider = 1.0;
    vec3 restLook = vec3(0.0, 0.0, 1.0);
    seenTone = 0.0;
    if (u_cameraMotion_rest > 0.0) {
      vec3 seenLook = normalize(vec3(frag / u_pixelRatio - u_motionEye_centre, u_motionEye_focal));
      restLook = motionRest(seenLook);
      seenTone = motionBluer(restLook);
      float leans = seenLook.z / max(restLook.z, 1.0 / TRACE_FAR);
      wider = exp2(seenTone) * leans * sqrt(leans);
      frag = (u_motionEye_centre + restLook.xy * (u_motionEye_focal / max(restLook.z, length(restLook.xy) / TRACE_FAR))) * u_pixelRatio;
    }
    // A camera that stands in a ringing hole's field sees each direction where one with no ring would see the
    // light it gets there (camera_wave.ts, F46): the whole picture is read from there
    if (u_cameraWave[${CAMERA_WAVE_VECTORS - 1}].w > 0.0) {
      vec3 seen = cameraWaveSeen(normalize(cameraRay(frag)), u_holeAhead);
      frag = (u_skyLens_centre + u_skyLens_focal * seen.xy / max(seen.z, 0.000001)) * u_pixelRatio;
    }
#endif
    // Pixels of the scene under one pixel of the screen: edges and hairlines are measured in it, so the
    // zoom leaves them as sharp and as thin as they were
    float px = 1.0 / u_cameraZoom;
#ifndef FALLING
    if (u_cameraMotion_rest > 0.0) px *= wider;
#endif
#ifdef FALLING
${fallMain(SKY_LIT_MAIN, `${SKY_FAR_MAIN}\n${GRID_MAIN}`)}
#else
#ifdef ECHO_MOVING
    // What the march of this pixel's ray finds round a pair that moves or spins, or the coarse grid's read for it;
    // in the grid's pass, what the pass draws
    vec4 echoMarched = u_echoPair_on > 0.0 ? echoMovingSeen(fc, cameraRay(frag)) : vec4(0.0, 0.0, 0.0, -1.0);
    if (u_echoGrid_pass > 0.0) {
      gl_FragColor = echoMarched;
      return;
    }
#endif
    // Of two black holes each is seen through the other's rays, its shadow, its lens and its ring where the matter
    // round it is (docs/scene/pair_sight.md): how far those move the light of this pixel at
    // the first one's depth (mainMoved). The nearer of the two is measured first: where it is the second, its own bend
    // is worked out here, for the first is seen through it
    vec2 companionShift = vec2(0.0);
    vec2 companionPlace = vec2(0.0);
    vec2 mainMoved = vec2(0.0);
    secondFell = 0.0;
    if (u_companion_radius > 0.0) {
      companionPlace = seenFromCompanion(frag);
      if (u_pairDepth_behind >= 0.0) {
        vec2 beside = companionPlace;
        vec2 seenAt = frag + bentBeside(frag, seenFromHole(frag), u_holeAhead, u_holeRight, u_holeDown, u_secondBent, u_pairDepth_secondRoom);
        companionPlace = seenFromCompanion(seenAt);
        if (u_companion_einstein > 0.0) companionShift = companionMoved(companionPlace, seenAt);
        mainMoved = bentBehind(frag, beside, u_companionAhead, u_companionRight, u_companionDown, u_mainBent, u_pairDepth_mainRoom, companionShift, u_pairDepth_behind);
      } else mainMoved = bentBeside(frag, companionPlace, u_companionAhead, u_companionRight, u_companionDown, u_mainBent, u_pairDepth_mainRoom);
    }
    lensLook = vec3(0.0, 0.0, 1.0);
    lensBehind = 0.0;
    if (u_cameraMotion_rest > 0.0 && restLook.z < length(restLook.xy) / TRACE_FAR) {
      lensLook = restLook;
      lensBehind = 1.0;
    }
    vec2 offset = seenFromHole(frag + mainMoved);
    float dist = length(offset);
${OVAL_MAIN}
    // How far that distance runs over a pixel of the screen, which an edge and a hairline are drawn no thinner than:
    // the other hole's lens lays the far side of this one's image thin along its own shadow, many pixels of the plane
    // under one of the screen
    float holeStep = max(px, length(vec2(dFdx(dist), dFdy(dist))));
    // A spinning hole's shadow is not round: its edge in this direction, from the outline the main thread
    // worked out (kerr_shadow.ts), turned with the axis. The shadow, the photon ring and the traced lens's
    // capture all follow it
    float shadowEdge = shadowEdgeOf(offset, u_horizon, u_spin_a, u_spin_turn, 0.25);
    // 1 where a traced ray fell into a spinning hole outside the outline drawn, which is only ever a hair
    float fallen = 0.0;
    vec2 samplePx = frag;
    // How far the matter front slides the picture here, which Front Waves gives the light in front. A
    // gravitational wave slides none of it: light that crosses a wave on its way past the source is not bent by
    // the wave at the order of its strain there, and what bends it in time is the source's own near field
    // (docs/scene.md, "Every gravitational wave"), which the holes' lenses draw
    vec2 waveMoved = vec2(0.0);
    // How far this pixel is from the blast's centre, which its flash, its glare and the remnant's glow fall by
    float centerDist = length(frag - u_center);

${LENS_MAIN}

${BLAST_FRONT_MAIN}

    vec2 layerPx = layerPoint(samplePx);
    // The orbiting stars are read through the same bent ray as the particles
    vec3 color = fringedDrawn(layerPx, screen);
    // The layers' light comes in as bright as the camera's motion makes it; none from past where they reach
    float motionLight = 1.0;
    if (u_cameraMotion_rest > 0.0) {
      vec2 held = layerPoint(frag);
      vec2 inside = min(held, u_resolution - held);
      motionLight = min(inside.x, inside.y) > -1.0 ? shiftLight(seenTone, u_particleBeam) : 0.0;
      color = u_background + (color - u_background) * motionLight;
    }
${SYSTEM_LENS_MAIN}

    // Seconds since the light front passed this point; negative before it arrives
    float lit = u_lightSpeed > 0.0 ? (u_lightRadius - sourceDist) / u_lightSpeed : -1.0;

    vec2 cssPx = samplePx / u_pixelRatio;
    // All the camera sees comes in bluer by its own climb out of the holes' wells (u_cameraClimb), so what is
    // drawn here with no shift of its own (the title, the sky, the Lensed Grid, the blast's show, a white hole,
    // a planet) is that much brighter, g^Beaming; its colour, a palette's with no rate a doubling, stays. A white
    // hole and a planet also take growing space's stretch from the hole (u_holeStretch, E9: BODIES_MAIN, planetBody)
    float climbed = shiftLight(u_cameraClimb + seenTone, u_particleBeam);
    vec3 emitted = vec3(0.0);

${TITLE_MAIN}
${SKY_MAIN}
${GRID_MAIN}
${BLAST_ECHO_MAIN}
${LAYERS_FAR_MAIN}
    color = (color + emitted * climbed) * u_exposure;

${ABSORB_MAIN}
${LAYERS_WIDE_MAIN}

${BODIES_MAIN}

${SYSTEM_FAR_MAIN}

${DISC_MAIN}

    // What stands between the camera and the black holes: its light comes straight to the camera, so
    // it is read where the pixel is, through the camera's zoom and jolt and not along the bent ray, and is
    // added to the shadows, the lenses and the rings behind it, as light in front of light adds. The absorption and the second hole's bend are the holes' doing on the light that passes them,
    // and leave it alone; the matter front, which passes between the holes and the camera too, slides it by
    // Front Waves of what it slides the rest. The camera's own lens splits its colours and its
    // exposure scales it as they do the rest, and the film below acts on it
#ifdef NEUTRON_STAR
    // (its face's own light under the frame's exposure, which what it is laid over has taken already)
    float exposed = max(u_exposure, 0.0001);
    if (u_neutron_light > 0.0) color = neutronStar(color / exposed, seenFromHole(frag + mainMoved), px) * exposed;
    // A pulsar's radio beams, before the star and behind it, where it hides them
    if (u_beam_light > 0.0) color += pulsarBeams(frag, px) * u_exposure;
#endif
#ifndef NO_PLANET
    if (u_planet_light > 0.0) color = planetBody(color / max(u_exposure, 0.0001), seenFromHole(frag + mainMoved), px) * max(u_exposure, 0.0001);
#endif
${LAYERS_NEAR_MAIN}
${SYSTEM_NEAR_MAIN}
    if (u_front_on > 0.0) {
      vec2 frontPx = layerPoint(u_front_waves > 0.0 ? frag + waveMoved * u_front_waves : frag);
      vec3 front = fringedInFront(frontPx, screen);
      if (u_cameraMotion_rest > 0.0) front *= motionLight;
      color += front * u_exposure;
    }

${BLAST_GLARE_MAIN}
#endif

    // All of it light so far, made the screen's numbers once, which the film acts on
    color = pow(max(color, 0.0), vec3(1.0 / SCREEN_GAMMA));

${FILM_MAIN}

    gl_FragColor = vec4(color, 1.0);
  }
`

// The composite pass with the traced disc (disc_glsl.ts, discLight): a program of its own, used only while
// the disc is traced, so the pass every other scene runs carries none of its code and none of its registers
export const compositeDiscFragmentShaderSource = '#define TRACED_DISC\n' + compositeFragmentShaderSource
// The same with a neutron star in the hole's stead (neutronStar in composite_bodies.ts), and with both: the
// star's code stands only in these, since a branch a scene with no star never took still cost its pass (on
// ANGLE's D3D11, some 70 microseconds of 2600 at 1920×1080: docs/frame_cost.md)
export const compositeStarFragmentShaderSource = '#define NEUTRON_STAR\n' + compositeFragmentShaderSource
export const compositeDiscStarFragmentShaderSource = '#define TRACED_DISC\n#define NEUTRON_STAR\n' + compositeFragmentShaderSource
// The same with a blast's light echo on a sheet of dust (echoGrain in blast_echo.ts, F11, echoKerrGrain round a
// spinning hole, F15, and echoPairGrain round a pair, F13), used while a blast's light, its echo or its struck
// dust is out: the ray a pixel follows to the dust stands only in these
export const compositeEchoFragmentShaderSource = '#define BLAST_ECHO\n' + compositeFragmentShaderSource
// The echo round a pair that moves or spins (echoMovingGrain in blast_echo_moving.ts, F16): the pair's whole
// field in light's limit and the march through the pair as it turns stand only in these, used while such a pair's
// echo is out
export const compositeMovingEchoFragmentShaderSource = '#define BLAST_ECHO\n#define ECHO_MOVING\n' + compositeFragmentShaderSource

// The variant while the camera falls into the hole (falling_camera.ts), a program of its own and no other's part: the sky
// alone, along the falling camera's rays
export const FALLING_VARIANT = 16

// The part that lays the bodies' layers (composite_layers.ts): a variant of any of the others but the falling
// camera's, read as GLSL ES 3.00 for its array of textures, and without a planet, whose map's sampler it takes
export const SUPERNOVA_VARIANT = 32

// The sky as a telescope photographs it (photographedSky of composite_sky.ts), in the eye's stead: a variant of any of the
// others, read as GLSL ES 3.00 for its loops of a length the compiler is not told. In the shared text it took Direct3D's
// compiler from 41 s to 434, which every page paid
export const TELESCOPE_VARIANT = 64

// Kerr's rays (kerr_glsl.ts), past a spinning hole and back from a horizon's grid: a variant of any of the others but
// the falling camera's, taken by every scene that draws by them (drawsKerrRays of lens_trace.ts). They are half the
// slots of the pass, whose compile goes nearly as their cube, and in the shared text every scene waited for them
export const SPUN_VARIANT = 128

// Read as GLSL ES 3.00, whose textureGrad takes how much of a map a pixel covers from the ray's own law (fallRead of
// composite_sky.ts): the card's guess, from the pixels beside, is wrong beside the dark
export const compositeFallingFragmentShaderSource = MODERN_FRAGMENT + '#define FALLING\n' + compositeFragmentShaderSource

// The composite's text for a variant, the sum of its parts: 1 the traced disc, 2 the neutron star, 4 the echo,
// 8 the echo's pair moving or spinning, which only a variant with the echo takes.
// A simplification (the operator's standing word, 09.12.2026, taken 23.12.2026): the one with every part, a disc traced
// round a neutron star beside a second hole that moves while a blast's echo is out, reads the 16 samplers a shader may
// without a planet's map, so a planet asked for in that star's place is left out and the star shows (NO_PLANET). It
// stops holding there alone: with any of the four parts off the planet is drawn. Drawing it there takes a pass of its
// own over the frame, or its map laid into a texture the variant reads already
export function compositeVariantSource (variant: number): string {
  if (variant >= SPUN_VARIANT) {
    const rest = compositeVariantSource(variant - SPUN_VARIANT)
    const head = rest.startsWith(MODERN_FRAGMENT) ? MODERN_FRAGMENT : ''
    return head + '#define SPUN\n' + rest.slice(head.length)
  }
  if (variant >= TELESCOPE_VARIANT) return MODERN_FRAGMENT + '#define TELESCOPE\n' + compositeVariantSource(variant - TELESCOPE_VARIANT).replace(MODERN_FRAGMENT, '')
  if (variant === FALLING_VARIANT) return compositeFallingFragmentShaderSource
  if (variant >= SUPERNOVA_VARIANT) return MODERN_FRAGMENT + '#define SUPERNOVA\n#define NO_PLANET\n' + compositeVariantSource(variant - SUPERNOVA_VARIANT).replace('#define NO_PLANET\n', '')
  return (variant === 15 ? '#define NO_PLANET\n' : '') + (variant & 1 ? '#define TRACED_DISC\n' : '') + (variant & 2 ? '#define NEUTRON_STAR\n' : '') +
    (variant & 4 ? '#define BLAST_ECHO\n' : '') + (variant & 8 ? '#define ECHO_MOVING\n' : '') + compositeFragmentShaderSource
}
