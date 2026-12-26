// The sound of films/sponge/sponge.json, which has no voice: its lines are read, as subtitles. A step of the cut is a low knock, and the note over it is
// higher by the ratio its cubes are smaller; the dive is a tone that rises as long as it lasts and never gets higher
// (Shepard and Risset's), as the holes are ever smaller; and when nothing is left there is no sound.
//   node films/sponge/sound.mjs   writes out/sponge_sound.wav, for space_render, and the page's copy
// The seconds are the clips' own marks (space.mjs check), so it is run again whenever their timing moves.
import { Buffer } from 'node:buffer'
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { attachAudio } from '../../scripts/films.mjs'

const run = promisify(execFile)
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const film = path.join(root, 'films', 'sponge')
const RATE = 48000
const TAU = 2 * Math.PI
const smooth = u => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v) }

// ---- the clips' marks, at the reel's seconds ----
const space = path.join(root, '.claude', 'skills', 'space-scene', 'scripts', 'space.mjs')
const { clips } = JSON.parse(fs.readFileSync(path.join(film, 'sponge.json'), 'utf8'))
const inputs = fs.mkdtempSync(path.join(os.tmpdir(), 'sponge-'))
const told = await Promise.all(clips.map((clip, index) => {
  const input = path.join(inputs, `${index}.json`)
  fs.writeFileSync(input, JSON.stringify(clip.input ?? {}))
  return run(process.execPath, [space, 'check', path.join(root, clip.film), '--input', input], { cwd: root })
})).finally(() => fs.rmSync(inputs, { recursive: true, force: true }))
const marks = {}
const ends = {}
let at = 0
let length = 0
clips.forEach((clip, index) => {
  const text = told[index].stdout
  at += length - (clip.transition?.kind === 'dissolve' ? clip.transition.seconds : 0)
  length = +/The film: ([\d.]+) s/.exec(text)[1]
  ends[path.basename(clip.film, '.js')] = at + length
  for (const [, name, second] of (/Marks: (.*)/.exec(text)?.[1] ?? '').matchAll(/([^,]+?) ([\d.]+) s(?:, |$)/g)) marks[name.trim()] ??= at + +second
})
const TOTAL = at + length
const second = name => {
  if (!(name in marks)) throw new Error(`No mark ${name} among: ${Object.keys(marks).join(', ')}`)
  return marks[name]
}

const frames = Math.ceil(TOTAL * RATE)
const left = new Float32Array(frames)
const right = new Float32Array(frames)
const lay = (from, seconds, sound, pan = 0) => {
  const start = Math.round(from * RATE)
  for (let i = 0; i < seconds * RATE && start + i < frames; i++) {
    const v = sound(i / RATE)
    left[start + i] += v * (1 - Math.max(0, pan))
    right[start + i] += v * (1 + Math.min(0, pan))
  }
}
const knock = (from, gain = 0.34) => {
  let phase = 0
  lay(from, 1.6, s => { phase += (46 + 85 * Math.exp(-s / 0.04)) / RATE; return gain * smooth(s / 0.004) * Math.exp(-s / 0.33) * Math.sin(TAU * phase) })
}
const bell = (from, pitch, gain, seconds = 2.2, pan = 0) => lay(from, seconds, s =>
  gain * smooth(s / 0.006) * Math.exp(-s / (seconds / 4)) * (Math.sin(TAU * pitch * s) + 0.3 * Math.sin(TAU * 2.01 * pitch * s) * Math.exp(-s / 0.2)), pan)
const ROOT = 110

knock(second('fall'), 0.42)
for (let n = 1; n <= 5; n++) {
  knock(second('step:' + n), 0.4 - 0.04 * n)
  bell(second('step:' + n), ROOT * 3 ** (n / 2), 0.055)
}
for (let n = 2; n <= 4; n++) for (let k = 0; k < n; k++) bell(second('wall:' + n) + 0.09 * k, ROOT * 1.5 ** (n + k), 0.035, 1.8, k % 2 ? 0.5 : -0.5)
knock(second('pack'), 0.4)
{
  // The walls laid out: one chord opening upwards
  const from = second('flat')
  for (let k = 0; k < 6; k++) lay(from + 0.18 * k, 5, s => 0.022 * smooth(s / 0.8) * (1 - smooth((s - 3.2) / 1.8)) * Math.sin(TAU * ROOT * [1, 1.5, 2, 3, 4, 6][k] * s), k % 2 ? 0.4 : -0.4)
}
{
  const from = second('dive')
  const seconds = ends['05_dive'] - from + 0.2
  const OCTAVES = 9
  const phases = new Float64Array(OCTAVES)
  lay(from, seconds, s => {
    let v = 0
    for (let k = 0; k < OCTAVES; k++) {
      const height = (k + s / 2.4) % OCTAVES
      phases[k] = (phases[k] + 32.7 * 2 ** height / RATE) % 1
      v += Math.exp(-0.5 * ((height - 3.4) / 1.3) ** 2) * smooth(height / 0.6) * smooth((OCTAVES - height) / 0.6) * Math.sin(TAU * phases[k])
    }
    return 0.07 * v * smooth(s / 1.2) * smooth((seconds - s) / 0.5)
  })
}
{
  const from = second('coat')
  const seconds = second('gone') - from + 0.5
  // The paint: a wide fifth that swells, cut off as the sponge goes
  for (const [pitch, pan] of [[1, -0.4], [1.503, 0.4], [2.004, 0], [3.01, -0.2]]) lay(from, seconds, s => 0.03 * smooth(s / 2) * smooth((seconds - s) / 0.5) * Math.sin(TAU * ROOT * pitch * s), pan)
  knock(second('gone') + 0.55, 0.5)
}

let peak = 0
for (let i = 0; i < frames; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
const level = 0.8 / peak
const out = Buffer.alloc(44 + frames * 4)
out.write('RIFF', 0, 'latin1'); out.writeUInt32LE(36 + frames * 4, 4); out.write('WAVEfmt ', 8, 'latin1')
out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22); out.writeUInt32LE(RATE, 24)
out.writeUInt32LE(RATE * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34); out.write('data', 36, 'latin1'); out.writeUInt32LE(frames * 4, 40)
for (let i = 0; i < frames; i++) {
  out.writeInt16LE(Math.round(left[i] * level * 32767), 44 + i * 4)
  out.writeInt16LE(Math.round(right[i] * level * 32767), 46 + i * 4)
}
const file = path.join(film, 'out', 'sponge_sound.wav')
fs.writeFileSync(file, out)
console.log(`Wrote ${path.relative(root, file)}: ${TOTAL.toFixed(2)} s, peak ${(peak * level).toFixed(2)}`)
console.log(`Wrote ${path.relative(root, attachAudio({ film: 'sponge', sound: file }))}, the page's copy`)
