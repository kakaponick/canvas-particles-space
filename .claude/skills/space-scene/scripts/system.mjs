#!/usr/bin/env node
// The dry run of a star system (starSystem): what becomes of its bodies along a film, with no picture. The scene itself
// flies in Node on a shared pod, a minute of film in a few seconds. Run it from the checkout's root, before a tracer:
//
//   node .claude/skills/space-scene/scripts/system.mjs <film.json | film.js | films/<film>> [--at 0,2.5,8]
//   node .claude/skills/space-scene/scripts/system.mjs "<preset>" [seconds, 60 unless told] [--at 0,2.5,8]
//
// A line a body: how near and how far it comes to what it goes round, in black hole radii, and the film's seconds a turn
// takes it, or of one that passes once when it is nearest; the share of the time its middle is in the frame, and its
// disc's radius there, smallest and largest, in shares of the frame's short side; and what took it, at which second, if
// anything did. --at tells where each stands at those seconds as if no hole bent its light: across and down in shares of
// the frame, before the centre or behind it. One behind a hole is drawn farther out than told. Of a reel every clip that
// holds a system is flown. A film of { "duration", "warmup": 0, "settings": { "starSystem": [...] } } tries a list alone.
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { sceneOf } from '../../../../scripts/laws/stand_in.mjs'
import { podFirst } from '../../../../scripts/pod_first.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..')
const FPS = 60

const words = process.argv.slice(2)
const flag = words.indexOf('--at')
const [, times] = flag < 0 ? [] : words.splice(flag, 2)
const [given, seconds = '60'] = words
const at = (times ?? '').split(',').filter(Boolean).map(Number)
if (!given || at.some(second => !(second >= 0)) || !(Number(seconds) > 0)) {
  console.error('system.mjs <film.json | film.js | films/<film> | "<preset>"> [seconds] [--at 0,2.5,8]')
  process.exit(2)
}
podFirst(import.meta.url, { page: false })

const source = file => JSON.stringify(path.join(root, 'src', file).replaceAll(path.sep, '/'))
const { build } = createRequire(path.join(root, 'package.json'))('esbuild')
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'space-system-'))
const bundle = path.join(folder, 'scene.mjs')
try {
  const modules = { scene: 'lib/scene.ts', merger_attach: 'lib/merger_attach.ts', camera_pose: 'lib/camera_pose.ts', film: 'lib/film.ts', film_script: 'lib/film_script.ts', star_system: 'lib/star_system.ts', units: 'lib/units.ts', particle_store: 'store/particle_store.ts', hole_stead: 'lib/hole_stead.ts' }
  await build({
    stdin: { contents: Object.entries(modules).map(([name, file]) => `export * as ${name} from ${source(file)}`).join('\n'), resolveDir: root, loader: 'ts' },
    absWorkingDir: root, bundle: true, format: 'esm', platform: 'node', outfile: bundle, logLevel: 'error'
  })
  const m = await import(pathToFileURL(bundle).href)
  const films = filmsOf(m)
  let flown = 0
  for (const { name, film } of films) {
    const plan = m.film.planFilm(film)
    const lists = [plan.settings.starSystem, ...plan.tracks.filter(({ key }) => key === 'starSystem').flatMap(({ words }) => words)]
    if (lists.every(list => list === '')) continue
    if (name) console.log(`${name}:`)
    await fly(m, plan)
    flown++
  }
  if (flown === 0) console.log(films.length > 1 ? 'No clip of it holds a star system.' : 'No body: starSystem is empty through it.')
} finally {
  fs.rmSync(folder, { recursive: true, force: true })
}

// The films the line names: a file, the film of a folder (meta.json), each clip of a reel, or a preset alone
function filmsOf (m) {
  const meta = path.join(root, given, 'meta.json')
  const file = fs.existsSync(meta) ? path.join(given, JSON.parse(fs.readFileSync(meta, 'utf8')).film) : given
  if (!fs.existsSync(path.join(root, file))) return [{ film: { duration: Math.max(Number(seconds), ...at), warmup: 0, preset: given } }]
  const read = (name, input) => {
    const text = fs.readFileSync(path.join(root, name), 'utf8')
    return /\.[cm]?js$/i.test(name) ? m.film_script.writeFilm(text, input).film : JSON.parse(text)
  }
  const film = read(file)
  return film.clips ? film.clips.map(clip => ({ name: clip.name ?? clip.film, film: read(clip.film, clip.input) })) : [{ film }]
}

async function fly (m, plan) {
  const { width, height, duration } = plan
  const settings = plan.settings
  // A hole stands at the centre, or what is in its stead. Else the first body does
  const holds = () => settings.blackHoleSize > 0
  const frames = Math.round(duration * FPS)
  const short = Math.min(width, height)
  m.film.applyTracks(plan, 0)
  // The field moves no body: it is left out, and a step costs what the bodies do
  const { scene, input } = sceneOf(m, { ...settings, fieldEnabled: false }, { width, height })
  const advance = (time, dt) => {
    m.film.applyTracks(plan, time)
    input.settings = { ...settings, fieldEnabled: false }
    scene.advance(dt, input)
  }
  for (let step = 0; step < plan.warmup * FPS; step++) advance(0, 1 / FPS)

  // Where the camera draws a place of the system, in shares of the frame, how far ahead of the camera it is, and how large
  // a radius of the hole is there, in shares of the short side. Places are counted from the hole's anchor, in the
  // Schwarzschild radii of a hole of Black Hole Size, or of Lattice Unit, No Hole with none
  const seen = { x: 0, y: 0, depth: 0 }
  const pose = new Float64Array(12)
  const drawn = ([x, y, z]) => {
    const { step, composite, earth } = scene.frame
    // A flight round the real Earth gives the scene its size by its height (standEarth of earth.ts)
    const radius = earth.flies ? earth.shadow : (settings.blackHoleSize > 0 ? settings.blackHoleSize / 100 : settings.gridLatticeUnit) * short
    const unit = radius / m.units.SHADOW_RADII
    const pivot = m.camera_pose.pivotOf(settings)
    const perPixel = pivot / step.focal
    m.camera_pose.cameraPose(
      step.cameraYaw, step.cameraPitch, step.cameraRoll, step.cameraLookYaw, step.cameraLookPitch, step.cameraMoveRight, step.cameraMoveUp, step.cameraMoveIn, pivot, pose
    )
    m.camera_pose.lookAt(
      pose, step.vanishX, step.vanishY,
      (settings.blackHoleX * width - step.vanishX + x * unit) * perPixel, (settings.blackHoleY * height - step.vanishY + y * unit) * perPixel, pivot + z * unit * perPixel,
      pivot, step.focal, seen
    )
    const { zoomX, zoomY, cameraZoom } = composite
    return {
      x: (zoomX + (seen.x - zoomX) * cameraZoom) / width,
      y: (zoomY + (seen.y - zoomY) * cameraZoom) / height,
      depth: seen.depth,
      radius: seen.depth > 0 ? radius * pivot / seen.depth * cameraZoom / short : 0
    }
  }

  const told = new Map()
  const lines = []
  for (let frame = 0; frame <= frames; frame++) {
    const time = frame / FPS
    advance(time, frame === 0 ? 0 : m.film.filmSpeed(plan, time) / FPS)
    const { system } = scene.measure()
    if (!system) continue
    const list = m.star_system.readStarSystem(settings.starSystem)
    const moment = at.some(second => Math.abs(second - time) < 0.5 / FPS) ? [] : null
    const middle = drawn(system.centre)
    system.bodies.forEach((body, index) => {
      const one = told.get(body.name) ?? told.set(body.name, { near: Infinity, nearest: 0, far: 0, turned: 0, along: null, there: 0, inside: 0, small: Infinity, big: 0, end: '' }).get(body.name)
      one.passes = list[index].eccentricity >= 1
      one.stead = body.stead
      one.round = body.stead !== 'orbit' ? '' : list[index].round || (holds() ? 'the centre' : index === 0 ? '' : system.bodies[0].name)
      if (body.taken) {
        one.end ||= `taken by ${body.taken} at ${time.toFixed(1)} s`
        one.along = null
        return
      }
      one.end = ''
      const place = drawn(body.place)
      const radius = body.radius * place.radius / m.units.SHADOW_RADII
      one.there++
      if (place.depth > 0 && place.x > 0 && place.x < 1 && place.y > 0 && place.y < 1) {
        one.inside++
        one.small = Math.min(one.small, radius)
        one.big = Math.max(one.big, radius)
      }
      moment?.push(`${body.name} ${place.depth > 0 ? `${place.x.toFixed(2)}, ${place.y.toFixed(2)} ${place.depth > middle.depth ? 'behind' : 'before'}` : 'past the camera'}`)
      if (one.round === '') return
      const up = system.bodies.find(other => other.name === one.round)
      if (up?.taken) return
      const away = body.place.map((value, axis) => value - (up ? up.place : system.centre)[axis])
      const distance = Math.hypot(...away)
      if (distance / m.units.SHADOW_RADII < one.near) {
        one.near = distance / m.units.SHADOW_RADII
        one.nearest = time
      }
      one.far = Math.max(one.far, distance / m.units.SHADOW_RADII)
      if (one.along) one.turned += Math.acos(Math.min(Math.max(away.reduce((sum, value, axis) => sum + value * one.along[axis], 0) / distance / Math.hypot(...one.along), -1), 1))
      one.along = away
    })
    if (moment) lines.push(`  ${time.toFixed(1)} s: ${settings.blackHoleSize > 0 ? `the hole ${middle.x.toFixed(2)}, ${middle.y.toFixed(2)}; ` : ''}${moment.join('; ')}`)
  }
  console.log(`${duration} s${plan.warmup > 0 ? `, after ${plan.warmup} s of warm-up` : ''}`)
  for (const [name, one] of told) {
    const turns = one.turned / (2 * Math.PI)
    const orbit = one.stead !== 'orbit' ? `in the ${one.stead === 'main' ? 'hole' : 'second hole'}'s place` : one.round === '' ? 'at the centre' : one.passes ? `passes ${one.round}, nearest at ${one.nearest.toFixed(1)} s, ${one.near.toFixed(2)} radii off` : `round ${one.round}, ${one.near.toFixed(2)} to ${one.far.toFixed(2)} radii${turns >= 0.5 ? `, a turn in ${(one.there / FPS / turns).toFixed(1)} s` : ''}`
    const frame = one.inside === 0 ? 'never in the frame' : `in the frame ${Math.round(100 * one.inside / one.there)}% of the time, its radius ${(100 * one.small).toFixed(1)}% to ${(100 * one.big).toFixed(1)}% of the short side`
    console.log(`  ${name}: ${orbit}; ${frame}${one.end ? `; ${one.end}` : ''}`)
  }
  if (lines.length > 0) console.log(`On the frame, in shares across and down, nearer the camera than the centre (before) or farther (behind):\n${lines.join('\n')}`)
}
