// The composite pass: one full-screen fragment shader that reads the scene's layers through the holes'
// lens and draws the sky, the bodies, the blast, the title and the film look over them. Its text is cut by
// subject into the composite_*.ts modules; here are what they share (the uniforms, the constants, the noise,
// the layers) and main, whose order is the order light takes: the waves slide the picture, the lens bends
// the ray, the scene and the sky are read where it comes from, the bodies are drawn over them, then what
// stands in front, and the film. GLSL ES 1.00, which WebGL2 compiles as it is

import { SHADOW_SAMPLES } from './kerr_shadow'
import { DUST_GLSL, TITLE_GLSL, BLAST_FRONT_MAIN, TITLE_MAIN, BLAST_ECHO_MAIN, BLAST_GLARE_MAIN } from './composite_show'
import { FRINGE_GLSL, KNEE_GLSL, FILM_MAIN } from './composite_film'
import { GRID_GLSL, GRID_MAIN } from './composite_grid'
import { WEB_GLSL, SPACE_NOISE_GLSL, PLASMA_GLSL, NEBULA_GLSL, SKY_GLSL, STARS_GLSL, SKY_MAIN } from './composite_sky'
import { NEUTRON_GLSL, PLANET_GLSL, DISC_LIGHT_GLSL, HORIZON_GLSL, BODIES_MAIN, DISC_MAIN } from './composite_bodies'
import { LENS_GLSL, LENS_MAIN, ABSORB_MAIN } from './composite_lens'
import { WAVES_GLSL, WAVES_MAIN } from './composite_waves'
import { CRITICAL_IMPACT, LAST_ORBIT, PHOTON_SPHERE } from './units'

// The most layers of noise a nebula is made of (the top of Nebula Detail), the most stars a cell of the sky
// holds and the most rings of neighbouring cells a star is drawn from (the tops of Stars per Cell and Star
// Neighbours): the composite shader's loops stop there
export const NEBULA_LAYERS = 8
// The most layers of noise a neutron star's veins are made of (the top of Vein Layers)
export const NEUTRON_LAYERS = 6
export const STARS_PER_CELL = 4
export const STAR_RINGS = 2

export const compositeVertexShaderSource = `
  attribute vec2 a_position;

  void main () {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

// Every length uniform is in device pixels with a top-left origin
export const compositeFragmentShaderSource = `
  precision highp float;

  uniform sampler2D u_image;     // the particle scene: its light above the background
  uniform vec3 u_background;     // the background colour, which the scene's light lies on
  uniform sampler2D u_title;     // white alpha mask of the title
  uniform vec2 u_resolution;
  uniform float u_pixelRatio;
  uniform float u_time;

  // Black hole
  uniform vec2 u_hole;
  uniform float u_horizon;       // shadow radius; 0 before the black hole forms
  uniform vec2 u_holeOval;       // ringdown wobble: a share of the radius, times the cosine and the sine of twice the angle of its long axis; zero keeps it round
  uniform float u_einstein;      // Einstein ring radius; 0 turns the lens off
  uniform float u_falloff;       // 2 is a point mass; higher widens the lens, lower shrinks it
  uniform float u_swirl;         // frame-dragging twist near the ring
  uniform float u_falloffPivot;  // distance at which falloff leaves the pull unchanged
  uniform float u_lensCore;      // closest a bent ray gets to the point behind the hole, in Einstein radii
  uniform float u_maxBend;       // cap on the pull; 1 leaves no nested rings inside the Einstein ring
  uniform float u_lensReach;     // 0: the compact bubble of the original canvas; 1: a point mass, felt across the screen
  uniform float u_lensBubble;    // the power of the pull whose cosine shapes the bubble; 1 the original canvas's
  uniform float u_twistLimit;    // cap on the pull the twist follows, so a wide lens does not wind up the scene
  uniform float u_absorption;    // light the lens's pull removes around the shadow
  uniform vec4 u_trace;          // Ray Traced lens: 1 / the camera's distance in Schwarzschild radii (0 = the stylized lens), pixels of 2 tan(angle / 2) from the hole, share of the bend shown, unused
  uniform vec4 u_spin;           // the hole's spin a/M (0 = none), cosine and sine of its axis's angle to the line to the camera, turn of the axis on screen from up toward the left
  uniform sampler2D u_shadowShape; // a spinning hole's shadow: its radius all the way round, in round-shadow radii, from the axis's right toward its up; the main hole's in the first row, the second hole's in the second
#ifdef TRACED_DISC
  uniform vec4 u_disc;           // the traced disc: its share (0 = off), how much of what is behind it a stroke hides, the Doppler shift as a multiple of nature's, 1 / twice its map's reach in Schwarzschild radii
  uniform vec3 u_discLook;       // the power of the shift its brightness goes as, the share of its colour a doubling of the shift turns, the power of a thin disc's heat its light takes (0: none)
  uniform vec3 u_discX;          // the equator's two directions and the axis the disc turns about (anticlockwise seen from its tip), in the camera's right, down and ahead
  uniform vec3 u_discY;
  uniform vec3 u_discAxis;
  uniform sampler2D u_discMap;   // the flows of the equator seen from straight above it, out to the map's reach each way
#endif
  uniform vec4 u_horizonGrid;    // the grid on the horizon: its brightness (0 turns it off), 1 / the camera's distance in Schwarzschild radii, pixels of tan(angle / 2) from the hole, half the width of a line in pixels of the screen
  uniform vec4 u_horizonAxis;    // the axis it is drawn about: cosine and sine of its angle to the line to the camera, its turn on screen from up toward the left; and the most light lines too dense to draw give
  uniform vec4 u_horizonTurn;    // the longitude of the camera's meridian less the turn the horizon has made, the horizon's rate of turn per M, cells per radian of latitude, cells round the equator
  uniform vec4 u_horizonLook;    // the cell size in pixels of the screen below which its lines start to turn to haze and that at which the haze is whole, the share of the shift the horizon's turn gives its light, the share of its brightness the second hole's grid has
  uniform vec4 u_companionGrid;  // the second hole's grid, as horizonCells's look: pixels of tan(angle / 2) from it, its axis's turn on screen, the camera's meridian less its horizon's turn, its rate of turn per M
  uniform vec4 u_companionHole;  // and as its hole: its spin, the cosine and sine of its axis's angle to the line to the camera, 1 / the camera's distance in its Schwarzschild radii
  uniform float u_whiteHole;     // the share of the shadow the light of a white hole's surface fills (0 = a black hole's black shadow)
  uniform vec3 u_whiteColor;     // that light's colour
  uniform float u_ring;          // photon ring brightness
  uniform float u_ringWidth;     // thickness of the line beyond its floor, in black hole radii
  uniform vec4 u_ringLine;       // the line: its floor in screen pixels, how far outside the shadow's edge it stands in its own widths, how far from the hole the ring is drawn in shadow radii, the width of its bell of light as a share of its own
  uniform vec4 u_ringGlowShape;  // the glow: how far its tight core and its wide skirt reach, in black hole radii, and the share of the glow each holds at the line
  uniform vec3 u_ringColor;      // the ring's colour, and what its approaching and receding sides turn toward
  uniform vec4 u_neutron;        // a neutron star in the hole's stead: brightness (0 = none), its radius, how far its glow reaches in radii, how far it has turned
  uniform vec4 u_neutronVeins;   // its veins: how many across, how thin, how bright; how bright its limb
  uniform vec3 u_neutronShade;   // how much darker its face is toward the limb, how bright its glow, how far a slower noise bends its veins
  uniform vec3 u_neutronColor;   // its plasma's colour, and its veins' and glow's
  uniform vec3 u_neutronVein;
  uniform vec4 u_neutronPlasma;  // its veins' layers, how much each grows out of the last (branching), how far their brightest runs to the hot core, how much the underlayer stirs the plasma
  uniform vec3 u_neutronCore;    // the colour its veins run to where they are brightest
  uniform vec2 u_neutronFlow;    // how far its plasma has flowed, in cells of the coarsest veins; how much its layers flow against one another
  uniform vec4 u_planet;         // a planet in the hole's stead: its light (0 = none), its radius, the light its night keeps, its air at the rim
  uniform vec3 u_planetX;        // the turn from a direction seen from the camera (right, up, toward it) to one on its map's world, row by row
  uniform vec3 u_planetY;
  uniform vec3 u_planetZ;
  uniform vec4 u_planetSun;      // its sun seen from the camera; the map's u at the place of it facing the camera
  uniform vec3 u_planetHaze;     // the colour of its air
  uniform sampler2D u_planetMap; // its map: longitude -180..180 from left to right, latitude 90..-90 from top to bottom
  uniform vec3 u_ringApproaching;
  uniform vec3 u_ringReceding;
  uniform float u_ringGlow;      // strength of the soft light around the line; 0 leaves the bare line
  uniform float u_ringDoppler;   // contrast between the approaching and the receding side
  uniform float u_ringSide;      // direction of the approaching side, radians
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
  uniform float u_exposure;
  uniform float u_lightRadius;   // light front
  uniform float u_lightWidth;
  uniform float u_lightPower;
  uniform float u_lightSpeed;    // pixels per second
  uniform float u_echoPower;     // dust lit up behind the light front
  uniform float u_echoDecay;     // seconds
  uniform vec4 u_echoShape;      // afterglows thin haze and the thickest cloud hold their light, the longer of the two, the share of the frame's width at which the glow is half as bright
  uniform vec2 u_echoSwell;      // the glow's swell: a share of the afterglow, and seconds added to it
  uniform float u_waveRadius;    // matter front
  uniform float u_waveStrength;  // refraction at the matter front, pixels
  uniform float u_waveWidth;
  uniform float u_remnantGlow;   // the collapsing core
  uniform float u_remnantRedshift;
  uniform float u_remnantRadius;
  uniform vec4 u_remnantShape;   // the share of the redshift at which the core is the ember, the flash colour left in the ember, the brightness of the deep colour it ends at, how much it has dimmed by then
  uniform float u_gravityWaveAmplitude; // pixels of stretch at the shadow's edge; 0 turns the wave off
  uniform float u_gravityWaveTime;      // seconds since the wave left the hole, with the ringdown
  uniform float u_gravityWaveOmega;     // the wobble's angular frequency
  uniform float u_gravityWaveInvDecay;  // 1 / the wobble's decay time
  uniform float u_gravityWaveRadius;    // shadow radius; the wave weakens with distance beyond it
  uniform vec2 u_gravityWaveCenter;     // where the wave left from
  uniform vec4 u_gravityWaveTurn;       // cosine and sine of twice the angle the oval's long axis had as the ringing began, the way it turns (1, -1; 0 = it wobbles in place), pixels the wave travels a second
  uniform vec4 u_companion;      // a second black hole: centre, shadow radius (0 = none), Einstein radius
  uniform vec2 u_companionLens;  // its lens: the radius it pulls no harder inside, in its shadow's radii; 0 a point mass .. 1 the stylized lens
  uniform vec2 u_companionSpin;  // its own spin a/M (0 = none) and the turn of its axis on screen from up toward the left
  uniform vec3 u_companionRing;  // its ring: Doppler contrast (0 = none), the angle of the bright side, the light of what falls in (0 = none)
  uniform vec2 u_waveLens;       // the share of the nearer hole's bend the waves are read through: the second hole's, then the main one's
  uniform vec2 u_pair;           // the centre the two black holes turn around
  uniform vec4 u_pairWave;       // their spiral gravitational wave: pixels of stretch (0 = off), the pair's angle, turn of its arms per pixel, radius beyond which it weakens
  uniform vec4 u_pairFront;      // once the two are one: seconds since then (negative = not yet), pixels the wave travels a second, seconds the old wave takes to give way to the new
  uniform vec3 u_pairDepth;      // two holes at different depths: the share of the second one's bend the first is seen through (the second the nearer), the share of the first one's bend the second is seen through (the second the farther), which stands in front (-1 the first .. 1 the second); zeros side by side
  uniform vec4 u_pairPlane;      // the plane the waves and the ringing oval lie in, its two directions as the camera sees them: the first's right and down on the picture, then the second's
  uniform vec3 u_turnRight;      // the 3D camera's turn, row by row: where its right,
  uniform vec3 u_turnDown;       // its down
  uniform vec3 u_turnAhead;      // and its line of sight point in the scene; the scene's own axes in the flat view
  uniform float u_skySphere;     // how far the sky has turned from the flat mode's backdrop (0) to the sphere round the 3D camera (1)
  uniform vec4 u_skyLens;        // the sky's centre on the picture and the focal length the camera sees it through, then the radius of its sphere, CSS pixels
  uniform float u_skyBend;       // while 3D eases in, the share by which the flat backdrop is read where the camera's ray meets the plane ahead rather than on the screen
  uniform vec2 u_skyShift;       // CSS pixels the flat backdrop is read away from its place, as the viewer's tilt slides it (Tilt Parallax)
  uniform float u_backgroundStars;
  uniform float u_starCell;        // CSS pixels per background-star cell
  uniform float u_starDensity;     // share of cells holding a star
  uniform vec3 u_starGrid;         // the share of its cell a star may stand in, the stars a cell may hold, the rings of neighbouring cells whose stars are drawn here
  uniform vec3 u_starSphere;       // the 3D sky's cells: half a face's angle times their warp (pi / 4 for equal angles), its tangent, and how far a cell's chance follows the share of sky it covers
  uniform float u_starFlare;
  uniform vec4 u_starWarm;         // a background star: the warmest tint, and the brightness of the faintest star
  uniform vec4 u_starCool;         // the coolest tint, and what the brightest star adds to the faintest
  uniform vec4 u_starLook;         // the square of the star's radius in CSS pixels, then its twinkle: the light it keeps, the light that swings, the rate as a multiple of its own
  uniform float u_starFlareRate;   // how fast a star's flare falls once the light front has passed it: a rate for exp2 (see softKnee)
  uniform float u_dustScale;       // CSS pixels
  uniform float u_dustThreshold;
  uniform float u_lightDustContrast;
  uniform float u_dustSweep;       // how completely the matter front clears the dust it passes
  uniform float u_echoFloor;       // share of the dust's glow that stays until the matter clears it
  uniform float u_dustShock;       // brightness of the dust where the matter front strikes it
  uniform float u_dustBlow;        // CSS pixels the blast pushes the dust outward
  uniform float u_dustDrift;       // CSS pixels per second the dust drifts on its own
  uniform vec3 u_dustMotion;       // the way the dust is read from as it drifts, how fast the blast's push eases off (a rate for exp2)
  uniform vec3 u_dustNoise;        // the clouds' layers of noise (a share brings the last in partly), how much finer and how much fainter each is than the last
  uniform vec2 u_dustWarp;         // how far the slower noise curls the clouds, and how fine it is as a multiple of their size
  uniform vec4 u_dustCloud;        // the width of a cloud's edge in the noise's own range, how much a thick cloud outshines a thin one, the grain's share of the light and its fineness against the last layer
  uniform float u_echoTintEase;    // the light's share of struck dust's colour is the freshness of its glow to this power
  uniform vec3 u_dustFlare;        // the flare at the matter front: widths of the front outside its middle, its thinness (a rate for exp2), the share of the light's colour in it
  uniform sampler2D u_orbitTrails; // the orbiting stars and the traces they leave
  uniform float u_orbits;          // 1 while there are orbiting stars; 0 leaves their layer unread
  uniform sampler2D u_frontImage;  // 3D: the particles nearer the camera than the black holes, a scene texture of their own
  uniform sampler2D u_frontLines;  // and the traces, the lattice and the flows nearer than them
  uniform vec4 u_front;            // 1 while something can stand in front of the holes (0 leaves both layers unread), 1 while the second holds lines; Front Add, the share of the light in front added to what is there instead of the brighter of the two; Front Waves, the share of the waves' and the matter front's slide the light in front takes
  uniform float u_web;             // the cosmic web's brightness; 0 turns it off
  uniform float u_webHole;         // the radius round the sky's centre the web fades inside, CSS pixels (0: none)
  uniform vec4 u_webMix;           // the share of galaxy places that hold a galaxy at a density of 1, the light of the clusters where three walls meet, the density of the voids, how far the superclusters set rich filaments apart from bare ones
  uniform float u_webSuper;        // how many voids across a supercluster's cell is
  uniform vec4 u_webShape;         // a void's width in CSS pixels, the filaments' half width as a share of it, galaxy places across a void, a galaxy's width as a share of the gap between places
  uniform vec3 u_webColor;
  uniform float u_plasma;          // brightness of the primordial plasma beyond the last scattering surface (0: none)
  uniform vec4 u_plasmaShape;      // the wall's radius round the sky's centre and how far past it the plasma is hottest, CSS pixels; its mottles' size in CSS pixels and their share of its light
  uniform float u_plasmaBoil;      // how fast the mottles change, in their own sizes a second
  uniform float u_plasmaWall;      // the plasma's light at its wall, as a share of its light where it is hottest
  uniform vec3 u_plasmaColor;      // the plasma at the wall, as it is seen there
  uniform vec3 u_plasmaHot;        // the plasma where it is hottest
  uniform float u_skyGrid;        // brightness of the flat grid on the sky behind the hole; 0 turns it off
  uniform float u_gridCell;        // CSS pixels per cell of that grid
  uniform vec2 u_gridDecades;      // how far it is drawn at every power of ten of its cell (0 the one grid), and the frame's short side in CSS pixels
  uniform float u_skyGridLine;     // half the width of a line of that grid, CSS pixels
  uniform float u_nebula;          // the nebula's brightness; 0 turns it off
  uniform vec3 u_nebulaColor;
  uniform vec3 u_nebulaColorDeep;
  uniform vec3 u_nebulaColorCore;
  uniform vec4 u_nebulaShape;      // its clouds: CSS pixels across, the level they start at and the width of their edge, how hard the slower noise bends them
  uniform vec4 u_nebulaLook;       // how much denser the middle of a cloud is, its grain, how far the thickest cloud turns to the core colour, and the thickness that starts at
  uniform vec3 u_nebulaPatch;      // patches of the second colour: CSS pixels across, the two levels of a noise they turn over between
  uniform vec2 u_nebulaDrift;      // CSS pixels a second the clouds are read further along, so they drift the other way
  uniform vec3 u_nebulaSpace;      // the 3D sky's clouds: CSS pixels of space they have been read further along so far
  uniform vec4 u_nebulaNoise;      // its layers of noise: how many (the last by its fraction), each this many times finer, with this share of the light of the one before, and the size of the curling noise as a share of the clouds'
  uniform vec2 u_nebulaNorm;       // the grain's size as a multiple of the finest layer's fineness, and what brings the layers' sum to the span three halving layers have
  uniform float u_gridPull;        // how far the Lensed Grid is drawn in towards the hole, the Pull; 0 leaves it flat
  uniform vec2 u_gridHaze;         // device pixels a cell of it pulled in shrinks to before its lines start to merge into a haze, and those at which the haze is whole
  uniform vec4 u_gridShape;        // its shape: the share by which it lies on the sky's sphere in latitudes and longitudes rather than on its box, the power of the slant its lines keep their width by, and on the sphere the radians between two latitudes and between two longitudes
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
  uniform vec3 u_titleTrailShape; // its copies, how far each lags the one before as a share of the fall, the first copy's share of the streak's brightness over the count's
  uniform float u_titleHeat;     // how much the falling title brightens midway
  uniform vec4 u_titleSpeck;     // specks and currents the specks share per CSS pixel, the speed of dust beyond gravity's reach, the share of the fall a speck takes to wink out
  uniform float u_titleWinkRest; // the rest of the fall, 1 - that share
  uniform vec3 u_titleWind;      // the winding at u_titleSpiral 1: the share of the frame's height at which the turn is as set, the least and the most any part winds
  uniform vec4 u_titleBurnShape; // CSS pixels across the two grains of the fire's ragged edge, how much it eats in from the ends, its rim in ember colours
  uniform float u_titleBurnRimWidth; // how far ahead of the fire the letters glow
  uniform vec4 u_titleFallShape; // the falling dust: how much its currents differ in speed, the share of the frame's height the order of vanishing spans, the horizon's outer edge and the end of gravity's fade as multiples of their radii
  uniform vec3 u_titleDustShape; // the letters' grain: CSS pixels across its clumps, the share of it that follows them, and the rest
  uniform vec2 u_titleDustCut;   // the grain below which a letter is empty and above which it is solid
  uniform vec3 u_titleBurnEdge;  // the fire's edge: the share of its large grain, the rest, and how soft it is

  // Colours of the blast and of the title
  uniform vec3 u_colorFlash;     // the star, the glare and the white-hot core
  uniform vec3 u_colorLight;     // the light front and the flash it leaves on the title
  uniform vec3 u_colorDust;      // dust glowing after the front has passed
  uniform vec3 u_colorTitle;     // the lit letters
  uniform vec3 u_colorEmber;     // the cooling core, falling and burning title dust

  // Camera and film
  uniform float u_cameraZoom;    // zoom of the whole frame around u_zoomCenter; 1 is none
  uniform vec2 u_zoomCenter;     // the point of the frame the zoom leaves where it is, pixels
  uniform vec4 u_layerZoom;      // the zoom the particles and the orbits were drawn at: its fixed point, pixels, and the zoom
  uniform vec2 u_shake;          // jolt of the camera, pixels
  uniform float u_lensFringe;    // colour fringing of the scene at the frame's corners, pixels
  uniform float u_lensFringeEase; // the power of the distance from the middle the fringe grows by, 1 evenly
  uniform float u_vignette;      // darkening of the corners
  uniform float u_filmGrain;
  uniform float u_letterbox;     // height of each black bar, pixels
  uniform vec2 u_vignetteSpan;   // where the corners start to darken and where they are darkest, in half sizes of the frame
  uniform vec3 u_knee;           // brightness above which highlights roll off, the room above it, how fast they fill it (a rate for exp2)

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
  const int NEUTRON_LAYERS = ${NEUTRON_LAYERS};
  const int STARS_PER_CELL = ${STARS_PER_CELL};
  const int STAR_RINGS = ${STAR_RINGS};
  // Nature's constants (units.ts), in Schwarzschild radii: the impact parameter of the photon sphere, under
  // which a ray falls in, the photon sphere and the last stable orbit
  const float CRITICAL_IMPACT = ${CRITICAL_IMPACT};
  const float PHOTON_SPHERE = ${PHOTON_SPHERE.toFixed(1)};
  const float LAST_ORBIT = ${LAST_ORBIT.toFixed(1)};
  // Farthest a traced ray reads the scene, in units of the projection: near the direction straight behind
  // the camera the stereographic plane runs off to infinity
  const float TRACE_FAR = 64.0;
  const float SHADOW_SAMPLES = ${SHADOW_SAMPLES}.0;

  // Hash without sine (Dave Hoskins), stable across GPUs
  float hash12 (vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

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

${DUST_GLSL}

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
    return u_layerZoom.xy + (px - u_layerZoom.xy) * u_layerZoom.z;
  }

  // The particle scene at a point of its layer; rays that leave the screen reflect off its edge instead
  // of smearing the edge pixels
  vec3 scene (vec2 layerPx) {
    return u_background + texture2D(u_image, 1.0 - abs(1.0 - mod(layerPx / u_resolution, 2.0))).rgb;
  }

  // What is drawn at a point of the layers: the particles and, while there are any, the orbiting stars
  // and the lattice, the brighter of the two
  vec3 drawn (vec2 layerPx) {
    vec3 color = scene(layerPx);
    if (u_orbits > 0.0) color = max(color, texture2D(u_orbitTrails, 1.0 - abs(1.0 - mod(layerPx / u_resolution, 2.0))).rgb);
    return color;
  }

  // What is drawn at a point of the front layers, the same way: the particles in front of the holes and,
  // while there are any, the lines in front of them
  vec3 drawnInFront (vec2 layerPx) {
    vec2 at = 1.0 - abs(1.0 - mod(layerPx / u_resolution, 2.0));
    vec3 color = texture2D(u_frontImage, at).rgb;
    if (u_front.y > 0.0) color = max(color, texture2D(u_frontLines, at).rgb);
    return color;
  }

${LENS_GLSL}

${DISC_LIGHT_GLSL}

${HORIZON_GLSL}

${WAVES_GLSL}

  void main () {
    // Where this pixel is on the screen, and where the zoomed and jolted camera looks through it
    vec2 screen = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y);
    vec2 frag = u_zoomCenter + (screen - u_zoomCenter) / u_cameraZoom + u_shake;
    // Pixels of the scene under one pixel of the screen: edges and hairlines are measured in it, so the
    // zoom leaves them as sharp and as thin as they were
    float px = 1.0 / u_cameraZoom;
    // A second black hole nearer the camera bends the ray before it reaches the first: the first, its
    // shadow, its lens and its ring are seen where that share of the bend takes the ray
    vec2 companionShift = vec2(0.0);
    if (u_companion.z > 0.0 && u_companion.w > 0.0 && u_pairDepth.x > 0.0) companionShift = companionBend(frag - u_companion.xy);
    vec2 offset = frag + companionShift * u_pairDepth.x - u_hole;
    float dist = length(offset);
    // A ringing horizon is an oval: longer along one axis by the share it is shorter along the other, so
    // it keeps its area, as a quadrupole does. The shadow, the lens and the photon ring all measure their
    // distance in that oval, so they wobble together. The oval lies in the plane the pair circled in, and
    // its outline seen from any side is, to first order, 1 + e ((n.a)^2 - (n.a')^2) for n the direction on
    // the picture, a its long axis and a' the one across it: planeQuad, which flattens as the plane turns
    // edge-on
    if (u_holeOval != vec2(0.0)) {
      dist /= 1.0 + planeQuad(offset / max(dist, 0.0001), u_holeOval);
    }
    // A spinning hole's shadow is not round: its edge in this direction, from the outline the main thread
    // worked out (kerr_shadow.ts), turned with the axis. The shadow, the photon ring and the traced lens's
    // capture all follow it
    float shadowEdge = u_horizon;
    if (u_spin.x > 0.0) {
      float around = (atan(-offset.y, offset.x) - u_spin.w) / (2.0 * PI);
      shadowEdge *= texture2D(u_shadowShape, vec2(around + 0.5 / SHADOW_SAMPLES, 0.25)).r;
    }
    // 1 where a traced ray fell into a spinning hole outside the outline drawn, which is only ever a hair
    float fallen = 0.0;
    vec2 samplePx = frag;
    // How far the waves and the matter front slide the picture here, which Front Waves gives the light in front
    vec2 waveMoved = vec2(0.0);

${WAVES_MAIN}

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
    vec3 emitted = vec3(0.0);

${TITLE_MAIN}
${SKY_MAIN}
${GRID_MAIN}
${BLAST_ECHO_MAIN}
    color = (color + emitted) * u_exposure;

${ABSORB_MAIN}

${BODIES_MAIN}

${DISC_MAIN}

    // What stands between the camera and the black holes (3D): its light comes straight to the camera, so
    // it is read where the pixel is, through the camera's zoom and jolt and not along the bent ray, and is
    // laid over the shadows, the lenses and the rings, the brighter of it and what is there, as the layers
    // keep the brighter of two, or added to it by Front Add. The absorption and the second hole's bend are
    // the holes' doing on the light that passes them, and leave it alone; the waves and the matter front,
    // which pass between the holes and the camera too, slide it by Front Waves of what they slide the rest.
    // The camera's own lens splits its colours and its exposure scales it as they do the rest, and the film
    // below acts on it
    if (u_neutron.x > 0.0) color = neutronStar(color, frag - u_hole, px);
    if (u_planet.x > 0.0) color = planetBody(color, frag - u_hole, px);
    if (u_front.x > 0.0) {
      vec2 frontPx = layerPoint(u_front.w > 0.0 ? frag + waveMoved * u_front.w : frag);
      vec3 front = drawnInFront(frontPx);
      if (u_lensFringe > 0.0) {
        vec2 split = fringeSplit(screen);
        front.r = drawnInFront(frontPx - split).r;
        front.b = drawnInFront(frontPx + split).b;
      }
      front *= u_exposure;
      color = u_front.z > 0.0 ? mix(max(color, front), color + front, u_front.z) : max(color, front);
    }

${BLAST_GLARE_MAIN}

${FILM_MAIN}

    gl_FragColor = vec4(color, 1.0);
  }
`

// The composite pass with the traced disc (disc_glsl.ts, discLight): a program of its own, used only while
// the disc is traced, so the pass every other scene runs carries none of its code and none of its registers
export const compositeDiscFragmentShaderSource = '#define TRACED_DISC\n' + compositeFragmentShaderSource
