// The composite pass: one full-screen fragment shader that reads the scene's layers through the holes'
// lens and draws the sky, the bodies, the blast, the title and the film look over them. Its text is cut by
// subject into the composite_*.ts modules; here are what they share (the uniforms, the constants, the noise,
// the layers) and main, whose order is the order light takes: the lens bends the ray, the matter front slides
// it, the scene and the sky are read where it comes from, the bodies are drawn over them, then what
// stands in front, and the film. It works in light from the layers' read to the film, every light it draws
// added there, and takes the gamma once, before the film (docs/scene/light.md, "What the composite draws adds
// in light"). GLSL ES 1.00, which WebGL2 compiles as it is

import { SHADOW_SAMPLES } from './kerr_shadow'
import { declareRows, type UniformRows } from './uniform_rows'
import { SHOW_ROWS, DUST_GLSL, TITLE_GLSL, BLAST_FRONT_MAIN, TITLE_MAIN, BLAST_ECHO_MAIN, BLAST_GLARE_MAIN } from './composite_show'
import { ECHO_GLSL, ECHO_KERR_GLSL, ECHO_PAIR_GLSL, ECHO_PAIR_READ_GLSL } from './blast_echo'
import { ECHO_MOVING_GLSL, ECHO_MOVING_READ_GLSL } from './blast_echo_moving'
import { FILM_ROWS, FRINGE_GLSL, KNEE_GLSL, HASH_GLSL, FILM_MAIN } from './composite_film'
import { GRID_ROWS, GRID_GLSL, GRID_MAIN } from './composite_grid'
import { SKY_ROWS, WEB_GLSL, SPACE_NOISE_GLSL, PLASMA_GLSL, NEBULA_GLSL, SKY_GLSL, STARS_GLSL, SKY_MAIN } from './composite_sky'
import { BODIES_ROWS, DISC_ROWS, NEUTRON_ROWS, NEUTRON_GLSL, PLANET_GLSL, DISC_LIGHT_GLSL, HORIZON_GLSL, BODIES_MAIN, DISC_MAIN } from './composite_bodies'
import { LENS_ROWS, LENS_GLOBALS, LENS_GLSL, LENS_MAIN, ABSORB_MAIN } from './composite_lens'
import { CRITICAL_IMPACT, SHADOW_RADII } from './units'
import { RING_BEND_JOIN } from './ring_modes'
import { CAMERA_WAVE_GLSL, CAMERA_WAVE_VECTORS } from './camera_wave'
import { SHIFT_GLSL } from './shift_light'

// The most layers of noise a nebula is made of (the top of Nebula Detail), the most stars a cell of the sky
// holds and the most rings of neighbouring cells a star is drawn from (the tops of Stars per Cell and Star
// Neighbours): the composite shader's loops stop there
export const NEBULA_LAYERS = 8
export const STARS_PER_CELL = 4
export const STAR_RINGS = 2

// The packed uniforms of the layers the pass reads (uniform_rows.ts): a row's components in the order they
// are packed
const LAYER_ROWS = {
  // The zoom the particles and the orbits were drawn at: its fixed point, pixels, and the zoom
  layerZoom: ['centre.x', 'centre.y', 'zoom', ''],
  // 1 while something can stand in front of the holes (0 leaves both layers unread), 1 while the second holds
  // lines; Front Waves, the share of the matter front's slide the light in front takes
  front: ['on', 'lines', 'waves'],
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
  ...LAYER_ROWS, ...LENS_ROWS, ...DISC_ROWS, ...BODIES_ROWS, ...NEUTRON_ROWS, ...SHOW_ROWS, ...SKY_ROWS, ...GRID_ROWS, ...FILM_ROWS
}

export const compositeVertexShaderSource = `
  attribute vec2 a_position;

  void main () {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

// Every length uniform is in device pixels with a top-left origin
export const compositeFragmentShaderSource = `
  precision highp float;

  uniform sampler2D u_image;     // the particle scene: the trails' light in half floats, linear light above black
  uniform vec3 u_background;     // the background colour as linear light, which the trails' light adds to
  uniform float u_trailScale;    // the trails' light for each unit they hold: one over the share of it they carry while they owe a fade (trailCarried in particle_renderer.ts)
  uniform sampler2D u_title;     // white alpha mask of the title
  uniform vec2 u_resolution;
  uniform float u_pixelRatio;
  uniform float u_time;

  // Black hole
  uniform vec2 u_hole;
  // The main hole's direction from the scene's camera (the sky's, skyRay), and two that stand square to it,
  // along the picture's right and down where the hole stands in the middle: the plane they span is where a
  // direction theta from the hole lies F tan(theta) from it (gnomonic), F the focal length in device pixels,
  // the measure the shadow, its lens and its ring take
  uniform vec3 u_holeAhead;
  uniform vec3 u_holeRight;
  uniform vec3 u_holeDown;
  // The same of the second hole, which its shadow, its ring, its grid and its bend take (seenFromCompanion)
  uniform vec3 u_companionAhead;
  uniform vec3 u_companionRight;
  uniform vec3 u_companionDown;
  uniform float u_horizon;       // shadow radius; 0 before the black hole forms
  uniform float u_einstein;      // Einstein ring radius; 0 turns the lens off
  uniform float u_lensingAbsorption;    // light the lens's pull removes around the shadow
${declareRows(LENS_ROWS)}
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
  uniform float u_whiteHole;     // the share of the shadow the light of a white hole's surface fills (0 = a black hole's black shadow)
  uniform vec3 u_whiteColor;     // that light's colour
  uniform float u_ring;          // photon ring brightness
  uniform float u_ringWidth;     // thickness of the line beyond its floor, in black hole radii
  uniform vec3 u_ringColor;      // the ring's colour, and what its approaching and receding sides turn toward
#ifdef NEUTRON_STAR
${declareRows(NEUTRON_ROWS)}
  uniform vec3 u_neutronSpin;    // a neutron star's spin's axis and its magnetic north pole, in the camera's right, up and toward it
  uniform vec3 u_neutronMagnet;
  uniform sampler2D u_rayImage;  // what a hole's rays add to a point's straight projection, as a multiple of the weak field's, with its slopes, and under it its second image's (ray_image.ts): two blocks of rows of sqrt(r_s / r), each of the angle round the hole from 0 to pi
  uniform sampler2D u_mergerTable; // in its last row (MERGER_LEAN_ROW, merger_ring.ts) how far its field leans from the normal at its surface (star_surface.ts): a texel a cell of the cosine from its magnetic pole, the lean at its start and the step to its end in red and green
#endif
#ifdef BLAST_ECHO
  uniform sampler2D u_echoTable; // the blast's light round a pair (blast_echo.ts): how much later than its distance at c it reaches a place, a row a distance from the blast, each of the angle round the axis from the second hole
#endif
#ifdef ECHO_MOVING
  uniform sampler2D u_echoSheetTable; // the same round a pair that moves or spins (blast_echo_moving.ts), over the dust's sheet: a row a distance from the foot of the blast on the sheet, each of the angle round it
  uniform sampler2D u_echoGridTable; // the coarse grid of the camera's rays (echoMovingSeen, F30): the place on the sheet and the light-time each meets it at, the time -1 where it meets none, a texel the ray of every second pixel each way
#endif
  uniform vec3 u_planetX;        // the turn from a direction seen from the camera (right, up, toward it) to one on its map's world, row by row
  uniform vec3 u_planetY;
  uniform vec3 u_planetZ;
  uniform vec3 u_planetHazeColor; // the colour of its air
  uniform sampler2D u_planetMap; // its map: longitude -180..180 from left to right, latitude 90..-90 from top to bottom
  uniform vec3 u_ringApproaching;
  uniform vec3 u_ringReceding;
  uniform float u_ringGlow;      // strength of the soft light around the line; 0 leaves the bare line
  uniform float u_ringDoppler;   // contrast between the approaching and the receding side
  uniform float u_ringSide;      // direction of the approaching side, radians
  uniform float u_particleBeam;          // Beaming: the power of the shift g every shifted light's brightness goes as (shift_light.ts), 4 nature's
  uniform float u_cameraClimb;   // the doublings all light reaches the camera bluer by for its own climb out of the holes' wells (climbSeen of shift_light.ts), which every shift drawn here adds
  uniform sampler2D u_ringEnergy; // light left around the ring by the orbiting stars and the flows
  uniform sampler2D u_ringLight;  // light the particle field left there, a bin a direction, neither spread nor saturated; round the main hole in the first row, round the second in the second
  uniform float u_ringField;      // 1 while the field's light is kept
  uniform float u_ringPhase;     // radians the energy pattern has turned
  uniform float u_ringBase;      // share of the ring's light that shines with nothing falling in
  uniform float u_ringFeed;      // share of the ring's light that infalling matter adds

  // Explosion, all centred on u_center
  uniform vec2 u_center;
  uniform float u_starGlow;      // the progenitor before it explodes
  uniform float u_starRadius;
  uniform float u_sourcePower;   // the explosion's glare in the camera
  uniform float u_glareRadius;
  uniform float u_exposure;      // the camera's exposure while the blast blinds it, a multiple of light
  uniform float u_lightRadius;   // light front
  uniform float u_lightWidth;
  uniform float u_lightPowerNow;
  uniform float u_lightSpeed;    // pixels per second
  uniform float u_echoPowerNow;     // dust lit up behind the light front
  uniform float u_echoDecay;     // seconds
${declareRows(SHOW_ROWS)}
  uniform float u_waveRadius;    // matter front
  uniform float u_waveStrength;  // refraction at the matter front, pixels
  uniform float u_waveWidth;
  uniform float u_remnantGlow;   // the collapsing core
  uniform float u_remnantRedshift;
  uniform float u_remnantRadius;
  uniform vec3 u_turnRight;      // the camera's turn, row by row: where its right,
  uniform vec3 u_turnDown;       // its down
  uniform vec3 u_turnAhead;      // and its line of sight point in the scene; the scene's own axes with 3D off
${declareRows(SKY_ROWS)}
  uniform float u_backgroundStars;
  uniform float u_starCell;        // CSS pixels per background-star cell
  uniform float u_starDensity;     // share of cells holding a star
  uniform float u_starFlare;
  uniform float u_starFlareRate;   // how fast a star's flare falls once the light front has passed it: a rate for exp2 (see softKnee)
  uniform float u_dustScale;       // CSS pixels
  uniform float u_dustThreshold;
  uniform float u_lightDustContrast;
  uniform float u_dustSweep;       // how completely the matter front clears the dust it passes
  uniform float u_echoFloor;       // share of the dust's glow that stays until the matter clears it
  uniform float u_dustShockNow;       // brightness of the dust where the matter front strikes it
  uniform float u_dustBlow;        // CSS pixels the blast pushes the dust outward
  uniform float u_dustDrift;       // CSS pixels per second the dust drifts on its own
  uniform float u_echoTintEase;    // the light's share of struck dust's colour is the freshness of its glow to this power
  uniform sampler2D u_orbitTrails; // the orbiting stars and the traces they leave
  uniform float u_orbits;          // 1 while there are orbiting stars; 0 leaves their layer unread
  uniform sampler2D u_frontImage;  // 3D: the particles nearer the camera than the black holes, trails of their own in linear light
  uniform sampler2D u_frontLines;  // and the traces, the lattice and the flows nearer than them
  uniform float u_web;             // the cosmic web's brightness; 0 turns it off
  uniform float u_webHole;         // the radius round the sky's centre the web fades inside, CSS pixels (0: none)
  uniform float u_cosmicWebSuper;        // how many voids across a supercluster's cell is
  uniform vec3 u_webColor;
  uniform float u_plasma;          // brightness of the primordial plasma beyond the last scattering surface (0: none)
  uniform float u_plasmaBoil;      // how fast the mottles change, in their own sizes a second
  uniform float u_plasmaWall;      // the plasma's light at its wall, as a share of its light where it is hottest
  uniform vec3 u_plasmaColor;      // the plasma at the wall, as it is seen there
  uniform vec3 u_plasmaHot;        // the plasma where it is hottest
  uniform float u_gridSky;        // brightness of the flat grid on the sky behind the hole; 0 turns it off
  uniform float u_gridCell;        // CSS pixels per cell of that grid
${declareRows(GRID_ROWS)}
  uniform float u_gridSkyLine;     // half the width of a line of that grid, CSS pixels
  uniform float u_nebula;          // the nebula's brightness; 0 turns it off
  uniform vec3 u_nebulaColor;
  uniform vec3 u_nebulaColorDeep;
  uniform vec3 u_nebulaColorCore;
  uniform vec3 u_nebulaSpace;      // the sky's clouds: CSS pixels of space they have been read further along so far
  uniform float u_gridPull;        // how far the Lensed Grid is drawn in towards the hole, the Pull; 0 leaves it flat
  uniform vec3 u_gridColor;        // colour of its lines

  uniform vec2 u_titleCenter;
  uniform vec2 u_titleHalfSize;
  uniform float u_titleAlpha;
  uniform float u_titleReveal;   // 1: lit by the light front; 0: shown whole
  uniform float u_titleDissolve; // 0..1 crumbling progress
  uniform float u_titleFall;     // 0..1 how far the title has been drawn towards the hole, already eased
  uniform float u_titleDrift;    // pixels the crumbling dust moves towards the hole
  uniform float u_titleGlow;
  uniform float u_titleFlash;
  uniform float u_titleCooling;  // seconds
  uniform float u_titleDust;     // 0 solid letters, 1 grains only
  uniform float u_titlePull;     // the black hole's gravity relative to its default; negative pushes the dust away
  uniform float u_titleSwirl;    // radians the falling dust turns around the hole, from the orbital force
  uniform float u_titleReach;    // reach of gravity; dust beyond it falls late and slowly
  uniform float u_titleCapture;  // radius of no return; dust inside it is gone
  uniform float u_titleScale;    // slow push-in of the camera over the title's life
  uniform float u_titleFringe;   // colour fringing at the title's edges, pixels
  uniform float u_titleHalo;     // strength of the glow around the letters
  uniform float u_titleRedshift; // how far falling dust reddens
  uniform float u_titleGrain;    // 1 = every speck falls on its own, 0 = the letters fall as one image
  uniform float u_titleBurn;     // 0..1 progress of the title burning away from its ends
  uniform float u_titleTidal;    // how much sooner the end near the hole is drawn in; 1 moves it all alike
  uniform float u_titleSpiral;   // 0 turns the title as one piece, 1 winds its inner part further round
  uniform float u_titleSpread;   // how much the specks' speeds differ
  uniform float u_titleStream;   // share of its speed a speck takes from the current around it
  uniform float u_titleOrder;    // 0 specks wink out at random, 1 the ones nearest the hole first
  uniform float u_titleTrail;    // brightness of the streak behind the moving letters
  uniform float u_titleHeat;     // how much the falling title brightens midway
  uniform float u_titleWinkRest; // the rest of the fall, 1 - that share
  uniform float u_titleBurnRimWidth; // how far ahead of the fire the letters glow

  // Colours of the blast and of the title
  uniform vec3 u_colorFlash;     // the star, the glare and the white-hot core
  uniform vec3 u_colorLight;     // the light front and the flash it leaves on the title
  uniform vec3 u_colorDust;      // dust glowing after the front has passed
  uniform vec3 u_colorTitle;     // the lit letters
  uniform vec3 u_colorEmber;     // the cooling core, falling and burning title dust

  // Camera and film
  uniform float u_cameraZoom;    // zoom of the whole frame around u_zoomCenter; 1 is none
  uniform vec2 u_zoomCenter;     // the point of the frame the zoom leaves where it is, pixels
${declareRows(LAYER_ROWS)}
  uniform vec2 u_shake;          // jolt of the camera, pixels
  uniform float u_lensFringe;    // colour fringing of the scene at the frame's corners, pixels
  uniform float u_lensFringeEase; // the power of the distance from the middle the fringe grows by, 1 evenly
  uniform float u_vignette;      // darkening of the corners
  uniform float u_filmGrain;
  uniform float u_letterbox;     // height of each black bar, pixels
${declareRows(FILM_ROWS)}

  const float PI = 3.14159265359;
  // A blur spreads the letters' light thin; this brings the glow back to a visible level
  const float TITLE_HALO_GAIN = 1.5;
  // Dust Pull is the distance a letter standing that far from the hole would be drawn; this turns
  // it into the pull that draws the whole title in
  const float TITLE_FALL_GAIN = 2.5;
  // Halvings that find the node the Lensed Grid's pull brings to a point; a straight line across the last
  // one leaves it well under a pixel off
  const int GRID_PULL_STEPS = 8;
  const int NEBULA_LAYERS = ${NEBULA_LAYERS};
  const int STARS_PER_CELL = ${STARS_PER_CELL};
  const int STAR_RINGS = ${STAR_RINGS};
  // Nature's constants (units.ts), in Schwarzschild radii: the impact parameter of the photon sphere, under
  // which a ray falls in, and the shadow's radius
  const float CRITICAL_IMPACT = ${CRITICAL_IMPACT};
  const float SHADOW_RADII = ${SHADOW_RADII};
  // Farthest a traced ray reads the scene, in focal lengths across the picture: a ray that comes from 90
  // degrees or more off the camera's axis has no place on it (cameraPoint in composite_lens.ts)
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

${SHIFT_GLSL}

  // The light a number of the screen stands for. A setting gives its colours and brightnesses, and a look its
  // shape, in the screen's numbers: each light drawn is made light where it is read, so alone on black it
  // shows as it did, and where two meet they add
  vec3 screenLight (vec3 screen) {
    return pow(max(screen, 0.0), vec3(SCREEN_GAMMA));
  }

${DUST_GLSL}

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
    vec3 color = clamp(texture2D(u_frontImage, at).rgb, 0.0, 65504.0) * u_trailScale;
    if (u_front_lines > 0.0) color = max(color, screenLight(texture2D(u_frontLines, at).rgb));
    return color;
  }

${LENS_GLSL}

${CAMERA_WAVE_GLSL}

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
    // A camera that stands in a ringing hole's field sees each direction where one with no ring would see the
    // light it gets there (camera_wave.ts, F46): the whole picture is read from there
    if (u_cameraWave[${CAMERA_WAVE_VECTORS - 1}].w > 0.0) {
      vec3 seen = cameraWaveSeen(normalize(cameraRay(frag)), u_holeAhead);
      frag = (u_skyLens_centre + u_skyLens_focal * seen.xy / max(seen.z, 0.000001)) * u_pixelRatio;
    }
    // Pixels of the scene under one pixel of the screen: edges and hairlines are measured in it, so the
    // zoom leaves them as sharp and as thin as they were
    float px = 1.0 / u_cameraZoom;
#ifdef ECHO_MOVING
    // What the march of this pixel's ray finds round a pair that moves or spins, or the coarse grid's read for it;
    // in the grid's pass, what the pass draws
    vec4 echoMarched = u_echoPair_on > 0.0 ? echoMovingSeen(fc, cameraRay(frag)) : vec4(0.0, 0.0, 0.0, -1.0);
    if (u_echoGrid_pass > 0.0) {
      gl_FragColor = echoMarched;
      return;
    }
#endif
    // A second black hole nearer the camera bends the ray before it reaches the first: the first, its
    // shadow, its lens and its ring are seen where that share of the bend takes the ray. Where the second hole
    // stands on its own plane is worked out once (seenFromCompanion)
    vec2 companionShift = vec2(0.0);
    vec2 companionPlace = vec2(0.0);
    if (u_companion_radius > 0.0) {
      companionPlace = seenFromCompanion(frag);
      if (u_companion_einstein > 0.0 && u_pairDepth_throughSecond > 0.0) companionShift = companionMoved(companionPlace, frag);
    }
    lensLook = vec3(0.0, 0.0, 1.0);
    lensBehind = 0.0;
    vec2 offset = seenFromHole(frag + companionShift * u_pairDepth_throughSecond);
    float dist = length(offset);
    // A ringing horizon is an oval: longer along one axis by the share it is shorter along the other, so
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
        float seenB = comovingStill(vec2(slope, 1.0) / sqrt(1.0 + slope * slope), u_trace_camera, u_traceGrowth_growth).x /
          (u_trace_camera * sqrt(1.0 - u_trace_camera) * CRITICAL_IMPACT);
        ringLet = smoothstep(1.0, RING_BEND_JOIN, seenB);
        shape -= ringLet * (u_ringBendRest_mean + dot(u_ringOval_two, vec2(n2.x, -n2.y)) + dot(u_ringOval_four, vec2(n4.x, -n4.y)));
      }
      dist /= 1.0 + shape;
    }
    // A spinning hole's shadow is not round: its edge in this direction, from the outline the main thread
    // worked out (kerr_shadow.ts), turned with the axis. The shadow, the photon ring and the traced lens's
    // capture all follow it
    float shadowEdge = u_horizon;
    if (u_spin_a > 0.0) {
      float around = (atan(-offset.y, offset.x) - u_spin_turn) / (2.0 * PI);
      shadowEdge *= texture2D(u_shadowShape, vec2(around + 0.5 / SHADOW_SAMPLES, 0.25)).r;
    }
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
    vec3 color = drawn(layerPx);
    if (u_lensFringe > 0.0) {
      // A simple lens bends red less and blue more, and more so away from the middle of the frame. Both
      // layers go through it: red and blue taken from the particles alone would leave the orbits green
      vec2 split = fringeSplit(screen);
      color.r = drawn(layerPx - split).r;
      color.b = drawn(layerPx + split).b;
    }

    // Seconds since the light front passed this point; negative before it arrives
    float lit = u_lightSpeed > 0.0 ? (u_lightRadius - sourceDist) / u_lightSpeed : -1.0;

    vec2 cssPx = samplePx / u_pixelRatio;
    // All the camera sees comes in bluer by its own climb out of the holes' wells (u_cameraClimb), so what is
    // drawn here with no shift of its own (the title, the sky, the Lensed Grid, the blast's show, a white hole,
    // a planet) is that much brighter, g^Beaming; its colour, a palette's with no rate a doubling, stays. A white
    // hole and a planet also take growing space's stretch from the hole (u_holeStretch, E9: BODIES_MAIN, planetBody)
    float climbed = shiftLight(u_cameraClimb, u_particleBeam);
    vec3 emitted = vec3(0.0);

${TITLE_MAIN}
${SKY_MAIN}
${GRID_MAIN}
${BLAST_ECHO_MAIN}
    color = (color + emitted * climbed) * u_exposure;

${ABSORB_MAIN}

${BODIES_MAIN}

${DISC_MAIN}

    // What stands between the camera and the black holes (3D): its light comes straight to the camera, so
    // it is read where the pixel is, through the camera's zoom and jolt and not along the bent ray, and is
    // added to the shadows, the lenses and the rings behind it, as light in front of light adds. The absorption and the second hole's bend are the holes' doing on the light that passes them,
    // and leave it alone; the matter front, which passes between the holes and the camera too, slides it by
    // Front Waves of what it slides the rest. The camera's own lens splits its colours and its
    // exposure scales it as they do the rest, and the film below acts on it
#ifdef NEUTRON_STAR
    if (u_neutron_light > 0.0) color = neutronStar(color, seenFromHole(frag), px);
#endif
    if (u_planet_light > 0.0) color = planetBody(color, seenFromHole(frag), px);
    if (u_front_on > 0.0) {
      vec2 frontPx = layerPoint(u_front_waves > 0.0 ? frag + waveMoved * u_front_waves : frag);
      vec3 front = drawnInFront(frontPx);
      if (u_lensFringe > 0.0) {
        vec2 split = fringeSplit(screen);
        front.r = drawnInFront(frontPx - split).r;
        front.b = drawnInFront(frontPx + split).b;
      }
      color += front * u_exposure;
    }

${BLAST_GLARE_MAIN}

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

// The composite's text for a variant, the sum of its parts: 1 the traced disc, 2 the neutron star, 4 the echo,
// 8 the echo's pair moving or spinning, which only a variant with the echo takes
export function compositeVariantSource (variant: number) {
  return (variant & 1 ? '#define TRACED_DISC\n' : '') + (variant & 2 ? '#define NEUTRON_STAR\n' : '') +
    (variant & 4 ? '#define BLAST_ECHO\n' : '') + (variant & 8 ? '#define ECHO_MOVING\n' : '') + compositeFragmentShaderSource
}
