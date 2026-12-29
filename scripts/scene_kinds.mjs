#!/usr/bin/env node
// The modules the scene reaches, each of one kind, and the rules CLAUDE.md gives them ("The scene reads no
// store, no window and no clock", "The modules the scene reaches are laws or show"). What createScene reaches
// is src/lib/scene.ts and every module it imports, and those import, by an import that is there when the page
// runs (one of types alone is not).
//
//   node scripts/scene_kinds.mjs          the check, a line per problem; part of pnpm lint
//   node scripts/scene_kinds.mjs list     every module the scene reaches, its kind and the way the scene reaches it
//
// It holds that
// - every module the scene reaches has its kind in the lists below, and the lists name no other;
// - a law imports no module of the show and no joint, by value or by type, but for the imports of WAITING;
// - the show imports no joint;
// - none of them imports a package, a store or a component, or reads the page, its clock or the network
//   (PAGE_NAMES): what the scene needs of those it is handed (setPlanetMap, setShape, useTitle, SceneInput).
//
// A new module the scene imports gets a line here in the commit that adds it.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const lib = path.join(root, 'src', 'lib')
const ENTRY = 'scene.ts'

// The laws: what moves matter and light, and the ground it all stands on. A law knows nothing of the show
const LAWS = {
  'the ground: numbers and the sums the laws integrate with, colours, the camera, a copy of a scene and the moment it stands at, a program with its uniforms and its texture units': [
    'units.ts', 'quadrature.ts', 'random.ts', 'scene_color.ts', 'camera_pose.ts', 'start_sight.ts', 'camera_motion.ts', 'state_copy.ts', 'scene_moment.ts', 'base_speed.ts', 'gl_program.ts',
    'uniform_rows.ts', 'gl_uniforms.ts', 'texture_units.ts'
  ],
  'the bodies: a hole on the screen, the pair and its metric, the stars and what their tides leave, a star system\'s bodies as they are written, as they move and as their light leaves them, the ringing, a merger\'s ringing and its numbers, the hole it leaves by numerical relativity, what stands in the hole\'s stead': [
    'black_hole_motion.ts', 'companion.ts', 'pair_clock.ts', 'pair_sight.ts', 'pair_metric.ts', 'pair_late.ts', 'pair_rays.ts', 'orbiters.ts', 'star_system.ts', 'system_motion.ts', 'system_light.ts', 'system_lens.ts', 'ringdown.ts', 'ringdown_table.ts', 'ring_strain_table.ts', 'ring_modes.ts', 'camera_wave.ts', 'merger_fits.ts',
    'merger_ring.ts', 'remnant_fit.ts', 'last_stretch.ts', 'hole_stead.ts', 'star_surface.ts', 'pulsar_beam.ts', 'magnetosphere.ts', 'tidal_debris.ts'
  ],
  'spin': ['kerr_trace.ts', 'kerr_shadow.ts', 'kerr_glsl.ts', 'kerr_orbit.ts'],
  'matter: the field as it is born, its newborn\'s past carried by their fall or placed in the stream\'s state, and the step\'s numbers, the flows, the blast': [
    'particle_simulation.ts', 'newborn_fall.ts', 'newborn_swirl.ts', 'orbit_age.ts', 'flows.ts', 'blast.ts'
  ],
  'a supernova drawn as it is: the blast\'s numbers from the star to the old remnant, the maps and passes that draw it, the shell of dust its flash lights, its part of the composite; built (gl_program.ts) and sent (gl_uniforms.ts) from the ground': [
    'supernova.ts', 'supernova_glsl.ts', 'supernova_knots.ts', 'supernova_threads.ts', 'supernova_haze.ts', 'supernova_pass.ts', 'blast_dust.ts'
  ],
  'a neighbour star that feeds what it goes round: how large its lobe lets it be, the pair\'s numbers, the pass that draws the star, its stream and its disc': [
    'donor.ts', 'donor_gas.ts', 'donor_gas_glsl.ts', 'donor_gas_pass.ts', 'donor_glsl.ts', 'donor_pass.ts'
  ],
  'a star seen near: its magnetic field in closed form, its turn, and when its white corona shows': ['sun.ts'],
  'the real Earth, a row of the list: its size and pull, how its camera flies and where the sun stands, and the pass that lays the pictures handed to it into the layers a supernova\'s are read from, with the list\'s light on them and its air\'s colours on the list, built and sent from the ground': ['earth.ts', 'earth_pass.ts', 'earth_light.ts', 'air_edge.ts', 'air_light.ts'],
  'the step: its runner and its variants by the laws a scene runs, its numbers, a particle\'s record and chance, its laws and Kerr\'s, its loops, the gas, its light': [
    'field_feedback.ts', 'step_gates.ts', 'field_laws.ts',
    'step_numbers.ts', 'step_record.ts', 'step_chance.ts', 'step_laws.ts', 'step_bounds.ts', 'step_bodies.ts', 'step_expansion.ts', 'step_kerr.ts', 'step_kerr_grown.ts', 'step_pair.ts', 'step_pair_kerr.ts', 'step_pair_growth.ts', 'step_pair_boost.ts', 'step_pair_whirl.ts', 'step_stream.ts', 'step_space.ts', 'step_space_clock.ts', 'step_space_whirl.ts', 'step_space_past.ts', 'step_space_carry.ts', 'step_space_pair.ts', 'step_sheet.ts',
    'step_gas.ts', 'step_blast.ts', 'step_system.ts', 'step_system_rows.ts', 'step_birth.ts', 'step_light.ts', 'step_space_light.ts', 'step_ring.ts'
  ],
  'the picture of matter: a particle\'s stroke, the lines': ['step_picture.ts', 'step_mcvittie.ts', 'step_past.ts', 'step_retarded.ts', 'step_disc.ts', 'step_ball.ts', 'step_seen.ts', 'step_stroke.ts', 'stroke_shaders.ts', 'line_shaders.ts'],
  'light: one shift of light, the lens, the disc, the ring, a black body, what the list\'s stars lay on a world, a blast\'s echo': [
    'world_light.ts', 'shift_light.ts', 'black_body.ts', 'lens_trace.ts', 'falling_camera.ts', 'falling_spin.ts', 'fall_light.ts', 'gas_light.ts', 'blast_echo.ts', 'pair_light_field.ts', 'blast_echo_moving.ts', 'ray_image.ts', 'light_time.ts', 'disc_trace.ts', 'disc_kerr.ts', 'disc_heat.ts', 'disc_glsl.ts', 'ring_energy.ts', 'behind_glsl.ts', 'composite_lens.ts', 'lens_shape.ts', 'hole_lens.ts', 'free_lens.ts', 'composite_seen.ts', 'pair_rays_glsl.ts', 'pair_rays_pass.ts',
    'composite_bodies.ts'
  ],
  'space and light on the sheet': [
    'space_grid.ts', 'sheet_kerr.ts', 'sheet_light.ts', 'space_lattice.ts', 'light_front.ts', 'photons.ts', 'beams.ts', 'field_ring.ts',
    'sheet_marks.ts', 'sheet_glsl.ts', 'grid_shaders.ts', 'composite_grid.ts'
  ],
  'the sheet\'s two programs, the photons\' and the marks\', each built (gl_program.ts) and sent (gl_uniforms.ts) from the ground, its GLSL the stroke\'s and the sheet\'s': [
    'photon_program.ts', 'marks_program.ts'
  ],
  'how a planet that wears a map is turned, and the sun of its own': ['planet_turn.ts'],
  'the universe\'s clock: how far light has come, the age and the stars made by then': ['cosmic_clock.ts'],
  'a nebula: its turbulent gas, its dust and the stars that light both, and the maps of the sky they are laid into, built (gl_program.ts) and sent (gl_uniforms.ts) from the ground': ['nebula.ts', 'nebula_map.ts'],
  'a spiral galaxy: its stars, gas and dust in closed form, their light along a ray, the dust between its middle and each place, and the layer they are drawn into, built and sent from the ground': ['galaxy.ts', 'galaxy_crowd.ts', 'galaxy_shaders.ts', 'galaxy_pass.ts'],
  'a star cluster: where its stars stand, what each is, how it is exposed': ['star_cluster.ts'],
  'two galaxies that meet: the way of the two by their halos and their friction, and the pull a star flies in': ['galaxies_meet.ts'],
  'the layers the bodies drawn by passes of their own hand the composite, its part that lays them, and what stands at the centre: the ball that hides matter and the plane that parts it': ['body_layer.ts', 'composite_layers.ts', 'centre.ts'],
  'the state in numbers: the world, the pair, the stars and the field, measured, and what its lengths and times are in life': ['scene_measure.ts', 'life_size.ts']
}

// The show: what a film puts on the frame beside the physics. It may read the laws
const SHOW = {
  'the shape the field gathers into, the library of its places, its numbers and its census, handed to the step\'s runner as what the step may claim': ['shape_spec.ts', 'step_shape.ts', 'step_claim.ts', 'shape_census.ts', 'shape_library.ts'],
  'a second camera on the matter: the window it is seen in, and how its numbers are brought to the first\'s': ['second_view.ts'],
  'the title, its layout in a frame, and the blast\'s light on it': ['title_sprite.ts', 'title_life.ts', 'composite_show.ts'],
  'the sky': ['composite_sky.ts'],
  'a star cluster as the sky\'s telescope shows it: its stars, the dust they light and the glow of the rest, drawn into the bodies\' layer': ['star_cluster_shaders.ts', 'star_cluster_pass.ts'],
  'two galaxies that meet, their stars stepped on the card and drawn into the bodies\' layer': ['galaxies_meet_shaders.ts', 'galaxies_meet_pass.ts'],
  'the particles\' trails without the camera\'s own motion in them, drawn anew while it moves': ['steady_shaders.ts', 'steady_trails.ts'],
  'a star system\'s bodies as they are drawn: their faces, the passes that draw them and lay the strokes and the lines under their depth, their part of the composite': ['system_shaders.ts', 'donor_ground.ts', 'neutron_shaders.ts', 'planet_shaders.ts', 'system_pass.ts'],
  'a near star of the list as it is drawn: its face, the gas on its field\'s lines and the passes that draw both': ['sun_glsl.ts', 'sun_corona.ts', 'sun_pass.ts'],
  'the film look: the shake, the letterbox, the bloom and the grade a frame lays, and their passes': ['film_look.ts', 'grade.ts', 'composite_film.ts', 'finish_shaders.ts'],
  'the finished picture put on the screen: a finer one brought down, its steps smoothed (SMAA)': ['screen_shaders.ts', 'screen_pass.ts']
}

// The joints: the modules that put laws and show together, each with what it joins, and holding neither a law
// nor a show of its own: what is a law or the show stands in a module of its kind, which a joint calls or joins
const JOINTS = {
  'scene.ts': 'a frame\'s numbers for both, in the stages of advance, each of which hands its numbers to the laws\' modules and the show\'s (layClocks to stepFrameClock, layLens to layLensTrace and layWhiteHole, layLook to layTitle) and works none out itself',
  'particle_renderer.ts': 'draws both, and hands the step\'s runner (field_feedback.ts) the step\'s text and a shape\'s census (shape_census.ts)',
  'bodies.ts': 'the bodies drawn by passes of their own, laws and show, a row each, for the renderer to walk',
  'scene_programs.ts': 'which programs a scene\'s settings ask for: each law\'s and each part of the show\'s, asked of its own module',
  'composite_shader.ts': 'the composite pass: its parts, laws and show, round main',
  'field_step.ts': 'the step\'s main and the join of its parts: the laws beside the shape and the stroke'
}

// A law's import the rules refuse, let through until the cut that ends it, which deletes its line here
const WAITING = []

// What a frame is handed, read by its type alone: the settings, and who paints the Earth, by its laws (globe_*.ts), on a canvas of its own
const INPUT_TYPES = ['simulation_presets.ts', 'state_file.ts', 'earth_painter.ts', '../store/particle_store.ts']

// The names a module the scene reaches does not read: the page, its clock, the network
const PAGE_NAMES = new Set([
  'document', 'window', 'globalThis', 'self', 'navigator', 'localStorage', 'sessionStorage',
  'Date', 'performance', 'requestAnimationFrame', 'setTimeout', 'setInterval', 'fetch'
])

const slash = file => file.replaceAll(path.sep, '/')
const nameOf = file => slash(path.relative(lib, file))
const shown = name => slash(path.relative(root, path.join(lib, name)))

function resolve (from, spec) {
  const base = spec.startsWith('@/') ? path.join(root, 'src', spec.slice(2)) : path.resolve(path.dirname(from), spec)
  for (const tail of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) {
    const file = base + tail
    if (fs.existsSync(file) && fs.statSync(file).isFile()) return file
  }
  return null
}

const allTypes = elements => elements.length > 0 && elements.every(element => element.isTypeOnly)

// Whether an identifier is read as a value of its own: not a property's or a declaration's name, not a type
function standsAlone (node) {
  const parent = node.parent
  if (ts.isPropertyAccessExpression(parent)) return parent.expression === node
  if (ts.isQualifiedName(parent) || ts.isTypeReferenceNode(parent) || ts.isExpressionWithTypeArguments(parent) || ts.isTypeQueryNode(parent)) return false
  if (ts.isImportSpecifier(parent) || ts.isExportSpecifier(parent) || ts.isImportClause(parent) || ts.isNamespaceImport(parent)) return false
  if (ts.isBindingElement(parent)) return parent.initializer === node
  if (ts.isPropertyAssignment(parent)) return parent.initializer === node
  if ('name' in parent && parent.name === node) return ts.isShorthandPropertyAssignment(parent)
  return true
}

// A module's imports (where each leads, whether it is of types alone, its line) and the page's names it reads
function readModule (file) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true)
  const lineOf = node => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1
  const imports = []
  const reads = []
  const visit = node => {
    let spec = null
    let typeOnly = false
    if (ts.isImportDeclaration(node)) {
      spec = node.moduleSpecifier.text
      const clause = node.importClause
      typeOnly = clause !== undefined && (clause.isTypeOnly ||
        (clause.name === undefined && clause.namedBindings !== undefined && ts.isNamedImports(clause.namedBindings) && allTypes(clause.namedBindings.elements)))
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
      spec = node.moduleSpecifier.text
      typeOnly = node.isTypeOnly || (node.exportClause !== undefined && ts.isNamedExports(node.exportClause) && allTypes(node.exportClause.elements))
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments.length === 1 && ts.isStringLiteralLike(node.arguments[0])) {
      spec = node.arguments[0].text
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteralLike(node.argument.literal)) {
      spec = node.argument.literal.text
      typeOnly = true
    }
    if (spec !== null) {
      const local = spec.startsWith('.') || spec.startsWith('@/')
      const to = local ? resolve(file, spec) : null
      imports.push({ spec, typeOnly, line: lineOf(node), to: to ? nameOf(to) : null, file: to, local })
    }
    if (ts.isIdentifier(node) && PAGE_NAMES.has(node.text) && standsAlone(node)) reads.push({ name: node.text, line: lineOf(node) })
    ts.forEachChild(node, visit)
  }
  visit(source)
  return { imports, reads }
}

// Every module the scene reaches, with the module that led to it
function reach () {
  const modules = new Map()
  const walk = (file, via) => {
    const name = nameOf(file)
    if (modules.has(name)) return
    const module = { name, via, ...readModule(file) }
    modules.set(name, module)
    for (const one of module.imports) if (one.file && !one.typeOnly) walk(one.file, name)
  }
  walk(path.join(lib, ENTRY), null)
  return modules
}

function wayTo (modules, name) {
  const way = []
  for (let at = name; at !== null && at !== undefined; at = modules.get(at)?.via) way.unshift(at)
  return way.join(' > ')
}

function check () {
  const problems = []
  const kinds = new Map()
  const enter = (name, kind) => {
    if (kinds.has(name)) problems.push(`${shown(name)} is listed twice, as ${kinds.get(name)} and as ${kind}: a module has one kind`)
    kinds.set(name, kind)
  }
  for (const names of Object.values(LAWS)) for (const name of names) enter(name, 'a law')
  for (const names of Object.values(SHOW)) for (const name of names) enter(name, 'show')
  for (const name of Object.keys(JOINTS)) enter(name, 'a joint')

  const modules = reach()
  for (const module of modules.values()) {
    if (!kinds.has(module.name)) {
      problems.push(`${shown(module.name)} has no kind and the scene reaches it (${wayTo(modules, module.name)}): enter it in scripts/scene_kinds.mjs as a law or as show`)
    }
    for (const read of module.reads) {
      problems.push(`${shown(module.name)}:${read.line} reads \`${read.name}\`, and the scene reaches it (${wayTo(modules, module.name)}): the scene reads no page, clock or network; whoever makes the scene hands it what it needs`)
    }
    for (const one of module.imports) {
      const where = `${shown(module.name)}:${one.line}`
      if (!one.local) {
        if (!one.typeOnly) problems.push(`${where} imports the package "${one.spec}", and the scene reaches it: the scene stands on its own modules`)
      } else if (one.to === null) {
        problems.push(`${where} imports "${one.spec}", which is no file`)
      } else if (one.to.startsWith('../') && !one.typeOnly) {
        problems.push(`${where} imports ${shown(one.to)}, and the scene reaches it: the scene reads no store and no component`)
      } else if (!kinds.has(one.to) && one.typeOnly && !INPUT_TYPES.includes(one.to)) {
        problems.push(`${where} reads a type of ${shown(one.to)}, which has no kind: enter it in scripts/scene_kinds.mjs, or among INPUT_TYPES if it is what a frame is handed`)
      }
    }
  }
  for (const name of kinds.keys()) {
    if (!modules.has(name)) problems.push(`${shown(name)} is listed as ${kinds.get(name)} and the scene does not reach it: delete its line in scripts/scene_kinds.mjs`)
  }

  // A law imports no show and no joint; the show imports no joint
  const waited = new Set()
  for (const module of modules.values()) {
    const kind = kinds.get(module.name)
    if (kind !== 'a law' && kind !== 'show') continue
    const refused = new Set()
    for (const one of module.imports) {
      const other = one.to === null ? undefined : kinds.get(one.to)
      if (other !== 'a joint' && !(kind === 'a law' && other === 'show')) continue
      const waiting = WAITING.find(([from, to]) => from === module.name && to === one.to)
      if (waiting) {
        waited.add(waiting)
        continue
      }
      if (refused.has(one.to)) continue
      refused.add(one.to)
      problems.push(kind === 'a law'
        ? `${shown(module.name)}:${one.line}, a law, imports ${shown(one.to)}, ${other === 'show' ? 'of the show' : 'a joint of laws and show'}: a law's module imports no show's`
        : `${shown(module.name)}:${one.line}, of the show, imports ${shown(one.to)}, a joint of laws and show: the show imports the laws it reads, not what joins them`)
    }
  }
  for (const waiting of WAITING) {
    if (!waited.has(waiting)) problems.push(`${shown(waiting[0])} no longer imports ${shown(waiting[1])} against the rules: delete its line of WAITING in scripts/scene_kinds.mjs`)
  }
  return { problems, modules, kinds }
}

const { problems, modules, kinds } = check()
if (process.argv[2] === 'list') {
  const width = Math.max(...[...modules.keys()].map(name => name.length))
  for (const kind of ['a law', 'show', 'a joint']) {
    for (const module of modules.values()) {
      if ((kinds.get(module.name) ?? 'no kind') === kind) console.log(`${kind.padEnd(8)}${module.name.padEnd(width + 2)}${wayTo(modules, module.name)}`)
    }
  }
  for (const module of modules.values()) if (!kinds.has(module.name)) console.log(`${'no kind'.padEnd(8)}${module.name.padEnd(width + 2)}${wayTo(modules, module.name)}`)
}
for (const problem of problems) console.log(problem)
const count = kind => [...modules.keys()].filter(name => kinds.get(name) === kind).length
console.log(`scene kinds: the scene reaches ${modules.size} modules (${count('a law')} laws, ${count('show')} of the show, ${count('a joint')} joints), ` +
  (problems.length === 0
    ? `no law imports the show and none reads the page; ${WAITING.length} import${WAITING.length === 1 ? '' : 's'} wait${WAITING.length === 1 ? 's' : ''} for a cut`
    : `${problems.length} problem${problems.length === 1 ? '' : 's'}`))
if (problems.length > 0) process.exitCode = 1
