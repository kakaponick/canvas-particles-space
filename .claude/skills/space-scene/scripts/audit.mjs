#!/usr/bin/env node
// Proves that an agent can reach every knob of the scene, that each spec says what its number is (its
// unit, nature's value where its hint speaks of one, a gate of settings that exist, the category of its
// row) and describe gives it in parts of a size an agent can read, that every preset stands on the sliders'
// grids and Nature at every real value, that the map in references/knobs.md names each knob, that a fractal
// film reaches every target, palette and value it has, that every film of films/ still plans, and that a
// value the guides give beside a key is one its slider takes, and its default, nature's value or its end
// where the words call it that. Run it from anywhere inside the repository after a setting, a preset, a key
// of the film format, a word of a script, or anything of a fractal film is added, renamed or removed, after a
// default or a slider's end moves, and after a guide's text changes:
//
//   node .claude/skills/space-scene/scripts/audit.mjs          the checks, a line per failure
//   node .claude/skills/space-scene/scripts/audit.mjs --keys   also prints every key by kind
//   node .claude/skills/space-scene/scripts/audit.mjs --nature also prints where the Nature preset leaves
//                                                              Default, and the stand-ins (real 'none')
//                                                              whose default still draws in it
//
// It bundles the registries the panels are built from (esbuild ships with vite) and checks them in Node,
// so it needs no browser and no build: a few seconds.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))

function findRoot () {
  for (const start of [process.cwd(), here]) {
    for (let dir = start; ; dir = path.dirname(dir)) {
      if (fs.existsSync(path.join(dir, 'src', 'lib', 'agent_values.ts'))) return dir
      if (dir === path.dirname(dir)) break
    }
  }
  throw new Error('Run this inside the canvas-particles-space repository')
}

const root = findRoot()

// The skill's reference files, in references/ and its folders (the knobs map's panes), as references/<path>
const skillReferences = skillDir => fs.readdirSync(path.join(skillDir, 'references'), { recursive: true })
  .map(file => String(file).replaceAll(path.sep, '/')).filter(file => file.endsWith('.md')).sort().map(file => `references/${file}`)
const source = file => JSON.stringify(path.join(root, 'src', file).replaceAll(path.sep, '/'))

// What the page itself is built from, gathered into one module
const ENTRY = `
export { SLIDERS, TOGGLES, COLORS, SHAPES, TEXTS, SETTING_KEYS, FILMED_KEYS, DEVICE_KEYS, ALL_SETTING_KEYS, parseSettings } from ${source('lib/agent_values.ts')}
export { SIMULATION_SHAPE_DESCRIPTIONS, SIMULATION_TEXT_DESCRIPTIONS } from ${source('lib/setting_descriptions.ts')}
export { SETTING_UNITS, SETTINGS_CATEGORY_IDS, PLAIN_SETTING_CATEGORIES, PLAIN_SETTING_GATES, PLAIN_SETTING_NAMES, CURSOR_SETTING_KEYS, readGate } from ${source('lib/simulation_specs.ts')}
export { describeSettings, DESCRIBE_FIELDS } from ${source('lib/describe_settings.ts')}
export { FLOW_KEYS } from ${source('lib/flows.ts')}
export { TITLE_FONTS } from ${source('lib/title_sprite.ts')}
export { TITLE_DRAWN_KEYS } from ${source('lib/title_life.ts')}
export { planFilm, applyTracks, trackValue, filmPictures, CALM_LIGHT_KEYS, CALM_REFUSED_KEYS, MAX_DURATION, FILM_SIZES, CAPTION_PLACES, SCENE_READINGS, CAPTION_FONTS, CAPTION_REVEALS, CAPTION_ALIGNS, CAPTION_EMPHASES, CAPTION_KEYS, SUBTITLE_KEYS, FILM_GUIDE, GRAPHIC_KINDS, GRAPHIC_KEYS, GRAPHIC_COMMON, BODY_REFUSED } from ${source('lib/film.ts')}
export { PLATFORMS, PLATFORM_NAMES, freeMiddle } from ${source('lib/platform_zones.ts')}
export { writeFilm, SCRIPT_WORDS, SCRIPT_GUIDE, writeFractal, FRACTAL_SCRIPT_WORDS, FRACTAL_SCRIPT_GUIDE } from ${source('lib/film_script.ts')}
export { planFractal, fractalView, FRACTAL_GUIDE, FRACTAL_KEYS, FRACTAL_TRACK_KEYS, FRACTAL_NUMBERS, FRACTAL_CAPTION_PLACES, FRACTAL_HEAD_KEYS } from ${source('lib/fractal.ts')}
export { FRACTAL_TARGETS, FRACTAL_PALETTES } from ${source('lib/fractal_catalog.ts')}
export { planReel, isReel, REEL_GUIDE, REEL_KEYS, CLIP_KEYS, CLIP_KINDS, TRANSITION_KEYS, REEL_TRANSITIONS, MAX_REEL_CLIPS } from ${source('lib/reel.ts')}
export { GUIDE_FIRST, GUIDE_FIRST_FILM, GUIDE_TOPICS, filmGuide } from ${source('lib/film_guide.ts')}
export { useParticleStore } from ${source('store/particle_store.ts')}
export { BUILT_IN_PRESETS, DEFAULT_PRESET, NATURE_PRESET, SCHWARZSCHILD_PRESET, KERR_PRESET } from ${source('store/preset_store.ts')}
export { inertIn, needsOf } from ${source('lib/setting_gates.ts')}
export { SIMULATION_SETTING_DESCRIPTIONS, SIMULATION_COLOR_DESCRIPTIONS, SIMULATION_SWITCH_DESCRIPTIONS } from ${source('lib/setting_descriptions.ts')}
`

async function loadRegistries () {
  const fromRoot = createRequire(path.join(root, 'package.json'))
  const esbuild = createRequire(fromRoot.resolve('vite'))('esbuild')
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'space-audit-')), 'registries.mjs')
  try {
    await esbuild.build({
      stdin: { contents: ENTRY, resolveDir: root, loader: 'ts' },
      bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent'
    })
    return await import(pathToFileURL(out).href)
  } finally {
    fs.rmSync(path.dirname(out), { recursive: true, force: true })
  }
}

// The sentences of a plan's notes, for a line of the audit
const sentences = notes => notes.map(note => note.message).join('; ')

const problems = []
const problem = text => problems.push(text)
const attempt = (what, work) => {
  try {
    return work()
  } catch (error) {
    problem(`${what}: ${error.message}`)
    return undefined
  }
}

const registries = await loadRegistries()
const {
  CURSOR_SETTING_KEYS,
  SLIDERS, TOGGLES, COLORS, SHAPES, TEXTS, SIMULATION_SHAPE_DESCRIPTIONS, SIMULATION_TEXT_DESCRIPTIONS, SETTING_KEYS, FILMED_KEYS, DEVICE_KEYS, ALL_SETTING_KEYS, parseSettings,
  TITLE_FONTS, TITLE_DRAWN_KEYS, planFilm, FILM_SIZES, CAPTION_PLACES, SCENE_READINGS, CALM_REFUSED_KEYS,
  CAPTION_FONTS, CAPTION_REVEALS, CAPTION_ALIGNS, FILM_GUIDE, GRAPHIC_KINDS, GRAPHIC_KEYS, GRAPHIC_COMMON, BODY_REFUSED,
  useParticleStore, BUILT_IN_PRESETS, DEFAULT_PRESET, NATURE_PRESET, SCHWARZSCHILD_PRESET, KERR_PRESET, writeFilm, SCRIPT_WORDS, SCRIPT_GUIDE,
  writeFractal, FRACTAL_SCRIPT_WORDS, FRACTAL_SCRIPT_GUIDE, planFractal, fractalView, FRACTAL_GUIDE, FRACTAL_KEYS, FRACTAL_TRACK_KEYS,
  FRACTAL_NUMBERS, FRACTAL_CAPTION_PLACES, FRACTAL_HEAD_KEYS, FRACTAL_TARGETS, FRACTAL_PALETTES,
  planReel, isReel, REEL_GUIDE, REEL_KEYS, CLIP_KEYS, CLIP_KINDS, TRANSITION_KEYS, REEL_TRANSITIONS, MAX_REEL_CLIPS,
  trackValue, CALM_LIGHT_KEYS, MAX_DURATION, CAPTION_EMPHASES, CAPTION_KEYS, SUBTITLE_KEYS, PLATFORMS, PLATFORM_NAMES,
  GUIDE_FIRST, GUIDE_FIRST_FILM, GUIDE_TOPICS, filmGuide, freeMiddle, SETTING_UNITS, SETTINGS_CATEGORY_IDS, PLAIN_SETTING_CATEGORIES, readGate, describeSettings, DESCRIBE_FIELDS, FLOW_KEYS
} = registries

const state = useParticleStore.getState()
const defaults = DEFAULT_PRESET.settings
const sliderKeys = Object.keys(SLIDERS)
const switchKeys = Object.keys(TOGGLES)
const settingColorKeys = Object.keys(COLORS)
const shapeKeys = Object.keys(SHAPES)
const textKeys = Object.keys(TEXTS)
// A choice is a slider over its options: set by its number or by its option's name
const choiceKeys = sliderKeys.filter(key => SLIDERS[key].options)
const otherKeys = ALL_SETTING_KEYS.filter(key => !(key in SLIDERS) && !(key in TOGGLES) && !(key in COLORS) && !(key in SHAPES) && !(key in TEXTS))
// What the page keeps about itself rather than about the scene; window.space reaches it by pause(),
// play() and readout()
const RUNTIME = ['isPaused', 'measuredFps', 'openingOver']

// 1. Nothing in the store is out of reach: every value it holds is a setting the API takes or runtime state
for (const [key, value] of Object.entries(state)) {
  if (typeof value === 'function' || RUNTIME.includes(key)) continue
  if (!ALL_SETTING_KEYS.includes(key)) problem(`store value "${key}" is in no list the agent API takes (SIMULATION_SETTING_KEYS or DEVICE_KEYS)`)
}
for (const key of sliderKeys) {
  if (!ALL_SETTING_KEYS.includes(key)) problem(`slider "${key}" has a spec but is not in SIMULATION_SETTING_KEYS, so set() refuses it`)
}
// A colour setting is a '#rrggbb' in the store with a spec
const HEX = /^#[0-9a-f]{6}$/
for (const key of settingColorKeys) {
  if (!SETTING_KEYS.includes(key)) problem(`colour "${key}" has a spec but is not in SIMULATION_SETTING_KEYS, so set() refuses it`)
  if (!HEX.test(String(state[key]))) problem(`colour "${key}": its default ${JSON.stringify(state[key])} is not '#rrggbb' in lower case`)
}
for (const [key, value] of Object.entries(state)) {
  if (typeof value === 'string' && !(key in COLORS) && !(key in SHAPES) && !(key in TEXTS)) problem(`store value "${key}" is a string with no spec in SIMULATION_COLOR_SPECS, SIMULATION_SHAPE_SPECS or SIMULATION_TEXT_SPECS`)
}
// Words (the title's) are text in the store with a spec and a description, kept as written up to their length
for (const key of textKeys) {
  if (!SETTING_KEYS.includes(key)) problem(`text "${key}" has a spec but is not in SIMULATION_SETTING_KEYS, so set() refuses it`)
  if (typeof state[key] !== 'string') problem(`text "${key}": its default ${JSON.stringify(state[key])} is no text`)
  if (!SIMULATION_TEXT_DESCRIPTIONS[key]) problem(`text "${key}" has no description in SIMULATION_TEXT_DESCRIPTIONS, so describe says nothing of it`)
  for (const value of ['ТЫ', 'TWO\nLINES', '']) {
    const parsed = attempt(`set({ ${key}: ${JSON.stringify(value)} })`, () => parseSettings({ [key]: value }, ALL_SETTING_KEYS))
    if (parsed && parsed.next[key] !== value) problem(`set({ ${key}: ${JSON.stringify(value)} }) keeps ${JSON.stringify(parsed.next[key])}`)
  }
  for (const value of [3, null, 'x'.repeat(TEXTS[key].maxLength + 1)]) {
    try {
      parseSettings({ [key]: value }, ALL_SETTING_KEYS)
      problem(`set({ ${key}: ${JSON.stringify(value).slice(0, 20)} }) is taken, and is no text the setting holds`)
    } catch {
      // Refused, as it should be
    }
  }
}
// A choice counts its options from 0 in whole steps, and is set by an option's name as by its number
for (const key of choiceKeys) {
  const { min, max, step, options } = SLIDERS[key]
  if (min !== 0 || step !== 1 || max !== options.length - 1) problem(`choice "${key}": its slider runs ${min}..${max} by ${step}, not 0..${options.length - 1} by 1 over its ${options.length} options`)
  for (const [index, name] of options.entries()) {
    const parsed = attempt(`set({ ${key}: ${JSON.stringify(name)} })`, () => parseSettings({ [key]: name }, ALL_SETTING_KEYS))
    if (parsed && parsed.next[key] !== index) problem(`set({ ${key}: ${JSON.stringify(name)} }) keeps ${JSON.stringify(parsed.next[key])}, not ${index}`)
  }
  try {
    parseSettings({ [key]: 'no such option' }, ALL_SETTING_KEYS)
    problem(`set({ ${key}: "no such option" }) is taken`)
  } catch {
    // Refused, as it should be
  }
}
// A shape of the field is text in the store with a spec and a description, its default the field
for (const key of shapeKeys) {
  if (!SETTING_KEYS.includes(key)) problem(`shape "${key}" has a spec but is not in SIMULATION_SETTING_KEYS, so set() refuses it`)
  if (typeof state[key] !== 'string') problem(`shape "${key}": its default ${JSON.stringify(state[key])} is no text`)
  if (!SIMULATION_SHAPE_DESCRIPTIONS[key]) problem(`shape "${key}" has no description in SIMULATION_SHAPE_DESCRIPTIONS, so describe says nothing of it`)
  for (const value of ['ТЫ', 'text:path:', 'path:M0 0 L10 0 L5 9 Z', 'image:shapes/x.svg', '']) {
    const parsed = attempt(`set({ ${key}: ${JSON.stringify(value)} })`, () => parseSettings({ [key]: value }, ALL_SETTING_KEYS))
    if (parsed && parsed.next[key] !== value) problem(`set({ ${key}: ${JSON.stringify(value)} }) keeps ${JSON.stringify(parsed.next[key])}`)
  }
  for (const value of [3, null, 'path:', 'path:circle', 'image:']) {
    try {
      parseSettings({ [key]: value }, ALL_SETTING_KEYS)
      problem(`set({ ${key}: ${JSON.stringify(value)} }) is taken, and is no shape`)
    } catch {
      // Refused, as it should be
    }
  }
  // Words that are only spaces are the field, and kept as it is
  for (const value of ['   ', 'text:', 'text: ']) {
    const parsed = attempt(`set({ ${key}: ${JSON.stringify(value)} })`, () => parseSettings({ [key]: value }, ALL_SETTING_KEYS))
    if (parsed && parsed.next[key] !== '') problem(`set({ ${key}: ${JSON.stringify(value)} }) keeps ${JSON.stringify(parsed.next[key])}, not the field ''`)
  }
}
// Each shape has its row in the Settings panel
const settingsBody = fs.readFileSync(path.join(root, 'src', 'components', 'settings_body.tsx'), 'utf8')
for (const key of shapeKeys) {
  if (!settingsBody.includes(`<SettingShape field="${key}"`)) problem(`shape "${key}" has no <SettingShape field="${key}" /> row in settings_body.tsx, so the panel cannot set it`)
}
for (const key of textKeys) {
  if (!settingsBody.includes(`<SettingText field="${key}"`)) problem(`text "${key}" has no <SettingText field="${key}" /> row in settings_body.tsx, so the panel cannot set it`)
}
// Every slider and colour has its row too: a knob the panel cannot reach is one the viewer cannot try. A
// flow's rows are built from its letter, so its keys are not spelled in the panel's files
const panelSource = fs.readdirSync(path.join(root, 'src', 'components'), { recursive: true }).filter(file => /\.tsx$/.test(file))
  .map(file => fs.readFileSync(path.join(root, 'src', 'components', file), 'utf8')).join('\n')
for (const key of [...sliderKeys.filter(key => SETTING_KEYS.includes(key)), ...settingColorKeys]) {
  if (!/^flow[ABC]/.test(key) && !new RegExp(`["'\`]${key}["'\`]`).test(panelSource)) problem(`"${key}" has no row in the Settings panel (src/components), so the viewer cannot set it`)
}
// The panel keeps its order (CLAUDE.md, UX, "A setting sits with the thing it changes"): every category of
// the rail has its section and every section its category, and no group, and no run of rows that opens a
// category or its Fine Tuning, holds more than nine rows. Read from the file's own markup, which is one tag
// to a line
const categoryIds = [...fs.readFileSync(path.join(root, 'src', 'lib', 'settings_categories.ts'), 'utf8').matchAll(/\bid: '([\w-]+)'/g)].map(match => match[1])
for (const id of categoryIds) {
  if (!settingsBody.includes(`id="${id}"`)) problem(`the category "${id}" of settings_categories.ts has no section in settings_body.tsx, so its tab opens an empty pane`)
}
for (const [, id] of settingsBody.matchAll(/<SettingsSection\s+id="([\w-]+)"/g)) {
  if (!categoryIds.includes(id)) problem(`settings_body.tsx has a section "${id}" that settings_categories.ts does not list, so the rail has no tab for it`)
}
// What a category or a group says of its state is one line of the pane, which holds 35 characters of it
const MOST_NOTE = 35
const categoriesText = fs.readFileSync(path.join(root, 'src', 'lib', 'settings_categories.ts'), 'utf8')
for (const [, note] of [...categoriesText.matchAll(/\boff: '([^']*)'/g), ...settingsBody.matchAll(/data-settings-note=""[^>]*>([^<{]+)</g)]) {
  if (note.length > MOST_NOTE) problem(`the Settings note "${note}" is ${note.length} characters, more than the ${MOST_NOTE} a line of the pane holds`)
}
const MOST_ROWS = 9
{
  const open = []
  let section = ''
  const close = () => {
    const run = open.pop()
    if (run && run.rows > MOST_ROWS) problem(`the Settings panel's ${[section, ...open.map(entry => entry.name), run.name].filter(Boolean).join(' › ')} holds ${run.rows} rows in one run, more than the ${MOST_ROWS} a group reads at a glance: split it by what its rows do`)
  }
  for (const line of settingsBody.slice(settingsBody.indexOf('function SettingsBody')).split(/\r?\n/)) {
    const opened = line.match(/^\s*<(\w+Section)\b(?:\s+id="([\w-]+)")?/)
    const group = line.match(/^\s*<(SettingsGroup)\b(?:[^>]*?\blabel=(?:"([^"]+)"|\{`([^`]+)`\}))?/)
    if (opened) {
      section = opened[2] ?? opened[1]
      open.push({ name: '', rows: 0 })
    } else if (/^\s*<SettingsFine>/.test(line)) open.push({ name: 'Fine Tuning', rows: 0 })
    else if (group) open.push({ name: group[2] ?? group[3] ?? 'a group', rows: 0 })
    else if (/^\s*<\/(\w+Section|SettingsFine|SettingsGroup)>/.test(line)) close()
    else if (/^\s*<(Setting(Slider|Color|Shape|Text|Switch)|SettingsBlock|\w+Row|\w+Control)\b/.test(line) && open.length) open[open.length - 1].rows++
  }
}
// The film server and the film mode find the pictures a film's shapes name by their paths, as its graphics'
const pictured = attempt('a film whose shapes name pictures', () => planFilm({
  duration: 2, settings: { shapeA: 'image:pictures/a.svg' }, tracks: { shapeB: [[0, ''], [1, 'image:pictures/b.png']] }
}))
if (pictured) {
  const named = registries.filmPictures(pictured)
  for (const src of ['pictures/a.svg', 'pictures/b.png']) {
    if (!named.includes(src)) problem(`filmPictures (film.check's pictures) leaves out ${src}, a picture a shape names, so the film server and the film mode would not hand it over`)
  }
}
// space_describe tells every key of every group describe() gives (mcp/describe_text.mjs)
const { describeText, FILMLESS: filmless } = await import(pathToFileURL(path.join(root, 'mcp', 'describe_text.mjs')).href)
// What a film has none of is left out there: the settings of a device, the cursor's switches and what they alone open
for (const key of [...DEVICE_KEYS, ...CURSOR_SETTING_KEYS, ...sliderKeys.filter(key => SLIDERS[key].gate?.some(entry => CURSOR_SETTING_KEYS.includes(entry)))]) {
  if (!filmless.includes(key)) problem(`FILMLESS (mcp/describe_text.mjs) lacks "${key}": no film can set it, so space_describe is not to offer it`)
}
const described = describeSettings(undefined, state, defaults)
const describedText = describeText(described, [])
for (const key of [...sliderKeys, ...switchKeys, ...settingColorKeys, ...shapeKeys, ...textKeys]) {
  if (!filmless.includes(key) && !describedText.includes(`  ${key}  `)) problem(`space_describe (mcp/describe_text.mjs) does not tell "${key}"`)
}
for (const key of choiceKeys) {
  for (const name of SLIDERS[key].options) if (!describedText.includes(`"${name}"`)) problem(`space_describe (mcp/describe_text.mjs) does not tell the option "${name}" of "${key}"`)
}
// and with each slider's key the unit its number counts in and nature's value, where its spec has them
const toldUnit = unit => unit !== 'none' && unit !== 'choice'
for (const line of describedText.split('\n')) {
  const key = line.match(/^ {2}(\w+) {2}/)?.[1]
  const spec = key && !filmless.includes(key) ? SLIDERS[key] : undefined
  if (!spec) continue
  if (toldUnit(spec.unit) && !line.includes(`, unit ${spec.unit}`)) problem(`space_describe (mcp/describe_text.mjs) does not tell the unit of "${key}" (${spec.unit})`)
  if (spec.real !== undefined && !line.includes(`, real ${spec.real}`)) problem(`space_describe (mcp/describe_text.mjs) does not tell the real value of "${key}" (${spec.real})`)
}
for (const unit of new Set(Object.values(SLIDERS).map(spec => spec.unit).filter(toldUnit))) {
  if (!describedText.includes(`  ${unit}  ${SETTING_UNITS[unit]}`)) problem(`space_describe (mcp/describe_text.mjs) does not tell what the unit "${unit}" counts`)
}
// A hint is one line of the panel's context menu
for (const [key, { hint }] of [...Object.entries(SLIDERS), ...Object.entries(COLORS), ...Object.entries(SHAPES), ...Object.entries(TEXTS)]) {
  if (hint.length > 42) problem(`"${key}": its hint is ${hint.length} characters, more than the 42 a line holds: ${hint}`)
}

// 1b. A spec says what its number counts, what nature gives it, what it needs to act and where its row stands
// (simulation_specs.ts): a slider without a unit of the closed list fails, and so does a hint that speaks of
// the real value over a spec without `real`. Nature's value is one the slider can show; a gate names
// settings that exist; a category is the pane the row stands in
const REAL_WORDS = /\b(real|realistic|nature|nature's|natural|Newton)\b/i
const gateable = [...sliderKeys, ...switchKeys, ...shapeKeys, ...textKeys]
for (const [key, spec] of Object.entries(SLIDERS)) {
  if (!Object.hasOwn(SETTING_UNITS, spec.unit)) problem(`slider "${key}" has no unit: its spec's unit ${JSON.stringify(spec.unit)} is none of SETTING_UNITS (simulation_specs.ts)`)
  if (!Number.isInteger(spec.digits) || spec.digits < 0) problem(`slider "${key}": its digits ${JSON.stringify(spec.digits)} are no count of digits`)
  if (REAL_WORDS.test(spec.hint) && spec.real === undefined) problem(`slider "${key}": its hint speaks of the real value ("${spec.hint}") and its spec has no \`real\``)
  if (typeof spec.real === 'number') {
    const parsed = attempt(`the real value of ${key}`, () => parseSettings({ [key]: spec.real }, ALL_SETTING_KEYS))
    if (parsed && parsed.next[key] !== spec.real) problem(`slider "${key}": its real value ${spec.real} is not one the slider can show (${spec.min}..${spec.max}, step ${spec.step})`)
  } else if (spec.real !== undefined && spec.real !== 'none') problem(`slider "${key}": its real value ${JSON.stringify(spec.real)} is neither a number nor 'none'`)
  for (const entry of spec.gate ?? []) {
    for (const needed of readGate(entry)) {
      if (!gateable.includes(needed.key)) problem(`slider "${key}": its gate names "${needed.key}", which is no slider, switch, shape or text`)
      if (needed.key === key) problem(`slider "${key}": its gate names itself`)
    }
  }
}
// A colour, a shape, words and a switch name what they need to act as a slider does
for (const [kind, gates] of [['colour', Object.entries(COLORS).map(([key, spec]) => [key, spec.gate])], ['shape', Object.entries(SHAPES).map(([key, spec]) => [key, spec.gate])],
  ['text', Object.entries(TEXTS).map(([key, spec]) => [key, spec.gate])], ['switch', Object.entries(registries.PLAIN_SETTING_GATES)]]) {
  for (const [key, gate] of gates) {
    for (const entry of gate ?? []) {
      for (const needed of readGate(entry)) {
        if (!gateable.includes(needed.key)) problem(`${kind} "${key}": its gate names "${needed.key}", which is no slider, switch, shape or text`)
        if (needed.key === key) problem(`${kind} "${key}": its gate names itself`)
      }
    }
  }
}
// The categories of the specs are the rail's, in its order
if (categoryIds.join(' ') !== SETTINGS_CATEGORY_IDS.join(' ')) problem(`SETTINGS_CATEGORY_IDS (simulation_specs.ts) is not the rail's categories in their order (settings_categories.ts): ${SETTINGS_CATEGORY_IDS.join(' ')} against ${categoryIds.join(' ')}`)
// and a spec's category is the pane its row stands in: a row is read from the panel's markup, a tag to a line,
// a flow's by its letter
{
  const wrappers = Object.fromEntries([...settingsBody.matchAll(/^function (\w+Section) [^]*?<SettingsSection\s+id="([\w-]+)"/gm)].map(match => [match[1], match[2]]))
  const rowIn = {}
  const open = []
  for (const line of settingsBody.slice(settingsBody.indexOf('function SettingsBody ')).split(/\r?\n/)) {
    const opened = line.match(/^\s*<(\w+Section)\b(?:\s+id="([\w-]+)")?/)
    if (opened) open.push(opened[2] ?? wrappers[opened[1]])
    else if (/^\s*<\/\w+Section>/.test(line)) open.pop()
    for (const [, key] of line.matchAll(/field="(\w+)"/g)) rowIn[key] = open[open.length - 1]
    for (const [, part] of line.matchAll(/field=\{keys\.(\w+)\}/g)) for (const keys of FLOW_KEYS) rowIn[keys[part]] = open[open.length - 1]
  }
  for (const [key, spec] of [...Object.entries(SLIDERS), ...Object.entries(COLORS), ...Object.entries(SHAPES), ...Object.entries(TEXTS)]) {
    if (!SETTINGS_CATEGORY_IDS.includes(spec.category)) problem(`"${key}": its category ${JSON.stringify(spec.category)} is none of SETTINGS_CATEGORY_IDS`)
    else if (rowIn[key] !== undefined && rowIn[key] !== spec.category) problem(`"${key}": its spec stands in the category "${spec.category}" and its row in the pane "${rowIn[key]}" (settings_body.tsx)`)
    else if (rowIn[key] === undefined && SETTING_KEYS.includes(key)) problem(`"${key}": no row of settings_body.tsx names it by field="${key}", so its category "${spec.category}" cannot be held to its pane`)
  }
}
for (const key of [...switchKeys, ...otherKeys]) {
  if (!SETTINGS_CATEGORY_IDS.includes(PLAIN_SETTING_CATEGORIES[key])) problem(`"${key}" has no category in PLAIN_SETTING_CATEGORIES (simulation_specs.ts), so describe cannot give it by category`)
}
// describe answers by keys, category, text and fields, with only what was asked: a category's keys with their
// unit, real value and default stay under 2 000 tokens (a token taken as 3.8 characters), and every setting
// is in the answer for its category and in no other
const tokens = value => Math.ceil(JSON.stringify(value).length / 3.8)
const MOST_TOKENS = 2000
let widestCategory = { id: '', tokens: 0 }
{
  const groups = ['sliders', 'toggles', 'colors', 'shapes', 'texts', 'other']
  const keysOf = answer => groups.flatMap(group => answer[group].map(entry => entry.key))
  const everyKey = keysOf(described)
  for (const key of [...sliderKeys, ...switchKeys, ...settingColorKeys, ...shapeKeys, ...textKeys]) {
    if (!everyKey.includes(key)) problem(`describe() leaves out "${key}"`)
  }
  const byCategory = []
  for (const id of SETTINGS_CATEGORY_IDS) {
    const answer = attempt(`describe({ category: '${id}' })`, () => describeSettings({ category: id, fields: ['key', 'unit', 'real', 'default'] }, state, defaults))
    if (!answer) continue
    byCategory.push(...keysOf(answer))
    const size = tokens(answer)
    if (size > widestCategory.tokens) widestCategory = { id, tokens: size }
    if (size >= MOST_TOKENS) problem(`describe({ category: '${id}', fields: ['key', 'unit', 'real', 'default'] }) is ${size} tokens, not under ${MOST_TOKENS}`)
    for (const entry of answer.sliders) {
      const extra = Object.keys(entry).filter(field => !['key', 'unit', 'real', 'default'].includes(field))
      if (extra.length > 0) problem(`describe with fields gives "${entry.key}" the fields ${extra.join(', ')}, which were not asked for`)
    }
  }
  // The three channels of the background are told as one entry, by its first
  const told = everyKey.filter(key => !byCategory.includes(key))
  const twice = byCategory.filter((key, index) => byCategory.indexOf(key) !== index)
  if (told.length > 0) problem(`describe by category leaves out: ${told.join(', ')}`)
  if (twice.length > 0) problem(`describe by category gives twice: ${twice.join(', ')}`)
  const one = attempt('describe({ keys })', () => describeSettings({ keys: ['frameDrag', 'ringColor'], fields: ['key', 'real', 'category'] }, state, defaults))
  if (one && JSON.stringify([one.sliders, one.colors]) !== JSON.stringify([[{ key: 'frameDrag', real: SLIDERS.frameDrag.real, category: SLIDERS.frameDrag.category }], [{ key: 'ringColor', category: COLORS.ringColor.category }]])) {
    problem(`describe({ keys: ['frameDrag', 'ringColor'], fields: ['key', 'real', 'category'] }) gives ${JSON.stringify(one)}`)
  }
  // A word alone is the text to search for, as the call was before it took a query
  const word = attempt('describe(word)', () => [describeSettings('horizon', state, defaults), describeSettings({ text: 'horizon' }, state, defaults)])
  if (word && (JSON.stringify(word[0]) !== JSON.stringify(word[1]) || word[0].sliders.length === 0 || word[0].sliders.length === sliderKeys.length)) problem('describe("horizon") is not describe({ text: "horizon" }), or finds nothing, or everything')
  for (const [what, query] of [['a category that is none', { category: 'no-such-pane' }], ['a field that is none', { fields: ['key', 'colour'] }], ['a key that is none', { keys: ['noSuchKey'] }], ['a part that is none', { kind: 'slider' }]]) {
    try {
      describeSettings(query, state, defaults)
      problem(`describe with ${what} is taken, and should be refused with the ones there are`)
    } catch {
      // Refused, as it should be
    }
  }
  for (const field of ['key', 'label', 'value', 'default', 'min', 'max', 'step', 'unit', 'category', 'hint', 'description']) {
    if (!DESCRIBE_FIELDS.includes(field) || described.sliders[0][field] === undefined) problem(`describe() gives a slider no "${field}"`)
  }
}

// 2. window.space.set takes every key, and every slider's default sits on its own range
for (const key of ALL_SETTING_KEYS) {
  const value = key in defaults ? defaults[key] : state[key]
  const parsed = attempt(`set({ ${key} })`, () => parseSettings({ [key]: value }, ALL_SETTING_KEYS))
  if (parsed && key in SLIDERS && parsed.clamped.some(moved => moved.key === key)) {
    problem(`slider "${key}": its default ${value} is not a value the slider can show (${SLIDERS[key].min}..${SLIDERS[key].max}, step ${SLIDERS[key].step})`)
  }
}
for (const key of sliderKeys) {
  const { min, max } = SLIDERS[key]
  for (const value of [min, max]) {
    const parsed = attempt(`set({ ${key}: ${value} })`, () => parseSettings({ [key]: value }, ALL_SETTING_KEYS))
    if (parsed && parsed.next[key] !== value) problem(`slider "${key}": its own end ${value} is moved to ${parsed.next[key]}`)
  }
}

// 3. The scene reads no setting an agent cannot write, and neither do the things it plays on a clock (the
// blast, the ringdown, the title's life), which are functions of the settings alone
const SCENE_FILES = ['scene.ts', 'blast.ts', 'ringdown.ts', 'title_life.ts']
const sceneSource = SCENE_FILES.map(file => fs.readFileSync(path.join(root, 'src', 'lib', file), 'utf8')).join('\n')
const sceneReads = [...new Set([...sceneSource.matchAll(/\bstate\.([A-Za-z0-9]+)/g)].map(match => match[1]))]
if (sceneReads.length < 20) problem('scene.ts no longer reads its settings as state.<key>; update this check')
for (const key of sceneReads) {
  if (!SETTING_KEYS.includes(key)) problem(`the scene (${SCENE_FILES.join(', ')}) reads state.${key}, which is not in SIMULATION_SETTING_KEYS: no preset, film or agent can set it`)
}
// A slider nothing reads is a knob that changes nothing: the scene, the renderer or the page reads each (a
// flow's are read by its letter)
const readers = ['lib', 'components', 'store'].flatMap(dir => fs.readdirSync(path.join(root, 'src', dir), { recursive: true })
  .filter(file => /\.tsx?$/.test(file) && !/(simulation_specs|setting_descriptions|simulation_presets|particle_store|settings_body)\.tsx?$/.test(file))
  .map(file => fs.readFileSync(path.join(root, 'src', dir, file), 'utf8'))).join('\n')
for (const key of sliderKeys.filter(key => !/^flow[ABC]/.test(key))) {
  if (!new RegExp(`\\b${key}\\b`).test(readers)) problem(`slider "${key}" is read by nothing outside its registry: it changes nothing`)
}

// 4. A film takes every setting at its start, and moves every number, switch and colour along its tracks
attempt('film.settings with every setting', () => planFilm({
  duration: 1,
  settings: Object.fromEntries(FILMED_KEYS.map(key => [key, defaults[key]]))
}))
const trackSwitches = switchKeys.filter(key => FILMED_KEYS.includes(key))
const settingTracks = {
  ...Object.fromEntries(sliderKeys.filter(key => SETTING_KEYS.includes(key)).map(key => [key, [[0, SLIDERS[key].min], [1, SLIDERS[key].max]]])),
  ...Object.fromEntries(trackSwitches.map(key => [key, [[0, true], [0.5, false]]])),
  ...Object.fromEntries(settingColorKeys.map(key => [key, [[0, '#000000'], [1, '#ffffff', 'linear']]])),
  backgroundR: [[0, 0], [1, 255]],
  backgroundG: [[0, 0], [1, 255]],
  backgroundB: [[0, 0], [1, 255]]
}
// A setting moved alone, its gate left as Default has it, is told inert where that gate is shut (section 11
// holds what inert says), and a descent from end to end of Distance in a second does rush; any other note is a track the
// plan did not take
for (const [key, keyframes] of Object.entries(settingTracks)) {
  const plan = attempt(`film.tracks.${key}`, () => planFilm({ duration: 1, settings: { cameraZoom: 2 }, tracks: { [key]: keyframes } }))
  // What the title's words are drawn from is read where the words are set, and a track on it is told so
  const drawn = TITLE_DRAWN_KEYS.includes(key)
  const notes = plan ? plan.notes.filter(note => note.code !== 'inert' && note.code !== 'descent' && !note.message.includes('the title\'s words are drawn when they are set')) : []
  if (plan && drawn && notes.length === plan.notes.length) problem(`film.tracks.${key}: a track on what the title's words are drawn from is not told when it is read`)
  if (notes.length > 0) problem(`film.tracks.${key}: ${sentences(notes)}`)
}
// A colour moves channel by channel and is written back as the text the store keeps
const tinted = attempt('a colour setting along a track', () => planFilm({ duration: 2, tracks: Object.fromEntries(settingColorKeys.map(key => [key, [[0, '#000000'], [2, '#ff8000', 'linear']]])) }))
if (tinted) {
  registries.applyTracks(tinted, 1)
  for (const key of settingColorKeys) {
    if (tinted.settings[key] !== '#804000') problem(`film.tracks.${key}: half way from #000000 to #ff8000 the setting is ${JSON.stringify(tinted.settings[key])}, not "#804000"`)
  }
}
// A shape switches at a key's second to the text written there
const shaped = attempt('a shape setting along a track', () => planFilm({ duration: 2, settings: { shape: 1, shapeMorph: 0.5 }, tracks: Object.fromEntries(shapeKeys.map(key => [key, [[0, 'ТЫ'], [1, 'path:M0 0 L10 0 L5 9 Z', 'hold'], [1.5, '']]])) }))
if (shaped) {
  for (const [time, expected] of [[0.5, 'ТЫ'], [1.2, 'path:M0 0 L10 0 L5 9 Z'], [2, '']]) {
    registries.applyTracks(shaped, time)
    for (const key of shapeKeys) {
      if (shaped.settings[key] !== expected) problem(`film.tracks.${key}: at ${time} s the setting is ${JSON.stringify(shaped.settings[key])}, not ${JSON.stringify(expected)}`)
    }
  }
  if (shaped.notes.length > 0) problem(`film.tracks of the shapes: ${sentences(shaped.notes)}`)
}
for (const key of settingColorKeys) {
  for (const value of ['red', '#12345', 0x1000000, null]) {
    try {
      parseSettings({ [key]: value }, ALL_SETTING_KEYS)
      problem(`set({ ${key}: ${JSON.stringify(value)} }) is taken, and is no colour`)
    } catch {
      // Refused, as it should be
    }
  }
}

// 5. What plays on a clock is a setting like any other. A film sets and moves the clocks and shares of the
// blast, the ringdown and the title; a choice switches at a key's second to the option written there, by its
// number or its name; words switch as a shape does; the page's opening is a film of films/, planned as any
// other; and the scene's time slows, stops and runs ahead
for (const key of CALM_REFUSED_KEYS) {
  if (!(key in SLIDERS)) problem(`CALM_REFUSED_KEYS names "${key}", which is no slider`)
}
const lastOption = key => SLIDERS[key].options.length - 1
const chosen = attempt('a choice along a track', () => planFilm({
  duration: 2, tracks: Object.fromEntries(choiceKeys.map(key => [key, [[0, SLIDERS[key].options[0]], [1, lastOption(key)]]]))
}))
if (chosen) {
  for (const [time, last] of [[0.5, false], [1.2, true]]) {
    registries.applyTracks(chosen, time)
    for (const key of choiceKeys) {
      const expected = last ? lastOption(key) : 0
      if (chosen.settings[key] !== expected) problem(`film.tracks.${key}: at ${time} s the choice is ${JSON.stringify(chosen.settings[key])}, not ${expected}`)
    }
  }
}
const worded = attempt('words along a track', () => planFilm({ duration: 2, tracks: Object.fromEntries(textKeys.map(key => [key, [[0, 'ONE'], [1, 'TWO\nLINES']]])) }))
if (worded) {
  for (const [time, expected] of [[0.5, 'ONE'], [1.2, 'TWO\nLINES']]) {
    registries.applyTracks(worded, time)
    for (const key of textKeys) {
      if (worded.settings[key] !== expected) problem(`film.tracks.${key}: at ${time} s the words are ${JSON.stringify(worded.settings[key])}, not ${JSON.stringify(expected)}`)
    }
  }
}
const refused = (what, film) => {
  try {
    planFilm(film)
    problem(`${what} was taken, and should be refused with what to do instead`)
  } catch {
    // Refused, as it should be
  }
}
for (const key of choiceKeys) refused(`a track of ${key} with a name that is no option`, { duration: 2, tracks: { [key]: [[0, 'no such option']] } })
// What the film format no longer has is refused by name, not passed over
for (const gone of ['intro', 'cues', 'layers']) refused(`a film with "${gone}"`, { duration: 2, [gone]: false })
const openingFile = path.join(root, 'films', 'opening', 'opening.json')
const openingPlan = attempt('the page\'s opening (films/opening/opening.json)', () => planFilm(JSON.parse(fs.readFileSync(openingFile, 'utf8'))))
if (openingPlan) {
  if (openingPlan.notes.length > 0) problem(`the page's opening: ${sentences(openingPlan.notes)}`)
  if (openingPlan.shots.length === 0) problem('the page\'s opening has no shots: the end of its first is the second the scene is handed to the viewer')
  // The film ends on a scene that stands: every clock it ran has by then nothing left to show, so the cut
  // back to the page's own settings is not seen
  registries.applyTracks(openingPlan, openingPlan.duration)
  for (const key of ['fieldAtHole', 'titlePush']) {
    if (key in openingPlan.settings && openingPlan.tracks.some(track => track.key === key) && openingPlan.settings[key] !== defaults[key] && key === 'fieldAtHole') {
      problem(`the page's opening ends with ${key} at ${openingPlan.settings[key]}, not the default ${defaults[key]}: the field would jump at its end`)
    }
  }
  for (const key of ['blackHoleFormed', 'lensingFormed', 'ringFormed', 'skyLight']) {
    if (openingPlan.settings[key] !== defaults[key]) problem(`the page's opening ends with ${key} at ${openingPlan.settings[key]}, not the default ${defaults[key]}: the scene would jump at its end`)
  }
}
for (const speed of [0, 0.1, 4, [[0, 1], [1, 0], [2, 4]]]) {
  const plan = attempt(`film.speed ${JSON.stringify(speed)}`, () => planFilm({ duration: 2, speed }))
  if (plan && plan.notes.length > 0) problem(`film.speed ${JSON.stringify(speed)}: ${sentences(plan.notes)}`)
}

// 6. Presets, sizes and fonts all load
const presetNames = BUILT_IN_PRESETS.map(preset => preset.name)
for (const name of presetNames) attempt(`film.preset "${name}"`, () => planFilm({ duration: 1, preset: name }))
for (const size of Object.keys(FILM_SIZES)) attempt(`film.size "${size}"`, () => planFilm({ duration: 1, size }))
// Every slider of a preset stands on its own grid, where set() would leave it
for (const preset of BUILT_IN_PRESETS) {
  const parsed = attempt(`preset "${preset.name}"`, () => parseSettings(preset.settings, ALL_SETTING_KEYS))
  for (const { key, set } of parsed?.clamped ?? []) {
    const { min, max, step } = SLIDERS[key]
    problem(`preset "${preset.name}": ${key} ${preset.settings[key]} is not one the slider can show (${min}..${max}, step ${step}); set() would make it ${set}`)
  }
}
// Nature is every spec's real value over the defaults: once it is applied, describe gives each slider whose
// spec has a real number at that number, and every other setting is Default's. Schwarzschild and Kerr are
// Nature with a spin, so they leave it in the spin's own keys alone
const nature = NATURE_PRESET.settings
const naturalTold = attempt('describe() after preset Nature', () => describeSettings({ fields: ['key', 'value', 'real'] }, { ...state, ...nature }, defaults))
for (const entry of naturalTold?.sliders ?? []) {
  if (typeof entry.real === 'number' && entry.value !== entry.real) problem(`preset Nature: describe gives "${entry.key}" ${entry.value}, not its real value ${entry.real}`)
}
for (const [key, value] of Object.entries(nature)) {
  if (typeof SLIDERS[key]?.real !== 'number' && JSON.stringify(value) !== JSON.stringify(defaults[key])) {
    problem(`preset Nature: "${key}" is ${JSON.stringify(value)}, not Default's ${JSON.stringify(defaults[key])}, and its spec gives no real number`)
  }
}
const SPIN_KEYS = ['blackHoleSpin', 'spinTilt', 'spinAxis']
for (const preset of [SCHWARZSCHILD_PRESET, KERR_PRESET]) {
  for (const [key, value] of Object.entries(preset.settings)) {
    if (!SPIN_KEYS.includes(key) && JSON.stringify(value) !== JSON.stringify(nature[key])) {
      problem(`preset ${preset.name}: "${key}" is ${JSON.stringify(value)} where Nature has ${JSON.stringify(nature[key])}: it is Nature with a spin (${SPIN_KEYS.join(', ')})`)
    }
  }
}

// 6b. The guide in parts: its first page is one page, its film plans without a note, and its topics together are the
// whole guides, the film's in its own order, so nothing written into a guide is out of an agent's reach
const FIRST_PAGE_MOST = 4096
if (GUIDE_FIRST.length > FIRST_PAGE_MOST) problem(`the guide's first page is ${GUIDE_FIRST.length} characters; ${FIRST_PAGE_MOST} is the most`)
const firstFilm = attempt('the film of the guide\'s first page', () => planFilm(JSON.parse(GUIDE_FIRST_FILM)))
if (firstFilm && firstFilm.notes.length > 0) problem(`the film of the guide's first page: ${sentences(firstFilm.notes)}`)
const ofFilm = GUIDE_TOPICS.filter(({ topic }) => topic !== 'script' && topic !== 'reel')
if (ofFilm.map(({ text }) => text).join('') !== FILM_GUIDE) problem('the topics of the film\'s guide do not add up to it (FILM_TOPICS in film_guide.ts)')
for (const { topic, text } of GUIDE_TOPICS) {
  if (!GUIDE_FIRST.includes(`\n  ${topic} `)) problem(`the guide's first page does not name the topic "${topic}"`)
  if (text.trim() === '') problem(`the guide's topic "${topic}" is empty`)
}
const offered = /topic: \{ type: 'string', enum: \[([^\]]+)\]/.exec(fs.readFileSync(path.join(root, 'mcp', 'space_mcp.mjs'), 'utf8'))?.[1].match(/\w+/g) ?? []
if (offered.join() !== [...GUIDE_TOPICS.map(({ topic }) => topic), 'all'].join()) problem(`space_guide offers the topics ${offered.join(', ')}, and the guide has others`)
for (const topic of offered) attempt(`the guide's topic "${topic}"`, () => filmGuide(topic))

// 7. A film as a script: the guide tells every word and its own example runs, a script says what the JSON
// says and moves everything a film moves, the same script is the same film, and a mistake names its line
for (const word of SCRIPT_WORDS) {
  if (!new RegExp(`\\b${word}\\b`).test(SCRIPT_GUIDE)) problem(`the script guide does not tell the word "${word}"`)
}
const guideExample = SCRIPT_GUIDE.slice(SCRIPT_GUIDE.lastIndexOf('\nExample\n') + 9)
if (!SCRIPT_GUIDE.includes('\nExample\n')) problem('the script guide has no example to run')
else attempt('the script guide\'s example', () => planFilm(writeFilm(guideExample).film))

const scriptPlan = (what, script, input) => attempt(what, () => planFilm(writeFilm(script, input).film))
const samePlan = (what, script, film) => {
  const written = scriptPlan(what, script)
  const read = attempt(what, () => planFilm(film))
  if (written && read && JSON.stringify(written) !== JSON.stringify(read)) problem(`${what}: the script and the JSON it stands for give different plans`)
}
samePlan('a script of values, captions and the scene\'s time', `
  film({ seed: 5, size: 'square' })
  set({ cameraZoom: 2 })
  shot('one', () => { wait(1); to({ cameraZoom: 4 }, 2, 'linear') })
  caption('x', 1, { at: 'top' })
  slow(0.5, () => { wait(2) }, 0.5)
`, {
  duration: 5,
  seed: 5,
  size: 'square',
  settings: { cameraZoom: 2 },
  speed: [[3, 1], [3.5, 0.5], [4.5, 0.5], [5, 1]],
  tracks: { cameraZoom: [[1, 2], [3, 4, 'linear']] },
  captions: [{ text: 'x', from: 3, to: 4, at: 'top' }],
  shots: [{ name: 'one', from: 0, to: 3 }]
})
// The clocks and the title: a word of the script is the tracks it stands for
const trackOf = (plan, key) => plan.tracks.find(track => track.key === key)
const near = (a, b) => Math.abs(a - b) < 1e-6
const clocked = scriptPlan('a script that runs the clocks', `
  wait(1)
  blast(8, { star: 1 })
  wait(3)
  ringdown(4, { pace: 2 })
  wait(6)
`)
if (clocked) {
  const [star, blast, ringing] = ['star', 'blast', 'ringing'].map(key => trackOf(clocked, key))
  if (!star || !blast || !ringing) problem('blast() and ringdown() do not write the tracks star, blast and ringing')
  else {
    if (!near(trackValue(star, 1.5), 0.5) || !near(trackValue(star, 2.5), 0)) problem('blast({ star: 1 }) does not brighten the star for a second and put it out as it explodes')
    if (!near(trackValue(blast, 2), 0) || !near(trackValue(blast, 6), 4) || !near(trackValue(blast, 10), 8)) problem('blast(8) after a star of 1 s does not run the Blast Clock from 0 to 8 over the 8 s that follow')
    if (!near(trackValue(ringing, 4), 0) || !near(trackValue(ringing, 6), 4)) problem('ringdown(4, { pace: 2 }) does not run the Ringdown Clock at twice the film\'s pace')
  }
  if (!clocked.timeline.some(line => line.includes('blast')) || !clocked.timeline.some(line => line.includes('ringing'))) problem('the clocks a script runs are missing from the film\'s timeline')
}
const titled = scriptPlan('a script with titles', `
  title('ONE', 3)
  wait(4)
  title('TWO', 3, { entrance: 'Gathers from dust', exit: 'Burns away', in: 1, out: 1 })
  wait(3)
`)
if (titled) {
  const at = time => {
    registries.applyTracks(titled, time)
    return titled.settings
  }
  const first = at(1.5)
  if (first.titleText !== 'ONE' || !near(first.title, 1) || !near(first.titleLeave, 0) || SLIDERS.titleEntrance.options[first.titleEntrance] !== 'Fades in') problem('title("ONE", 3) is not there, whole, half way through its seconds')
  const between = at(3.5)
  if (!(between.title === 0 || near(between.titleLeave, 1))) problem('a title is still there after its seconds')
  const second = at(5.5)
  if (second.titleText !== 'TWO' || !near(second.title, 1) || SLIDERS.titleEntrance.options[second.titleEntrance] !== 'Gathers from dust' || SLIDERS.titleExit.options[second.titleExit] !== 'Burns away') {
    problem('a second title() does not bring its own words and its own ways of arriving and leaving')
  }
}

const numberKeys = [...sliderKeys.filter(key => SETTING_KEYS.includes(key) && !SLIDERS[key].options), 'backgroundR', 'backgroundG', 'backgroundB']
const colorKeys = [...settingColorKeys]
const edge = (key, end) => key.startsWith('background') ? (end === 'min' ? 0 : 255) : SLIDERS[key][end]
const everything = scriptPlan('a script that moves every value', `
  wait(0.5)
  set(input.switches)
  to(input.high, 1, 'spring')
  to(input.low, 1, u => u * u)
  drive(Object.fromEntries(Object.keys(input.high).map(key => [key, (s, u) => input.low[key] + (input.high[key] - input.low[key]) * u])), 1)
  to(input.colors, 1)
  to({ speed: 0.2, fade: 1 }, 1)
  set(input.choices)
  set(input.words)
  wait(1)
`, {
  switches: Object.fromEntries(trackSwitches.map(key => [key, false])),
  high: Object.fromEntries(numberKeys.map(key => [key, edge(key, 'max')])),
  low: Object.fromEntries(numberKeys.map(key => [key, edge(key, 'min')])),
  colors: Object.fromEntries(colorKeys.map(key => [key, '#ffffff'])),
  choices: Object.fromEntries(choiceKeys.map(key => [key, SLIDERS[key].options[lastOption(key)]])),
  words: Object.fromEntries(textKeys.map(key => [key, 'WORDS']))
})
if (everything) {
  const moved = new Set(everything.tracks.map(track => track.key))
  for (const key of [...numberKeys, ...colorKeys, ...trackSwitches, ...choiceKeys, ...textKeys]) {
    if (!moved.has(key)) problem(`a script cannot move "${key}", which a film moves`)
  }
  if (!everything.speed || !everything.fade) problem('a script cannot move speed or fade')
}
const switchedShapes = scriptPlan('a script that switches the shapes', `
  set(Object.fromEntries(input.keys.map(key => [key, 'ТЫ'])))
  wait(1)
  set(Object.fromEntries(input.keys.map(key => [key, ''])))
  wait(1)
`, { keys: shapeKeys })
if (switchedShapes) {
  const moved = new Set(switchedShapes.tracks.map(track => track.key))
  for (const key of shapeKeys) if (!moved.has(key)) problem(`a script cannot switch the shape "${key}", which a film switches`)
}
for (const key of choiceKeys) scriptPlan(`a script that sets the choice ${key}`, `set({ ${key}: 0 }); wait(1); set({ ${key}: ${JSON.stringify(SLIDERS[key].options[0])} }); wait(1)`)

const chance = 'film({ seed: 9 }); for (let i = 0; i < 5; i++) { to({ cameraZoom: random(1, 4), cameraPitch: Math.random() * 60 }, pick([1, 2])) }'
if (JSON.stringify(attempt('a script with chance', () => writeFilm(chance))) !== JSON.stringify(attempt('a script with chance', () => writeFilm(chance)))) {
  problem('the same script with random() wrote two different films')
}
const lineOf = (what, script, line) => {
  try {
    writeFilm(script)
    problem(`${what} was taken, and should be refused`)
  } catch (error) {
    if (!error.message.startsWith(`line ${line}:`)) problem(`${what} should name line ${line}: ${error.message}`)
  }
}
lineOf('a script with an unknown key', 'wait(1)\nto({ nope: 1 }, 1)', 2)
lineOf('a script with an unknown word', 'wait(1)\n\nzoomIn(2)', 3)
lineOf('a script that moves one value twice at once', 'meanwhile(() => {\n  to({ cameraZoom: 3 }, 5)\n})\nwait(1)\nto({ cameraZoom: 2 }, 1)', 5)
lineOf('a script that runs one clock twice at once', 'blast(5)\nwait(1)\nblast(5)', 3)
lineOf('a script with a word the film format no longer has', 'wait(1)\nfire("ringdown")', 2)

// 7b. A long calm film: a track repeats, worked out as the film plays, and a breath is one such track; a
// round that leaps is told; a calm film is told what startles; a film of an hour with a baked track plans
samePlan('a script with a breath', `
  film({ calm: true })
  set({ particleSize: 1 })
  const round = breathe({ particleSize: [1, 1.8] }, { in: 4, hold: 7, out: 8 })
  wait(3 * round)
`, { duration: 57, calm: true, settings: { particleSize: 1 }, tracks: { particleSize: { keys: [[0, 1], [4, 1.8], [11, 1.8, 'linear'], [19, 1]], every: 19 } } })
const breathing = scriptPlan('a script with a breath from another value', `
  film({ duration: 600 })
  to({ particleSize: 2 }, 2)
  breathe({ particleSize: [1, 1.8] }, { in: 4, out: 6 })
`)
if (breathing) {
  const track = breathing.tracks.find(entry => entry.key === 'particleSize')
  const at = time => trackValue(track, time)
  if (!track || track.every !== 10 || Math.abs(at(2 + 10 + 4) - 1.8) > 1e-9 || Math.abs(at(2 + 10 + 10 * 50 + 4) - 1.8) > 1e-9 || Math.abs(at(599) - at(599 - 10 * 30)) > 1e-9) {
    problem('a breath from another value does not lead in for one round and then repeat its round from the first end')
  }
  if (breathing.notes.length > 0) problem(`a breath: ${sentences(breathing.notes)}`)
  if (!breathing.timeline.some(line => line.includes('repeats every 10 s'))) problem('the timeline of a breath does not say how often it repeats')
}
lineOf('a script that moves a value after its breath', 'breathe({ particleSize: [1, 2] }, { in: 2, out: 2 })\nwait(5)\nto({ particleSize: 3 }, 1)', 3)
refused('a repeating track whose round is longer than its keys', { duration: 30, tracks: { particleSize: { keys: [[0, 1], [4, 2]], every: 8 } } })
refused('a repeating track of no length', { duration: 30, tracks: { particleSize: { keys: [[0, 1], [4, 2]], every: 0 } } })
const leaping = attempt('a repeating track that leaps', () => planFilm({ duration: 30, fade: { keys: [[0, 0], [4, 0.5]], every: 4 } }))
if (leaping && !leaping.notes.some(note => note.message.includes('leaps once a round'))) problem('a repeating track whose round ends on another value is not told it leaps')
// A descent into the hole is told where its picture jerks (film_descent.ts): the two tracks of a film the operator sent
// back, an even distance, and one that rests by its keys. The even descent is the guide's own recipe
const descentNotes = (what, tracks) => attempt(what, () => planFilm({ duration: 15, preset: 'Above the Horizon', settings: { cameraRoll: 90 }, tracks }))
  ?.notes.filter(note => note.code === 'descent').map(note => note.message).join('; ')
const jerking = descentNotes('a descent of two tracks keyed apart', {
  cameraFall: [[0, 9], [6, 2.8], [9, 1.75], [11, 1.45], [12.2, 1.08], [13.2, 1.005], [14.2, 1]],
  cameraFallLook: [[0, 14], [6, 24], [8.5, 52], [11, 88], [12.6, 160], [13.4, 180]]
})
if (jerking !== undefined && !(jerking.includes('stops at 6.5 s') && jerking.includes('rushes at 12.'))) problem(`a descent that stops at 6.5 s and rushes at 12 s is told: ${jerking || 'nothing'}`)
if (descentNotes('a descent at an even distance', { cameraFall: [[0, 9], [14, 1]], cameraFallLook: [[0, 40]] })?.includes('rushes') === false) problem('a descent at an even distance is not told it rushes')
const resting = descentNotes('a descent that rests on its way', { cameraFall: [[0, 9], [4, 2.5], [8, 2.5], [13, 1.2]], cameraFallLook: [[0, 20], [4, 45], [8, 45], [13, 150]] })
if (resting) problem(`a descent that rests by its keys is told: ${resting}`)
const startling = attempt('a calm film that startles', () => planFilm({
  duration: 60, calm: true,
  tracks: { blast: [[50, 0], [58, 8, 'linear']], bloom: [[30, 0.2], [35, 0.6, 'hold']], cameraZoom: [[30, 1], [32, 2, 'hold']] }
}))
if (startling) {
  for (const what of ['blast is above 0', 'bloom steps', 'cameraZoom jumps']) {
    if (!startling.notes.some(note => note.message.startsWith('calm:') && note.message.includes(what))) problem(`a calm film is not told: ${what}`)
  }
}
const quiet = scriptPlan('a calm script', `
  film({ calm: true })
  set({ fade: 1 })
  breathe({ particleSize: [1, 1.6] }, { in: 4, hold: 7, out: 8 })
  to({ fade: 0 }, 6)
  meanwhile(() => { to({ cameraZoom: 1.4 }, 120) })
  wait(140)
  to({ fade: 1 }, 8)
`)
if (quiet && quiet.notes.length > 0) problem(`a calm film that startles nothing is told: ${sentences(quiet.notes)}`)
for (const key of CALM_LIGHT_KEYS) {
  if (!(key in SLIDERS)) problem(`CALM_LIGHT_KEYS names "${key}", which is no slider`)
}
const hourKeys = Array.from({ length: MAX_DURATION * 60 + 1 }, (_, index) => [index / 60, 1 + 0.4 * Math.sin(index / 60)])
const hour = attempt('a film of an hour with a track baked 60 keys a second', () => planFilm({ duration: MAX_DURATION, tracks: { particleSize: hourKeys } }))
if (hour && Math.abs(trackValue(hour.tracks[0], 1800.5) - (1 + 0.4 * Math.sin(1800.5))) > 1e-3) problem('a track of an hour is read wrong in its middle')

// 8. A caption's text: every face, way of arriving and way of standing is taken; the marks are read and a
// broken one is refused; a number in the text is the caption's own, the film's second or any number of the
// scene; the letters of science are held by the bundled faces, so no film is told its face is the machine's
const captionOf = (what, caption) => attempt(what, () => planFilm({ duration: 10, captions: [{ text: 'x', from: 0, to: 10, ...caption }] }))
for (const font of CAPTION_FONTS) captionOf(`a caption in the face ${font}`, { font })
for (const reveal of CAPTION_REVEALS) captionOf(`a caption arriving by ${reveal}`, { reveal, revealOver: 1 })
for (const align of CAPTION_ALIGNS) captionOf(`a caption standing ${align}`, { align })
const marked = captionOf('a caption with every mark', {
  text: 'r_{s} = 2GM / c^{2}, *{a term with c^{2} and #{own:2,}}, #{seconds:1}, #{cameraZoom:1}, #{ringFlicker}',
  values: { own: [[0, 0], [10, 1, 'linear']] },
  accent: '#88ccff',
  plate: 0.5,
  weight: 300,
  anchor: 'left',
  italic: true,
  width: 0.5,
  radius: 1.5,
  at: 'hole'
})
if (marked && marked.notes.length > 0) problem(`a caption with every mark: ${sentences(marked.notes)}`)
const science = captionOf('a caption in the letters of science', { text: 'αβγδλμπστφψωΓΔΘΛΣΦΨΩ ∞≈≠≤≥±×÷·√∫∂∇∑∝→←↔⇒ ℏ ☉⊕☿♀♁♂♃♄♅♆ ★ °′″ Å Привет' })
if (science && science.notes.length > 0) problem(`the letters of science are not all in the bundled faces: ${sentences(science.notes)}`)
const strange = captionOf('a caption in letters no face holds', { text: '事件' })
if (strange && strange.notes.length === 0) problem('a caption in letters no bundled face holds is not told so')
for (const text of ['r_{s', '#{nope:1}', '#{titleEntrance}', '#{cameraZoom:12}', 'a^{b_{c}}']) {
  refused(`a caption with the broken mark ${text}`, { duration: 4, captions: [{ text, from: 0, to: 4 }] })
}
for (const text of ['space_guide', 'Sagittarius A*', 'a ^ b', '{x}']) {
  const plain = captionOf(`a caption with the plain text ${text}`, { text })
  if (plain && (plain.captions[0].lines[0].length !== 1 || plain.captions[0].lines[0][0].text !== text)) problem(`plain text "${text}" was read as a mark`)
}
samePlan('a script with a caption\'s own numbers', `
  caption('#{a:1} and #{b}', 2, { values: { a: [0, 5], b: [[0, 1], [2, 3]] } })
  wait(2)
`, { duration: 2, captions: [{ text: '#{a:1} and #{b}', from: 0, to: 2, values: { a: [[0, 0], [2, 5, 'linear']], b: [[0, 1], [2, 3]] } }] })
for (const name of [...CAPTION_REVEALS, ...CAPTION_ALIGNS, ...CAPTION_EMPHASES, ...CAPTION_KEYS]) {
  if (!FILM_GUIDE.includes(name)) problem(`the film guide does not tell the caption option "${name}"`)
}

// 8a. Words timed to a voice, stressed, and kept clear of the platforms: every emphasis plans, a caption's
// units take their own seconds and seconds that do not count them are refused, a film's speech becomes
// subtitles that keep its words in order, never two at once, at most two lines, above every platform's
// caption and clear of their buttons, a script's "say:" mark reads a voice's words from its input, a reel
// hands its platforms and its subtitles' look to its clips, and the guides tell every key
for (const emphasis of CAPTION_EMPHASES) captionOf(`a caption stressed by ${emphasis}`, { text: 'a *{stressed term}', emphasis, emphasisAt: 1, emphasisOver: 0.5 })
captionOf('a caption whose words arrive at their seconds', { text: 'one *{two} three', reveal: 'words', revealAt: [0, 1, 2.5] })
captionOf('a caption whose lines arrive at their seconds', { text: 'one\ntwo', reveal: 'lines', revealAt: [0, 1] })
captionOf('a caption said word by word', { text: 'one two', spoken: [[0, 0.5], 0.7] })
captionOf('a caption with a plate as dark as it needs', { plate: 'auto' })
const oneTwo = { duration: 4 }
refused('revealAt that does not count the words', { ...oneTwo, captions: [{ text: 'one two', from: 0, to: 4, reveal: 'words', revealAt: [0] }] })
refused('revealAt for letters', { ...oneTwo, captions: [{ text: 'one', from: 0, to: 4, reveal: 'letters', revealAt: [0] }] })
refused('spoken seconds that go back', { ...oneTwo, captions: [{ text: 'one two', from: 0, to: 4, spoken: [1, 0.5] }] })
refused('emphasisAt in a caption with no stressed term', { ...oneTwo, captions: [{ text: 'one', from: 0, to: 4, emphasisAt: 1 }] })
refused('an unknown platform', { ...oneTwo, platforms: 'vine' })
refused('speech whose words are not counted', { ...oneTwo, speech: [{ text: 'one two', from: 0, words: [0] }] })
for (const name of [...PLATFORM_NAMES, 'all']) attempt(`platforms "${name}"`, () => planFilm({ ...oneTwo, size: 'vertical', platforms: name }))
const said = 'The shadow is not the hole, it is the light the hole bends around itself, seen from far away.'
const voiced = attempt('a film with speech', () => planFilm({ duration: 10, size: 'vertical', platforms: 'all', subtitles: { emphasis: 'box' }, speech: [{ text: said, from: 1, to: 7 }] }))
if (voiced) {
  const subtitles = voiced.captions.filter(caption => caption.subtitle)
  const free = freeMiddle(PLATFORM_NAMES)
  if (subtitles.length < 2) problem(`a line of speech of ${said.split(' ').length} words drew ${subtitles.length} subtitle(s), not pieces of it`)
  if (subtitles.map(caption => caption.text.replace(/\n/g, ' ')).join(' ') !== said) problem('subtitles do not keep the words of their speech in order')
  if (subtitles.some(caption => caption.lines.length > 2)) problem('a subtitle has more than two lines')
  if (subtitles.some((caption, index) => index > 0 && caption.from < subtitles[index - 1].to - 1e-9)) problem('two subtitles show at once')
  if (subtitles.some(caption => caption.at[1] > free.bottom || caption.emphasis !== 'box' || !caption.spoken)) problem('subtitles stand under a platform\'s caption, or lost their look or their words\' seconds')
  if (!voiced.timeline.some(line => line.includes('says "The shadow'))) problem('a line of speech is missing from the film\'s timeline')
}
// Subtitles on every shape: a wide frame's lines hold no more letters than the SRT's, a platforms film in a wide
// frame keeps its subtitles at its own bottom (the platforms' captions fall under its picture), and a frame
// turned through the square moves their size and height by little
const spoken = `${said} ${said}`
const subtitlesAt = (width, height, extra = {}) => attempt(`subtitles at ${width}x${height}`, () =>
  planFilm({ duration: 16, width, height, ...extra, speech: [{ text: spoken, from: 1, to: 15 }] }).captions.filter(caption => caption.subtitle))
const wide = subtitlesAt(1920, 888)
if (wide && wide.some(caption => caption.text.split('\n').some(line => Array.from(line).length > 42))) problem('a wide frame\'s subtitle has a line of more than 42 letters')
const widePlatforms = subtitlesAt(1920, 1080, { platforms: 'all' })
if (widePlatforms && widePlatforms.some(caption => caption.at[1] < 0.9)) problem('a wide frame made for the platforms lifts its subtitles above its own bottom band')
const [upright, sideways] = [subtitlesAt(1000, 1012), subtitlesAt(1012, 1000)]
if (upright && sideways && (Math.abs(upright[0].size / sideways[0].size - 1) > 0.02 || Math.abs(upright[0].at[1] - sideways[0].at[1]) > 0.01)) {
  problem(`subtitles jump at the square: ${upright[0].size.toFixed(4)} at ${upright[0].at[1].toFixed(3)} upright, ${sideways[0].size.toFixed(4)} at ${sideways[0].at[1].toFixed(3)} on its side`)
}
const unshown = attempt('a film whose speech draws no subtitles', () => planFilm({ ...oneTwo, subtitles: false, speech: [{ text: 'one two', from: 0, to: 2 }] }))
if (unshown && unshown.captions.length > 0) problem('"subtitles": false still draws subtitles')
const heard = scriptPlan('a script whose say: mark reads a voice\'s words', `
  mark('say:hello')
  wait(3)
`, { lines: { hello: 1.2 }, words: { hello: [['Hello', 0, 0.5], ['there.', 0.5, 1.2]] } })
if (heard && (heard.speech.length !== 1 || heard.speech[0].text !== 'Hello there.' || heard.speech[0].words[1].start !== 0.5)) problem('a say: mark does not read the line\'s words from input.words')
samePlan('a script that speaks', `
  wait(1)
  speak('one two', 1.5, [0, 0.8])
  wait(2)
`, { duration: 3, warmup: 2, speech: [{ text: 'one two', from: 1, to: 2.5, words: [0, 0.8] }] })
const handed = attempt('a reel made for a platform', () => planReel({
  size: 'vertical', platforms: 'tiktok', subtitles: { emphasis: 'grow' },
  clips: [{ film: { duration: 3, speech: [{ text: 'one two three', from: 0, to: 2 }] } }]
}))
if (handed) {
  const clip = handed.clips[0].plan
  if (clip.platforms.join() !== 'tiktok' || !clip.captions.some(caption => caption.subtitle && caption.emphasis === 'grow')) problem('a reel does not hand its platforms and its subtitles\' look to its clips')
}
for (const name of ['speech', 'subtitles', 'platforms', ...SUBTITLE_KEYS, ...PLATFORM_NAMES]) {
  if (!FILM_GUIDE.includes(name)) problem(`the film guide does not tell "${name}"`)
}
for (const name of PLATFORM_NAMES) if (PLATFORMS[name].zones.length === 0) problem(`the platform "${name}" covers nothing of the frame`)

// 8b. A fractal film: every target, palette and size plans, the guide tells every key, value, number and
// place, a loop's last frame is its first, a pace is summed into the depth, a script says what its JSON
// says and refuses the words of the particle scene, and every mistake is told at once
const fractalPlan = (what, film) => attempt(what, () => planFractal(film))
for (const [name, target] of Object.entries(FRACTAL_TARGETS)) {
  const plan = fractalPlan(`fractal target "${name}"`, { duration: 2, target: name, depth: 30 })
  if (plan && !plan.target.multiplier) problem(`fractal target "${name}" is not a Misiurewicz point: it would not fall forever`)
  if (plan && plan.target.preperiod !== target.preperiod) problem(`fractal target "${name}" was found with another preperiod`)
  const loop = fractalPlan(`a loop at "${name}"`, { duration: 6, target: name, loop: true })
  if (loop) {
    const first = fractalView(loop, 0)
    const last = fractalView(loop, loop.duration)
    const copies = loop.loopCopies
    const { size, turn } = loop.target.multiplier
    if (Math.abs(last.zoom - first.zoom - copies * Math.log2(size)) > 1e-9 ||
      Math.abs(last.angle - first.angle + copies * turn) > 1e-9 ||
      Math.abs(last.phase - first.phase + copies * loop.target.period / loop.cycle) > 1e-9 ||
      last.maxIter !== first.maxIter) {
      problem(`a loop at "${name}" does not end where it began, one picture deeper`)
    }
  }
}
for (const name of Object.keys(FRACTAL_PALETTES)) fractalPlan(`fractal palette "${name}"`, { duration: 1, palette: name })
for (const size of Object.keys(FILM_SIZES)) fractalPlan(`fractal size "${size}"`, { duration: 1, size })
for (const name of [...FRACTAL_KEYS, ...FRACTAL_TRACK_KEYS, ...FRACTAL_NUMBERS, ...FRACTAL_CAPTION_PLACES, ...Object.keys(FRACTAL_TARGETS), ...Object.keys(FRACTAL_PALETTES)]) {
  if (!FRACTAL_GUIDE.includes(name)) problem(`the fractal guide does not tell "${name}"`)
}
for (const key of FRACTAL_TRACK_KEYS) fractalPlan(`a fractal track of ${key}`, { duration: 4, tracks: { [key]: [[0, 1], [4, 2]] } })
const paced = fractalPlan('a fractal film paced by a track', { duration: 10, tracks: { rate: [[0, 2], [10, 2]] } })
if (paced && Math.abs(paced.depth - 20) > 0.01) problem(`a rate of 2 for 10 s falls to 10^${paced.depth}, not 10^20`)
const plain = fractalPlan('a fractal film with a pace of its own', { duration: 10, rate: 1, easeIn: 0, from: 5 })
if (plain && Math.abs(fractalView(plain, 4).depth - 9) > 1e-9) problem('a fall from 10^5 at 1 power of ten a second is not at 10^9 after 4 s')
for (const number of FRACTAL_NUMBERS) fractalPlan(`a fractal caption showing #{${number}}`, { duration: 2, captions: [{ text: `#{${number}:1}`, at: 'hole' }] })
const fractalRefused = (what, film, expected) => {
  try {
    planFractal(film)
    problem(`${what} is taken, and should not be`)
  } catch (error) {
    if (expected && !expected.test(error.message)) problem(`${what} is refused without saying why: ${error.message}`)
  }
}
fractalRefused('a loop with a rate track', { duration: 4, loop: true, tracks: { rate: [[0, 1], [4, 2]] } }, /loop/)
fractalRefused('a rate track beside a depth', { duration: 4, depth: 10, tracks: { rate: [[0, 1]] } }, /tracks\.rate/)
fractalRefused('a fractal caption at the einstein ring', { duration: 2, captions: [{ text: 'x', at: 'einstein' }] }, /hole/)
fractalRefused('a fractal caption showing a number of the scene', { duration: 2, captions: [{ text: '#{cameraZoom}' }] }, /Unknown key/)
fractalRefused('a fractal film with three mistakes', { duration: 2, target: 'nowhere', palete: 'fire', samples: 'x' }, /3 problems/)
for (const word of FRACTAL_SCRIPT_WORDS) {
  if (!new RegExp(`\\b${word}\\b`).test(FRACTAL_SCRIPT_GUIDE)) problem(`the fractal script guide does not tell the word "${word}"`)
}
const fractalExample = FRACTAL_SCRIPT_GUIDE.slice(FRACTAL_SCRIPT_GUIDE.lastIndexOf('\nExample\n') + 9)
if (!FRACTAL_SCRIPT_GUIDE.includes('\nExample\n')) problem('the fractal script guide has no example to run')
else attempt('the fractal script guide\'s example', () => planFractal(writeFractal(fractalExample).film))
for (const key of FRACTAL_HEAD_KEYS) {
  if (!FRACTAL_SCRIPT_GUIDE.includes(key)) problem(`the fractal script guide does not tell what film() takes: ${key}`)
}
const writtenFractal = attempt('a fractal script', () => planFractal(writeFractal(`
  film({ target: 'triple', palette: 'ice' })
  set({ rate: 0, fade: 1 })
  shot('in', () => { to({ fade: 0 }, 1, 'linear'); caption('x', 2, { at: 'top' }) })
  to({ rate: 2 }, 2, 'linear')
  drive({ glow: s => s / 4 }, 2)
`).film))
const readFractal = fractalPlan('the JSON a fractal script stands for', {
  duration: 5,
  target: 'triple',
  palette: 'ice',
  tracks: { rate: [[1, 0], [3, 2, 'linear']], glow: [[3, 0], ...Array.from({ length: 120 }, (_, index) => [Math.round((3 + (index + 1) / 60) * 1e4) / 1e4, Math.round((index + 1) / 60 / 4 * 1e6) / 1e6, 'linear'])] },
  fade: [[0, 1], [1, 0, 'linear']],
  captions: [{ text: 'x', from: 1, to: 3, at: 'top' }],
  shots: [{ name: 'in', from: 0, to: 1 }]
})
if (writtenFractal && readFractal && JSON.stringify(writtenFractal.timeline) !== JSON.stringify(readFractal.timeline)) {
  problem('a fractal script and the JSON it stands for give different plans')
}
for (const word of ['slow', 'blast', 'ringdown', 'title']) {
  try {
    writeFractal(`${word}('x'); wait(1)`)
    problem(`a fractal script takes ${word}(), a word of the particle scene`)
  } catch (error) {
    if (!/particle scene/.test(error.message)) problem(`a fractal script refuses ${word}() without saying why: ${error.message}`)
  }
}

// 8c. What a film draws over its picture: every kind of shape plans with every key it takes, and the guide
// tells each; a place in each of its forms is read in a shape and in a caption; a number is read by name
// from where a caption's is; a script's draw comes to the JSON it stands for; what will not show is told.
// A new kind or key fails here until it has a value below, which is what keeps this list whole
const SHAPE_VALUES = {
  from: 0, to: 4, fade: 0.2, color: '#ffffff', opacity: 0.5, width: 0.004, dash: [0.01, 0.01], glow: 0.01, fill: '#000000', fillOpacity: 0.5, fillTo: '#ffffff', fillAt: [-0.3, 'own'], turn: 'own',
  values: { own: [[0, 0], [4, 1]] }, draw: 1,
  points: [[0.1, 0.1], { hole: [1, 0] }, { companion: [0, 1] }], smooth: true, close: true, arrow: 'both',
  center: { hole: ['own', 0] }, radius: 'own', radiusY: 2, arc: [0, 'own'], size: [0.2, 0.1], round: 0.01,
  box: [0.1, 0.1, 0.3, 0.3], x: [0, 1], y: [0, 1], series: [{ points: [[0, 0], [1, 1]], color: '#ff0000' }], xLabel: 'r / r_{s}', yLabel: 'y',
  labelSize: 0.02, plate: 0.5, upTo: 'seconds', marker: 'own', src: 'data:image/png;base64,AAAA',
  face: [20, 'own'], light: [-0.4, 'own'], night: 0.1, haze: 'own', parallax: 25, seen: [0, 1, 'own'], least: 0.002,
  shape: 'cube', middle: [3, -1, 1], reach: 0.4, spin: [0, 10, 20], pace: 1, pieces: 4, lens: 0.5, redshift: 1,
  grid: [4, 2], frame: 'own'
}
const shapeFilm = (graphic, more = {}) => ({ duration: 4, settings: { companionSize: 0.5 }, graphics: [graphic], ...more })
for (const kind of GRAPHIC_KINDS) {
  // A plot stands in its own axes, with no place a size is measured at, so it takes no "seen"; a body takes
  // none of a stroke's keys
  const keys = [...GRAPHIC_COMMON.filter(key => key !== 'kind' && !(kind === 'plot' && key === 'seen') && !(kind === 'body' && BODY_REFUSED.includes(key))), ...(GRAPHIC_KEYS[kind] ?? [])]
  const missing = keys.filter(key => !(key in SHAPE_VALUES))
  if (missing.length > 0) {
    problem(`the audit has no value for the shape key ${missing.join(', ')} of "${kind}": add one to SHAPE_VALUES`)
    continue
  }
  const whole = attempt(`a ${kind} with every key it takes`, () => planFilm(shapeFilm({ kind, ...Object.fromEntries(keys.map(key => [key, SHAPE_VALUES[key]])), ...(kind === 'plot' ? { points: [[0, 0], [1, 1]] } : {}) })))
  if (whole && whole.graphics.length !== 1) problem(`a ${kind} with every key it takes plans ${whole.graphics.length} shapes`)
  if (whole && whole.notes.length > 0) problem(`a ${kind} with every key it takes: ${sentences(whole.notes)}`)
  if (!FILM_GUIDE.includes(`${kind}:`)) problem(`the film guide does not tell the shape "${kind}"`)
  for (const key of keys) if (!FILM_GUIDE.includes(key)) problem(`the film guide does not tell the shape key "${key}"`)
}
for (const place of [[0.5, 0.5], { hole: [1, 0] }, { companion: [0, 1] }, { metres: [1e7, 0] }, { metres: [0, 'seconds'], at: [0.1, 0.2] }, { space: [3, 0, 1] }, { space: [3, 'seconds', 1], shift: [0.1, 0] }]) {
  attempt(`a shape at ${JSON.stringify(place)}`, () => planFilm(shapeFilm({ kind: 'circle', center: place, radius: 1 })))
  attempt(`a caption at ${JSON.stringify(place)}`, () => planFilm({ duration: 4, settings: { companionSize: 0.5 }, captions: [{ text: 'x', at: place }] }))
}
for (const name of ['own', 'seconds', 'einsteinRadius', 'ringFlicker']) {
  attempt(`a shape whose radius reads "${name}"`, () => planFilm(shapeFilm({ kind: 'circle', center: [0.5, 0.5], radius: name, values: { own: [[0, 0.1], [4, 0.2]] } })))
}
refused('a shape whose radius reads a name nothing has', shapeFilm({ kind: 'circle', center: [0.5, 0.5], radius: 'nope' }))
refused('a frame of a picture that holds one', shapeFilm({ kind: 'image', src: 'a.png', center: [0.5, 0.5], frame: 1 }))
refused('a grid of no frames', shapeFilm({ kind: 'image', src: 'a.png', center: [0.5, 0.5], grid: [0, 2] }))
refused('a shape of an unknown kind', shapeFilm({ kind: 'blob' }))
refused('a plot measured by "seen"', shapeFilm({ kind: 'plot', box: [0.1, 0.1, 0.3, 0.3], x: [0, 1], y: [0, 1], points: [[0, 0], [1, 1]], seen: [0, 1] }))
refused('a shape at a place that is neither form', shapeFilm({ kind: 'circle', center: { star: [0, 0] }, radius: 1 }))
samePlan('a script that draws a shape', `
  draw({ kind: 'circle', center: { hole: [0, 0] }, radius: 'r', values: { r: [1, 3] } }, 2)
  wait(2)
`, { duration: 2, graphics: [{ kind: 'circle', center: { hole: [0, 0] }, radius: 'r', from: 0, to: 2, values: { r: [[0, 1], [2, 3, 'linear']] } }] })
const told = (what, film, word) => {
  const plan = attempt(what, () => planFilm(film))
  if (plan && !plan.notes.some(note => note.message.includes(word))) problem(`${what} is not told so`)
}
told('a shape riding with a second black hole the film does not have', { duration: 4, graphics: [{ kind: 'circle', center: { companion: [0, 0] }, radius: 1 }] }, 'second black hole')
told('a plot whose points are all outside its ranges', shapeFilm({ kind: 'plot', box: [0.1, 0.1, 0.3, 0.3], x: [0, 1], y: [0, 1], points: [[5, 5], [6, 6]] }), 'plot')
told('a plot whose marker reads a number that stands still', shapeFilm({ kind: 'plot', box: [0.1, 0.1, 0.3, 0.3], x: [0, 1], y: [0, 1], points: [[0, 0], [1, 1]], marker: 'gravityReach' }), 'never changes')
const bare = attempt('a film that draws nothing', () => planFilm({ duration: 4 }))
if (bare && bare.graphics.length !== 0) problem('a film that draws nothing has shapes in its plan')

// 8d. The camera's pan: it works only while the camera is zoomed in, so a film that pans and never zooms in
// is told, and one that does both is not
told('a film that pans the camera and never zooms in', { duration: 4, tracks: { cameraX: [[0, 0], [4, 3]] } }, 'zoomed in')
const panned = attempt('a film that zooms in and pans', () => planFilm({ duration: 4, settings: { cameraZoom: 3, companionSize: 0.5 }, tracks: { cameraX: [[0, 0], [4, 3]], cameraY: [[0, 0], [4, -2]], cameraPair: [[0, -1], [4, 1]] } }))
if (panned && panned.notes.length > 0) problem(`a film that zooms in and pans: ${sentences(panned.notes)}`)
for (const key of ['cameraX', 'cameraPair']) if (!FILM_GUIDE.includes(key)) problem(`the film guide has no recipe with "${key}"`)

// 8e. A reel: every kind of clip plans in one, the guide tells every key, kind and transition, a reel of one
// clip is as long as the clip, a dissolve shortens the reel by its seconds and never two scenes play when that
// is asked, a clip keeps what it was cut to, and everything wrong is told at once with the clip it is in.
// A new kind of clip fails here until it has a film below
const CLIP_FILMS = { film: { duration: 4 }, fractal: { duration: 4, target: 'spiral', depth: 6 } }
const reelOf = (what, reel) => attempt(what, () => planReel(reel))
for (const kind of CLIP_KINDS) {
  if (!CLIP_FILMS[kind]) {
    problem(`the audit has no film for a clip of the kind "${kind}": add one to CLIP_FILMS`)
    continue
  }
  const alone = reelOf(`a reel of one ${kind} clip`, { fps: 30, clips: [{ [kind]: CLIP_FILMS[kind] }] })
  if (alone && alone.frames !== 120) problem(`a reel of one ${kind} clip of 4 s at 30 fps is ${alone.frames} frames, not 120`)
}
for (const name of [...REEL_KEYS, ...CLIP_KEYS, ...TRANSITION_KEYS, ...REEL_TRANSITIONS]) {
  if (!REEL_GUIDE.includes(name)) problem(`the reel guide does not tell "${name}"`)
}
const joined = kind => ({ fps: 30, clips: [{ film: CLIP_FILMS.film }, { fractal: CLIP_FILMS.fractal, transition: { kind, seconds: 1 } }] })
for (const kind of REEL_TRANSITIONS) {
  const plan = reelOf(`a reel joined by ${kind}`, joined(kind))
  const frames = kind === 'dissolve' ? 210 : 240
  if (plan && plan.frames !== frames) problem(`two clips of 4 s joined by ${kind} are ${plan.frames} frames, not ${frames}`)
  if (plan && (plan.overlap > 0) !== (kind === 'dissolve')) problem(`a reel joined by ${kind} plays two scenes at once for ${plan.overlap} s`)
}
const single = reelOf('a reel that never plays two scenes', { ...joined('dissolve'), oneScene: true })
if (single && single.overlap !== 0) problem('a reel asked for one scene at a time still plays two')
const cutOut = reelOf('a clip cut out of its film', { fps: 30, clips: [{ film: CLIP_FILMS.film, from: 1, to: 3 }] })
if (cutOut && (cutOut.clips[0].fromFrame !== 30 || cutOut.clips[0].count !== 60)) problem(`a clip cut from 1 s to 3 s starts at frame ${cutOut.clips[0].fromFrame} and is ${cutOut.clips[0].count} frames`)
const ownFrame = reelOf('a clip that names a frame of its own', { fps: 30, clips: [{ film: { ...CLIP_FILMS.film, fps: 60, size: 'vertical' } }] })
if (ownFrame && ownFrame.notes.length === 0) problem('a clip that names a frame of its own is not told that the reel\'s is used')
const notReel = (what, reel) => {
  try {
    planReel(reel)
    problem(`${what} is taken as a reel`)
  } catch (error) {
    return String(error.message)
  }
  return ''
}
notReel('a reel with no clips', { clips: [] })
notReel('a clip that is both a film and a fractal', { clips: [{ film: CLIP_FILMS.film, fractal: CLIP_FILMS.fractal }] })
notReel('a first clip that dissolves', { clips: [{ film: CLIP_FILMS.film, transition: 'dissolve' }] })
notReel('a transition longer than half a clip', { clips: [{ film: CLIP_FILMS.film }, { film: CLIP_FILMS.film, transition: { kind: 'dissolve', seconds: 3 } }] })
notReel('a clip whose from is after its to', { clips: [{ film: CLIP_FILMS.film, from: 3, to: 1 }] })
notReel('a reel with an unknown key', { clips: [{ film: CLIP_FILMS.film }], clipz: 1 })
notReel('a clip with an unknown key', { clips: [{ film: CLIP_FILMS.film, form: 1 }] })
notReel('a transition with an unknown key', { clips: [{ film: CLIP_FILMS.film, transition: { kind: 'black', second: 1 } }] })
notReel('a reel of too many clips', { clips: Array.from({ length: MAX_REEL_CLIPS + 1 }, () => ({ film: CLIP_FILMS.film })) })
const several = notReel('a reel with mistakes in two clips', { clips: [{ film: { duration: 4, nope: 1 } }, { fractal: { duration: 4, target: 'nowhere' } }] })
if (several && !(several.includes('clips[0].') && several.includes('clips[1].'))) problem(`a reel with mistakes in two clips does not tell both with their clip: ${several}`)
if (!isReel({ clips: [] }) || isReel({ duration: 4 })) problem('a description is not told from a reel by its clips')

// 9. The map names every knob, and names nothing that is gone. The map is references/knobs.md and the file
// of each pane in references/knobs/; in them a name in backticks is a key, a choice's option, a preset, a
// font, a size, a caption place, a number a film reads off the frame or a file, and nothing else
const mapPath = path.join(here, '..', 'references', 'knobs.md')
const mapDir = path.join(here, '..', 'references', 'knobs')
const mapFiles = [mapPath, ...(fs.existsSync(mapDir) ? fs.readdirSync(mapDir).filter(file => file.endsWith('.md')).sort().map(file => path.join(mapDir, file)) : [])]
const mapName = file => path.relative(path.join(here, '..', 'references'), file).replaceAll(path.sep, '/')
const known = {
  setting: ALL_SETTING_KEYS,
  preset: presetNames,
  'title font': Object.keys(TITLE_FONTS),
  'caption font': [...CAPTION_FONTS],
  'way a caption arrives': [...CAPTION_REVEALS],
  'film size': Object.keys(FILM_SIZES),
  'caption place': [...CAPTION_PLACES],
  'reading off the frame': [...SCENE_READINGS]
}
if (!fs.existsSync(mapPath)) {
  problem(`the map is missing: ${mapPath}`)
} else {
  // A fenced example is not prose: only names in the running text count
  const namedIn = mapFiles.map(file => {
    const prose = fs.readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '')
    return { file: mapName(file), names: new Set([...prose.matchAll(/`([^`\n]+)`/g)].map(match => match[1])) }
  })
  const named = new Set(namedIn.flatMap(({ names }) => [...names]))
  for (const [kind, names] of Object.entries(known)) {
    for (const name of names) {
      if (!named.has(name)) problem(`no file of the knobs map (knobs.md, knobs/) names the ${kind} \`${name}\``)
    }
  }
  // An option of a choice may be named, and need not be: describe lists them
  const everyName = new Set([...Object.values(known).flat(), ...choiceKeys.flatMap(key => SLIDERS[key].options), ...SCRIPT_WORDS])
  // A file the map points at (a film, a script) is held to being there, from the repository or the skill
  const isFile = name => /[\\/]/.test(name) || /\.(js|mjs|ts|tsx|json|md|mp4)$/.test(name)
  const skillDir = path.dirname(path.dirname(mapPath))
  for (const { file, names } of namedIn) {
    for (const name of names) {
      if (isFile(name)) {
        if (![root, skillDir].some(dir => fs.existsSync(path.join(dir, name)))) problem(`${file} names the file \`${name}\`, which is not there`)
      } else if (!everyName.has(name)) problem(`${file} names \`${name}\`, which is no key, option, preset, font, size or caption place of the scene`)
    }
  }
}

// 10. Every film of films/ plans: a key, a word or a setting that is gone is found here, in the film that
// still uses it, with its line. A reel's clips are planned one by one with the input the reel hands them;
// a film's posters, takes and voices are films too
let filmsPlanned = 0
{
  const filmsDir = path.join(root, 'films')
  let planned = 0
  const planOne = (file, kind, input, label) => {
    const text = attempt(label, () => fs.readFileSync(path.join(root, file), 'utf8'))
    if (text === undefined) return
    const script = file.endsWith('.js')
    const film = script ? text : attempt(label, () => JSON.parse(text))
    if (film === undefined) return
    if (!script && Array.isArray(film.clips)) {
      film.clips.forEach((clip, index) => {
        const where = `${label}, clip ${index + 1}`
        for (const clipKind of ['film', 'fractal']) {
          const part = clip[clipKind]
          if (typeof part === 'string') planOne(part, clipKind, clip.input ?? {}, `${where} (${part})`)
          else if (part) {
            planned++
            attempt(where, () => clipKind === 'fractal' ? planFractal(part) : planFilm(part))
          }
        }
      })
      return
    }
    planned++
    attempt(label, () => kind === 'fractal'
      ? planFractal(script ? writeFractal(film, input).film : film)
      : planFilm(script ? writeFilm(film, input).film : film))
  }
  for (const name of fs.readdirSync(filmsDir)) {
    const dir = path.join(filmsDir, name)
    const metaFile = path.join(dir, 'meta.json')
    if (!fs.statSync(dir).isDirectory() || !fs.existsSync(metaFile)) continue
    const meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'))
    planOne(`films/${name}/${meta.film}`, meta.kind, {}, `films/${name}`)
    for (const part of ['voices', 'posters']) {
      const folder = path.join(dir, part)
      if (!fs.existsSync(folder)) continue
      for (const file of fs.readdirSync(folder).filter(file => /\.(js|json)$/.test(file))) {
        planOne(`films/${name}/${part}/${file}`, meta.kind === 'fractal' ? 'fractal' : 'film', {}, `films/${name}/${part}/${file}`)
      }
    }
    const takes = path.join(dir, 'takes')
    if (!fs.existsSync(takes)) continue
    for (const take of fs.readdirSync(takes)) {
      const takeMeta = path.join(takes, take, 'meta.json')
      if (!fs.existsSync(takeMeta)) continue
      const { film, kind } = JSON.parse(fs.readFileSync(takeMeta, 'utf8'))
      planOne(`films/${name}/takes/${take}/${film}`, kind, {}, `films/${name}/takes/${take}`)
    }
  }
  if (planned < 20) problem(`only ${planned} films of films/ were planned; update this check`)
  filmsPlanned = planned
}

// 11. The guides say what the code does. A recipe a guide gives (the film guide's, the script guide's
// example, a fenced film of the skill) plans with nothing inert and without a note, so one that sets a knob
// whose gate it leaves shut, a value off its slider or a setting its own track never shows fails
// here; the plan tells each of those, and set() what is inert as the scene stands; and a name a description
// gives a setting by is a label the panel shows
let recipesPlanned = 0
{
  const recipe = (what, text) => {
    const film = attempt(what, () => JSON.parse(/^\s*\{/.test(text) ? text : `{${text}}`))
    if (!film) return
    recipesPlanned++
    const plan = attempt(what, () => Array.isArray(film.clips) ? planReel(film) : planFilm({ duration: 60, ...film }))
    for (const { key, because } of plan?.inert ?? []) problem(`${what}: ${key} is inert (${because})`)
    const notes = plan?.notes.filter(note => note.code !== 'inert') ?? []
    if (notes.length > 0) problem(`${what}: ${sentences(notes)}`)
  }
  // The film guide's recipes: a name at two spaces, a colon, then the film's keys, with what is said of
  // them in parentheses
  const uncommented = text => {
    let kept = ''
    let depth = 0
    let quoted = false
    for (let index = 0; index < text.length; index++) {
      const char = text[index]
      if (depth === 0 && char === '"' && text[index - 1] !== '\\') quoted = !quoted
      if (!quoted && char === '(') depth++
      else if (!quoted && char === ')' && depth > 0) depth--
      else if (depth === 0) kept += char
    }
    return kept
  }
  const guideRecipes = []
  const recipesFrom = FILM_GUIDE.indexOf('\nRecipes\n')
  const recipesTo = FILM_GUIDE.lastIndexOf('\n\nCheck with preview')
  for (const line of recipesFrom < 0 || recipesTo < recipesFrom ? [] : FILM_GUIDE.slice(recipesFrom + 9, recipesTo).split('\n')) {
    const opened = line.match(/^ {2}(\S[^:]*):(.*)$/)
    if (opened) guideRecipes.push({ name: opened[1], text: opened[2] })
    else if (guideRecipes.length > 0) guideRecipes[guideRecipes.length - 1].text += `\n${line}`
  }
  if (guideRecipes.length < 40) problem(`only ${guideRecipes.length} recipes of the film guide were read (between "Recipes" and "Check with preview"); update this check`)
  for (const { name, text } of guideRecipes) recipe(`the film guide's recipe "${name}"`, uncommented(text))
  if (SCRIPT_GUIDE.includes('\nExample\n')) {
    const example = attempt('the script guide\'s example', () => planFilm(writeFilm(guideExample).film))
    if (example && example.notes.length > 0) problem(`the script guide's example: ${sentences(example.notes)}`)
  }
  // The skill's own films: a fenced json block, whole or the keys of a film, and in SKILL.md a film's keys
  // given in a line of code
  const skillDir = path.join(here, '..')
  const skillFiles = ['SKILL.md', ...skillReferences(skillDir)]
  for (const file of skillFiles) {
    const text = fs.readFileSync(path.join(skillDir, file), 'utf8')
    const films = [...text.matchAll(/```json\r?\n([\s\S]*?)```/g), ...(file === 'SKILL.md' ? text.matchAll(/`("[^`]*"settings"[^`]*)`/g) : [])]
    films.forEach((match, index) => recipe(`the skill's ${file}, film ${index + 1}`, match[1]))
    if (file === 'SKILL.md' && films.length < 2) problem(`only ${films.length} films of the skill's SKILL.md were read; update this check`)
  }

  // What the plan tells: a knob whose gate stays shut at every second of the film, set or moved, is
  // inert, and one whose gate a track opens at some second is not; set() tells the same of the scene as it
  // stands. And a setting whose own track holds another value from the first frame
  const untold = (what, film) => {
    const plan = attempt(what, () => planFilm(film))
    if (plan && plan.notes.length > 0) problem(`${what} is told: ${sentences(plan.notes)}`)
  }
  const inert = (what, film, key, because) => {
    const plan = attempt(what, () => planFilm(film))
    if (plan && !plan.inert.some(each => each.key === key && each.because === because)) problem(`${what} is not told ${key} is inert (${because}): ${JSON.stringify(plan.inert)}`)
  }
  inert('a film that rings a quiet hole\'s horizon', { duration: 4, settings: { ringdownAmplitude: 0.05 } }, 'ringdownAmplitude', 'needs ringing or companionSize')
  untold('a film whose pair merges and sets how far the hole it leaves is drawn out', { duration: 4, settings: { companionSize: 0.33, ringdownAmplitude: 0.05 } })
  inert('a film that colours a flow it never lights', { duration: 4, settings: { flowBColor: '#ff0000' } }, 'flowBColor', 'needs flowB')
  untold('a film that strikes the horizon on a track and sets how it rings', { duration: 4, settings: { ringdownAmplitude: 0.05 }, tracks: { ringing: [[0, 0], [1, 0, 'hold'], [4, 3, 'linear']] } })
  inert('a film that moves a knob on a track whose gate it never opens', { duration: 4, tracks: { flowBSwirl: [[0, 0.3], [4, 1]] } }, 'flowBSwirl', 'needs flowB')
  untold('a film that sees its sheet at a slant', { duration: 4, settings: { gridSheet: 0.6, cameraYaw: 0, cameraPitch: -65 } })
  const asked = attempt('set() of a knob whose gate is shut', () => registries.inertIn(['ringdownAmplitude'], key => defaults[key]))
  if (asked && !(asked.length === 1 && asked[0].because === 'needs ringing or companionSize')) problem(`set({ ringdownAmplitude: 0.05 }) in a quiet scene does not answer inert with because 'needs ringing or companionSize': ${JSON.stringify(asked)}`)
  told('a film whose settings give words its track never shows', { duration: 4, settings: { titleText: 'ONE', title: 1 }, tracks: { titleText: [[1, 'TWO']] } }, 'is never shown')
  told('a film whose settings give a number its track never shows', { duration: 4, settings: { cameraZoom: 3 }, tracks: { cameraZoom: [[1, 2], [3, 4]] } }, 'is never shown')
  untold('a film that opens on its track\'s key at second 0', { duration: 4, settings: { titleText: 'ONE', title: 1 }, tracks: { titleText: [[0, 'ONE'], [1, 'TWO']] } })
  untold('a film whose track starts later from the value its settings give', { duration: 4, settings: { cameraZoom: 2 }, tracks: { cameraZoom: [[1, 2], [3, 4]] } })
  if (!FILM_GUIDE.includes('first key\'s value')) problem('the film guide does not tell that a track holds its first key\'s value from the film\'s first frame')

  // A description names another setting by the label the panel shows it under: a run of two or more
  // capitalised words in it (the numbers after them left off, and the word a sentence opens on, which is
  // the sentence's own) is a label of a setting, an option, a group, a category or a preset, or one of the
  // few names of the world below. A label of one word cannot be told from a word, and is not held
  const WORLD = ['Milky Way', 'Big Bang', 'Blue Marble', 'Sagittarius A']
  const labels = new Set([
    ...[...Object.values(SLIDERS), ...Object.values(COLORS), ...Object.values(SHAPES), ...Object.values(TEXTS)].flatMap(spec => [spec.label, spec.spokenName, ...(spec.options ?? [])]),
    ...presetNames,
    ...[...categoriesText.matchAll(/\btitle: '([^']+)'/g)].map(match => match[1]),
    ...[...settingsBody.matchAll(/\blabel=(?:"([^"]+)"|\{`([^`]+)`\})/g)].map(match => match[1] ?? match[2]),
    // The switches and the settings that are neither a slider nor a switch, in the one table their rows are named from
    ...Object.values(registries.PLAIN_SETTING_NAMES),
    ...WORLD
  ].filter(Boolean))
  if (labels.size < 500) problem(`only ${labels.size} labels of the registry were read; update this check`)
  const described = {
    ...registries.SIMULATION_SETTING_DESCRIPTIONS, ...registries.SIMULATION_COLOR_DESCRIPTIONS, ...SIMULATION_SHAPE_DESCRIPTIONS, ...SIMULATION_TEXT_DESCRIPTIONS, ...registries.SIMULATION_SWITCH_DESCRIPTIONS
  }
  for (const [key, text] of Object.entries(described)) {
    for (const match of text.matchAll(/\b[A-Z][A-Za-z0-9]*(?: [A-Z0-9][A-Za-z0-9]*)+\b/g)) {
      const words = match[0].split(' ')
      while (/^[0-9]/.test(words[words.length - 1])) words.pop()
      // Letters and digits in capitals alone are a title's words or a path's data, given as an example
      if (!/[a-z]/.test(words.join(''))) continue
      const opens = match.index === 0 || /(?:[.:;?!] |\()$/.test(text.slice(0, match.index))
      const names = [words.join(' '), ...(opens ? [words.slice(1).join(' ')] : [])]
      if (names.some(name => !name.includes(' ') || labels.has(name))) continue
      problem(`the description of "${key}" names "${names[0]}", which is no label of a setting, an option, a group, a category or a preset: name the setting by the label the panel shows`)
    }
  }
}

// 12. Each fact has one home (CLAUDE.md, "Driving the scene as an agent"): a slider's range and nature's
// value are its spec's, its default the Default preset's, and describe gives them. The skill's prose
// (SKILL.md and references/, but the friction log, which keeps what was true then) and the guides
// (FILM_GUIDE, SCRIPT_GUIDE, REEL_GUIDE) quote one only beside its key, where this check holds it to its home:
//   `key` N                                          a value the slider takes, within its range
//   `key` N (the default), `key` (N by default),
//   the default `key` N                              the Default preset's value
//   `key` N (Newton | nature's value | the real thing)  the spec's real
//   `key` N, its least | its most | at most          the slider's end
// A number the words call a default with no key beside it fails, since nothing holds it: write the key
// beside it, or leave the number to describe. The guides write a key bare, so there a key is a word. A
// hint's "N = real" (or nature, Newton) is the spec's real too
let factsHeld = 0
const claimsHeld = { default: 0, real: 0, end: 0 }
{
  const NUMBER = String.raw`-?\d{1,3}(?: \d{3})+(?:\.\d+)?|-?\d+(?:\.\d+)?`
  const UNIT = String.raw`°|%|×| radii| degrees`
  const numberOf = text => Number(text.replace(/ /g, ''))
  // A value written as a percent of a slider that counts a share of one is read as that share
  const same = (written, percent, value) => Math.abs(written - value) < 1e-9 || (percent && Math.abs(written / 100 - value) < 1e-9)
  const within = (written, percent, spec) => [written, ...(percent ? [written / 100] : [])].some(value => value >= spec.min - 1e-9 && value <= spec.max + 1e-9)
  // "the default" that names a value and not a thing ("the default size", "the default camera")
  const DEFAULT_WORD = String.raw`(?:\bby default\b|(?:\bthe |\bits |\()default\b(?=[,;:.)]|$| and\b))`
  const sliderNames = Object.keys(SLIDERS).sort((a, b) => b.length - a.length).join('|')
  const skillDir = path.join(here, '..')
  const blanked = text => text.replace(/\r\n/g, '\n').replace(/```[\s\S]*?```/g, block => block.replace(/[^\n]/g, ' '))
  const texts = [
    { name: 'SKILL.md', text: fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8') },
    ...skillReferences(skillDir).filter(file => file !== 'references/friction.md' && !file.startsWith('references/friction/'))
      .map(file => ({ name: file, text: fs.readFileSync(path.join(skillDir, file), 'utf8') })),
    { name: 'FILM_GUIDE', text: FILM_GUIDE, bare: true },
    { name: 'SCRIPT_GUIDE', text: SCRIPT_GUIDE, bare: true },
    { name: 'REEL_GUIDE', text: REEL_GUIDE, bare: true }
  ]
  for (const { name, text: raw, bare } of texts) {
    const text = blanked(raw)
    const lineOf = index => text.slice(0, index).split('\n').length
    const key = bare ? String.raw`\b(${sliderNames})\b` : String.raw`\`(${sliderNames})\``
    const told = new Set()
    // A table whose second column is headed "Nature's value" (knobs.md, "Nature and its stand-ins") says
    // nature's value of every key it gives a number there
    const natureCells = []
    for (const table of text.matchAll(/^\| *[^|\n]+\| *Nature's value *\|.*\n\|[-| ]+\|\n((?:\|.*\n?)+)/gm)) {
      let at = table.index + table[0].length - table[1].length
      for (const row of table[1].split('\n')) {
        const cells = row.split('|')
        if (cells.length > 3) natureCells.push([at + cells[0].length + cells[1].length + 2, at + cells[0].length + cells[1].length + 2 + cells[2].length])
        at += row.length + 1
      }
    }
    const inNatureCell = index => natureCells.some(([from, to]) => index >= from && index < to)
    // A key with a number beside it: "`key` N", "`key` = N", or with what is said of the number at once,
    // "`key`, N by default", "`key` (N at most, the default)"
    const beside = new RegExp(String.raw`(\bthe default\s+)?${key}( = |: |, | \(|\s+)(${NUMBER})(${UNIT})?(?![\w.]*[\w])`, 'g')
    for (const match of text.matchAll(beside)) {
      const [whole, theDefault, setting, link, written, unit] = match
      const spec = SLIDERS[setting]
      const at = match.index + whole.length
      // What is said of the number: the words after it up to the clause's end or the next key
      const rest = text.slice(at, at + 60)
      const end = rest.search(/[);|\n`]|\. /)
      const said = end < 0 ? rest : rest.slice(0, end)
      const isDefault = Boolean(theDefault) || new RegExp(DEFAULT_WORD).test(said)
      const isReal = inNatureCell(match.index) || /\b(?:Newton|nature's value|the real thing)\b|\(nature\b|= (?:real|nature)\b/.test(said)
      const isLeast = /\b(?:its least|its lowest|the least)\b/.test(said)
      const isMost = /\b(?:its most|its top|at most|the top|its highest)\b/.test(said)
      // A comma or a bracket between a key and a number is a list or an aside unless the words say the number
      if ((link === ', ' || link === ' (') && !isDefault && !isReal && !isLeast && !isMost) continue
      const value = numberOf(written)
      const percent = unit === '%'
      const where = `${name}:${lineOf(match.index)} "${whole.trim()}${said.trimEnd()}"`
      told.add(match.index + whole.length - written.length - (unit ?? '').length)
      factsHeld++
      if (isDefault) claimsHeld.default++
      if (isReal) claimsHeld.real++
      if (isLeast || isMost) claimsHeld.end++
      if (!within(value, percent, spec)) problem(`${where}: ${setting} runs from ${spec.min} to ${spec.max}, so the guide gives a value it cannot take`)
      if (isDefault && !same(value, percent, defaults[setting])) problem(`${where}: the default of ${setting} is ${defaults[setting]}`)
      if (isReal && !same(value, percent, spec.real)) problem(`${where}: nature's value of ${setting} is ${spec.real === undefined ? 'not in its spec' : spec.real}`)
      if (isLeast && !same(value, percent, spec.min)) problem(`${where}: the least of ${setting} is ${spec.min}`)
      if (isMost && !same(value, percent, spec.max)) problem(`${where}: the most of ${setting} is ${spec.max}`)
    }
    // A choice's option written beside its key is one of its options, and the default where the words say so
    const choiceNames = choiceKeys.join('|')
    const chose = new RegExp(String.raw`${bare ? String.raw`\b(${choiceNames})\b` : String.raw`\`(${choiceNames})\``}( = |: |, | is |\s+)"([^"\n]+)"`, 'g')
    for (const match of text.matchAll(chose)) {
      const [whole, setting, , option] = match
      const { options } = SLIDERS[setting]
      const said = text.slice(match.index + whole.length, match.index + whole.length + 40).split(/[);|\n`]|\. /)[0]
      const where = `${name}:${lineOf(match.index)} "${whole}${said.trimEnd()}"`
      factsHeld++
      if (!options.includes(option)) problem(`${where}: "${option}" is no option of ${setting} (${options.join(', ')})`)
      else if ((new RegExp(DEFAULT_WORD).test(said) || /\bunless set\b/.test(said)) && options[defaults[setting]] !== option) problem(`${where}: the default of ${setting} is "${options[defaults[setting]]}"`)
    }
    // A number called a default with no key beside it
    const loose = [
      new RegExp(String.raw`\bdefault (?:\`\w+\` )?(${NUMBER})(?!D\b)`, 'g'),
      new RegExp(String.raw`(${NUMBER})(?:${UNIT})?,? \(?${DEFAULT_WORD}`, 'g')
    ]
    for (const pattern of loose) {
      for (const match of text.matchAll(pattern)) {
        const start = match.index + match[0].indexOf(match[1])
        if (told.has(start)) continue
        problem(`${name}:${lineOf(match.index)} "${match[0]}" tells a default with no key beside it, which nothing holds: write it beside its key (\`key\` N, the default) or leave the number to describe`)
      }
    }
  }
  for (const [setting, spec] of Object.entries(SLIDERS)) {
    for (const match of spec.hint.matchAll(/(-?\d+(?:\.\d+)?)%? = (?:real|nature|Newton)\b/g)) {
      factsHeld++
      claimsHeld.real++
      if (!same(Number(match[1]), match[0].includes('%'), spec.real)) problem(`the hint of ${setting} says "${match[0]}", and its spec's real value is ${spec.real}`)
    }
  }
  if (factsHeld < 300) problem(`only ${factsHeld} numbers beside a key were read in the guides; update this check`)
}

if (process.argv.includes('--keys')) {
  const list = (title, names) => console.log(`${title} (${names.length}): ${names.join(' ')}\n`)
  list('Sliders', sliderKeys)
  list('Switches', switchKeys)
  list('Colours', settingColorKeys)
  list('Shapes', shapeKeys)
  list('Other settings', otherKeys)
  list('Kept per device, not in presets or films', DEVICE_KEYS)
  list('Choices (sliders over their options)', choiceKeys)
  list('Words', textKeys)
  list('Presets', presetNames)
}

// What the Nature preset changes, and the looks it keeps: the stand-ins (real 'none') whose default still
// draws. A knob draws while it is not 0 and every entry of its gate is open in Nature (readGate); a gate says what the code needs as far as its spec says it, each held to the picture by
// scripts/gates.mjs (C3)
if (process.argv.includes('--nature')) {
  const isOn = value => value === true || (typeof value === 'number' && value !== 0) || (typeof value === 'string' && value !== '')
  const shown = (key, value) => SLIDERS[key] ? SLIDERS[key].format(value) : JSON.stringify(value)
  const named = key => `${key} (${SLIDERS[key]?.label ?? 'switch'}, ${SLIDERS[key]?.category ?? PLAIN_SETTING_CATEGORIES[key]})`
  // What keeps a knob from acting in Nature: the entries of its gate that are shut
  const waits = key => (SLIDERS[key]?.gate ?? []).filter(entry => !readGate(entry).some(needed => isOn(nature[needed.key]) === needed.on))
  const moved = Object.keys(nature).filter(key => JSON.stringify(nature[key]) !== JSON.stringify(defaults[key]))
  const acting = moved.filter(key => waits(key).length === 0)
  console.log(`Nature leaves Default in ${moved.length} keys, Default's value first; the gates of ${acting.length} are open in Nature as it stands:`)
  for (const key of acting) console.log(`  ${named(key)}: ${shown(key, defaults[key])} → ${shown(key, nature[key])}`)
  console.log('and these wait for what their gate names:')
  for (const key of moved.filter(key => !acting.includes(key))) console.log(`  ${named(key)}: ${shown(key, defaults[key])} → ${shown(key, nature[key])}, until ${waits(key).join(' and ')}`)
  const standIns = sliderKeys.filter(key => SLIDERS[key].real === 'none')
  const draws = standIns.filter(key => nature[key] !== 0 && waits(key).length === 0)
  console.log(`\nThe stand-ins (real 'none') whose default still draws in Nature, ${draws.length} of ${standIns.length}: the looks it keeps`)
  for (const key of draws) console.log(`  ${named(key)}: ${shown(key, nature[key])}`)
  for (const key of standIns.filter(key => !draws.includes(key))) {
    console.log(`  not drawing: ${named(key)}: ${shown(key, nature[key])}, ${nature[key] === 0 ? 'which draws nothing' : `until ${waits(key).join(' and ')}`}`)
  }
  console.log(`${sliderKeys.filter(key => SLIDERS[key].real === undefined).length} sliders more give nature no value: the picture's own measures, as Default has them\n`)
}

if (problems.length > 0) {
  console.log(`${problems.length} problem${problems.length === 1 ? '' : 's'}:`)
  for (const text of problems) console.log(`  - ${text}`)
  process.exit(1)
}
console.log(`Every knob is within reach: ${sliderKeys.length} sliders (${choiceKeys.length} of them choices), ${switchKeys.length} switches, ${settingColorKeys.length} colours, ${shapeKeys.length} shapes, ${textKeys.length} text, ${otherKeys.length} other settings, ` +
  `${presetNames.length} presets. ` +
  `Every slider says its unit (${new Set(Object.values(SLIDERS).map(spec => spec.unit)).size} units), ${Object.values(SLIDERS).filter(spec => spec.real !== undefined).length} say nature's value, ${Object.values(SLIDERS).filter(spec => spec.gate).length} what they need to act; a category's keys with unit, real and default are at most ${widestCategory.tokens} tokens (${widestCategory.id}). ` +
  `The scene reads ${sceneReads.length} settings, all of them settable; the knobs map names every one. ` +
  `A script says all of it in ${SCRIPT_WORDS.length} words. Every film of films/ plans (${filmsPlanned}). ` +
  `A fractal film falls into ${Object.keys(FRACTAL_TARGETS).length} targets in ${Object.keys(FRACTAL_PALETTES).length} palettes, ` +
  `moves ${FRACTAL_TRACK_KEYS.length} values along keyframes, and its script has ${FRACTAL_SCRIPT_WORDS.length} words.`)
console.log(`The guides say what the code does: their ${recipesPlanned} recipes plan without a note, and every name a description gives a setting by is a label.`)
console.log(`Each fact has one home: the ${factsHeld} values the guides and the hints give beside a key stand on its slider, and the ${claimsHeld.default} they call its default, the ${claimsHeld.real} nature's value and the ${claimsHeld.end} its end are that.`)
