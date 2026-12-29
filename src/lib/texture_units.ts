// The texture units of the renderer, each fixed for the life of the context: a texture is bound to its unit
// once, when it is made, on a unit no other texture takes, and a program's sampler is pointed at the unit
// once, when the program is built, so a frame binds no unit to another texture (G18). Every unit any module
// takes is a row here, and tsc refuses a number used twice (TextureUnitsUsedOnce below). WebGL2 gives at least
// 32 units to a context and 16 samplers to a shader: the numbers go to 31, and no one program reads more than
// 16 of them. A unit no row takes is free: none is. More come free where two textures become one, as the photon ring's light and the Sheet Marks' table did. A texture made anew is bound as it is made: the
// bloom's when the view's size changes.
//
// A texture the field's step or a line program reads is sent before the step, not in the composite pass
// alone, which a frame that is not shown skips. Whoever binds another unit to fill a texture hands the
// active unit back to `scene`, which the passes of a frame expect. A context of another canvas has units
// of its own (a film's packer, frame_pack.ts).
export const TEXTURE_UNITS = {
  // The scene: the field's trails behind the holes, light above the background (particle_renderer.ts)
  scene: 0,
  // The title's sprite, a white alpha mask (title_sprite.ts), which the composite reads
  title: 1,
  // A star system's bodies, their light and the share of a pixel they cover (system_pass.ts), which the composite reads
  systemLayer: 2,
  // The layer of lines behind the holes: the orbiting stars' traces, the lattice and the flows, drawn anew
  lines: 3,
  // A spinning hole's shadow outline (kerr_shadow.ts), the main hole's row and the second's, which the
  // composite reads, and the step and the line programs in the band behind a hole
  shadowShape: 4,
  // The light the field leaves in the photon ring, a bin a direction (field_feedback.ts)
  ringLight: 5,
  // What stands nearer the camera than the black holes, the field's trails and the lines, each a layer
  // of its own that the composite pass lays over the holes unbent
  frontScene: 6,
  frontLines: 7,
  // The traced disc's map of the equator, which the flows that lie in it are drawn into
  discMap: 8,
  // The finished frame, which the bloom and the grade read (the finish pass), on a unit of its own, and the
  // bloom's levels on one more, the mip levels of one texture, each pass reading the level its base and top are
  // set to and drawing into the next (sizeFinish in particle_renderer.ts)
  frame: 9,
  bloom: 10,
  // The light front's delay field on the sheet (light_front.ts), which the grid vertex shader reads
  flashDelay: 11,
  // The table of the flash's photons, and of the beams' and the field ring's (photon_program.ts)
  photons: 12,
  // A planet's map (planet_map.ts), with its smaller levels
  planetMap: 13,
  // The coarse grid of the camera's rays round a pair that moves or spins (drawEchoGrid in particle_renderer.ts,
  // F30), which the composite's echo reads, its sampler pointed elsewhere while the grid's pass draws into it
  echoGrid: 14,
  // The places of the field's shapes (shape_table.ts), which the step reads for what a shape holds
  shapePlaces: 15,
  // How long each image's light takes from a place to the camera along its own ray (light_time.ts), round a still
  // hole and, in a block of rows for each spin below it, round a spinning one (F45), which the step reads
  lightTime: 16,
  // The census of what a shape is to claim and of the ranks it holds, its rows' sums, and the tally of it the
  // step's claims read (field_feedback.ts)
  shapeCensus: 17,
  shapeRows: 18,
  shapeTally: 19,
  // What a hole's rays add to the straight projection of matter near it (ray_image.ts), which the step, the
  // line programs and a star system's bodies read
  rayImage: 20,
  // The means of the gas of matter in orbit, which the step's collisions and pressure read, and the census
  // they are worked out from (field_feedback.ts)
  gasMeans: 21,
  gasSums: 22,
  // The light of a galaxy or a star cluster with nothing at the centre, the field's trails over it (body_layer.ts), which the
  // composite reads in the trails' stead
  galaxy: 23,
  // No 2D texture a program reads (the array meetStars below is, bound at each of its draws): the unit textures no shader reads are made on (copyTarget in field_feedback.ts:
  // a copy the scene keeps of itself to seek to, save in scene.ts, and the small target the trails' brightest
  // light is found in, brightest in particle_renderer.ts), no 2D sampler pointed here
  make: 24,
  // The table the spares of the stars' traces and of the flows find their trails in, with the ring of traces
  // below it and Gravity Pace's paths between, words the line programs read (TABLE_GLSL in line_shaders.ts)
  lineTable: 25,
  // The light a frame's strokes lay, behind the holes and in front of them, cleared for each frame, which the
  // fade adds into the trails (particle_renderer.ts)
  fresh: 26,
  freshFront: 27,
  // The wave of the hole two leave as it left, sampled in time on the sheet's plane (merger_ring.ts), which
  // every program that reads the sheet's waves reads (SHEET_GLSL); and in its last row the
  // light the orbiting stars and the flows leave round the photon ring (ring_energy.ts), which the composite's ring reads
  mergerTable: 28,
  // The blast's light round a pair, traced when the pair's shape changes (echoTable in blast_echo.ts), which
  // the composite's echo reads
  echoTable: 29,
  // The same round a pair that moves or spins, over the dust's sheet, traced when the pair as it stood at the
  // blast or the sheet moves in the sheet's own frame (the sheet's table in blast_echo_moving.ts), which the
  // composite's echo reads
  echoSheet: 30,
  // The pair's clock as the blast's light keeps it (pair_clock.ts): the line between the two holes and their spins
  // over the light's span, the composite's laid each frame and the sheet table's with each trace, which the
  // composite's echo and the sheet table's pass read; and below them the table of Sheet Marks' lines
  // (CLOCK_MARKS_ROW, marks_program.ts), which the marks' program reads
  clockTable: 31
} as const

export type TextureUnit = keyof typeof TEXTURE_UNITS

// A unit holds a texture of each kind apart, so a cube and an array have places of their own beside the 2D texture of
// the same unit, bound once as those are. No program may read two kinds on one unit: these are the census of a
// shape's, which the field's step alone reads, never the composite or the nebula's passes
export const CUBE_UNITS = {
  // The nebula's near clouds and its far ones, each a cube of the sky (nebula_map.ts), which the composite reads
  nebulaNear: TEXTURE_UNITS.shapeCensus,
  nebulaFar: TEXTURE_UNITS.shapeRows,
  // A near star's field at its surface, with whether each line runs out, and its skin in one wavelength (sun_pass.ts),
  // which its own programs alone read: those on the lattice of its body read the tables of the bodies' rays too
  sunReach: TEXTURE_UNITS.planetMap,
  sunSkin: TEXTURE_UNITS.photons
} as const
export const VOLUME_UNITS = {
  // What the eye sees of the light of the nebula's gas at each shift (gas_light.ts), which the composite's variant of the
  // falling camera reads, and the photons' table no composite does
  gasLight: TEXTURE_UNITS.photons,
  // The turbulence a supernova's ejecta and the dust round it are cut from (supernova_pass.ts), which their marches alone read
  supernova: TEXTURE_UNITS.flashDelay,
  // The same turbulence as a close pair's gas and its neighbour's face are cut from (donor_pass.ts), which its march alone reads
  donor: TEXTURE_UNITS.lightTime,
  // The noise a near star's face is cut from (sun_pass.ts), which its own programs alone read
  sunNoise: TEXTURE_UNITS.discMap,
  // The waves an old shock's front stands in and how they bend (supernova_threads.ts), which its threads' pass alone reads
  supernovaWaves: TEXTURE_UNITS.gasMeans,
  supernovaBends: TEXTURE_UNITS.gasSums,
  // The haze between a young remnant's shocks (supernova_haze.ts), which its march alone reads
  supernovaHaze: TEXTURE_UNITS.shapePlaces,
  // The turbulence a star cluster's dust is cut from (star_cluster_pass.ts), which its own programs alone read
  clusterNoise: TEXTURE_UNITS.rayImage,
  // How the dust round a blast was stirred (blast_dust.ts), which its cloud is laid from, and the cloud, which its march reads
  dustMap: TEXTURE_UNITS.shapeCensus,
  dustCloud: TEXTURE_UNITS.shapeRows,
  dustShade: TEXTURE_UNITS.shapeTally
} as const
export const ARRAY_UNITS = {
  // How far the light of each of the nebula's stars goes, a layer to a star (nebula_map.ts), which its cubes are laid from
  nebulaReach: TEXTURE_UNITS.shapeTally,
  // The picture put on the screen smoothed or from a finer one (screen_pass.ts), the edges SMAA finds in it and the
  // shares of its pixels past them, and SMAA's two tables, which its programs alone read, and they no 2D texture
  screenPicture: TEXTURE_UNITS.lineTable,
  smaaEdges: TEXTURE_UNITS.lightTime,
  smaaWeights: TEXTURE_UNITS.gasMeans,
  smaaArea: TEXTURE_UNITS.gasSums,
  smaaSearch: TEXTURE_UNITS.shapePlaces,
  // The galaxy's gas, its disc seen from above, the dust between its middle and each place and the light of its rays
  // (galaxy_pass.ts), which its own programs alone read
  galaxyTiles: TEXTURE_UNITS.echoTable,
  galaxyMap: TEXTURE_UNITS.echoSheet,
  galaxyShade: TEXTURE_UNITS.clockTable,
  galaxyLight: TEXTURE_UNITS.echoGrid,
  // Where along each ray the galaxy's dust reaches so deep, which the programs of its stars alone read
  galaxyDusts: TEXTURE_UNITS.rayImage,
  // A pair's rays (pair_rays_pass.ts), every pixel's, which the composite reads, and every eighth one's, which their own pass
  // alone reads
  pairRays: TEXTURE_UNITS.bloom,
  pairCoarse: TEXTURE_UNITS.frontLines,
  // The light of a cluster's stars (star_cluster_pass.ts), which its own join alone reads
  clusterLight: TEXTURE_UNITS.mergerTable,
  // The pictures of the Earth a frame is drawn from (earth_pass.ts), which its own pass alone reads
  earthPictures: TEXTURE_UNITS.planetMap,
  // The light of the bodies drawn by passes of their own, beyond the centre and before it (body_layer.ts), which the
  // composite reads
  bodyLayers: TEXTURE_UNITS.fresh,
  // The maps of a supernova's knots (supernova_pass.ts), which their own program alone reads
  supernovaKnots: TEXTURE_UNITS.freshFront,
  // The depth of a star system's bodies, which its strokes and lines are tested against, and the side of the centre each is
  // on (system_pass.ts), which the program of a neutron star's beams alone reads
  systemDepth: TEXTURE_UNITS.discMap,
  systemSide: TEXTURE_UNITS.lines,
  // A near star's picture before a telescope's beam is laid over it (sun_pass.ts), which the beam's program alone reads
  sunPlate: TEXTURE_UNITS.frame,
  // Its field's lines, every second place of each in one, and the light of the strands drawn along them, which its own
  // programs alone read
  sunEven: TEXTURE_UNITS.systemLayer,
  sunOdd: TEXTURE_UNITS.ringLight,
  sunGlowing: TEXTURE_UNITS.flashDelay,
  // A neighbour star's gas as it is solved, which the programs that step it alone read, and as the pair's march reads it (donor_gas_pass.ts)
  gasSolved: TEXTURE_UNITS.title,
  gasLook: TEXTURE_UNITS.shadowShape,
  // The stars of two galaxies that meet, and the light of them (galaxies_meet_pass.ts), which its own programs alone read, bound at each draw
  meetStars: TEXTURE_UNITS.make,
  // An old shock's threads at their own size (supernova_threads.ts), which the program that lays them over alone reads
  supernovaThreads: TEXTURE_UNITS.photons
} as const

// The rows of a table that hold a number another of it holds too: none, or tsc stops here and names them. Two textures of one
// kind on one unit put each other off it: the one made first is read by its programs no more
type Twice<Table> = { [A in keyof Table]: { [B in keyof Table]: A extends B ? never : Table[A] extends Table[B] ? A : never }[keyof Table] }[keyof Table] & string
type Once<Table> = [Twice<Table>] extends [never] ? true : `a texture unit is used twice: ${Twice<Table>}`
type Holds<Check extends true> = Check
export type TextureUnitsUsedOnce = [
  Holds<Once<typeof TEXTURE_UNITS>>, Holds<Once<typeof CUBE_UNITS>>, Holds<Once<typeof VOLUME_UNITS>>, Holds<Once<typeof ARRAY_UNITS>>
]
