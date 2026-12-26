// The sound of films/dead_stars/dead_stars.json: pulsars at the rates they really turn at. Every sound but the blast's is
// a pulsar's: one knock a turn, so a slow one is heard as a beat and a fast one as a note. The film that is published has
// no voice (the operator, 26.12.2026): its lines are its subtitles.
//   node films/dead_stars/sound.mjs           writes out/dead_stars_sound.wav, for the render, and the page's copy
//   node films/dead_stars/sound.mjs narrator  the same under a voice of voice.mjs, mixed first (voice.mjs mix narrator):
//                                             out/dead_stars_narrator_sound.wav, which the page is not given
// Its seconds are the marks the clips leave (space.mjs check), so it is run again whenever a clip's timing moves.
//   hum          clip 1: PSR J1748-2446ad, 716.36 turns a second
//   blast        clip 3: a low thump; no pulsar, and nothing would be heard in space
//   say:skater   clip 5: the core's own turns, 19 times faster as it shrinks, then the Crab's 29.95 a second (crab)
//   knock:n      clip 7: the beam's passes over the Earth
//   beat:n       clip 8: CP 1919, a pulse every 1.337 s
//   spinup       clip 9: from 30 turns a second to 716, the counter's own sum
//   clocks       clip 10: the record's fourteen, each at its period
import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { attachAudio } from '../../scripts/films.mjs'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const film = path.join(root, 'films', 'dead_stars')
const RATE = 48000
const TAU = 2 * Math.PI
const VOICE = process.argv[2] ?? ''
// The narrator paces the film itself, another voice a reel of its own
const OF_VOICE = VOICE && VOICE !== 'narrator' ? '_' + VOICE : ''
const reel = JSON.parse(fs.readFileSync(path.join(film, OF_VOICE ? `voices/${VOICE}.json` : 'dead_stars.json'), 'utf8'))
// How much louder a pulsar that would lie under a voice is with no voice over it
const ALONE = VOICE ? 1 : 1.8
const smooth = u => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v) }
const span = (from, to, rise, fall, t) => smooth((t - from) / rise) * (1 - smooth((t - to + fall) / fall))

// ---- the clips' marks, at the reel's seconds ----
const space = path.join(root, '.claude', 'skills', 'space-scene', 'scripts', 'space.mjs')
// The lines' seconds and their words', as the reel holds them
const paced = { lines: {}, cues: {}, words: {} }
for (const clip of reel.clips) for (const part of Object.keys(paced)) Object.assign(paced[part], clip.input?.[part])
const { lines, cues } = paced
fs.mkdirSync(path.join(film, 'out'), { recursive: true })
const lengths = path.join(film, 'out', `dead_stars${OF_VOICE}_lines.json`)
fs.writeFileSync(lengths, JSON.stringify(paced))
const marks = {}
const starts = {}
let at = 0
let length = 0
for (const clip of reel.clips) {
  const told = execFileSync(process.execPath, [space, 'check', path.join(root, clip.film), '--input', lengths], { cwd: root, encoding: 'utf8' })
  const seconds = +/The film: ([\d.]+) s/.exec(told)[1]
  at += length - (clip.transition?.kind === 'dissolve' ? clip.transition.seconds : 0)
  length = seconds
  starts[path.basename(clip.film, '.js')] = [at, at + seconds]
  for (const [, name, second] of (/Marks: (.*)/.exec(told)?.[1] ?? '').matchAll(/([^,]+?) ([\d.]+) s(?:, |$)/g)) marks[name] ??= at + +second
}
const TOTAL = at + length

// ---- the sound ----
const frames = Math.ceil(TOTAL * RATE)
const left = new Float32Array(frames)
const right = new Float32Array(frames)
// A pulsar's train as a note: one narrow pulse a turn, a bell of `width` turns, its strength at each second
function train (from, to, rate, gain, width = 0.055, pan = 0, tone = 0) {
  let phase = 0
  for (let i = Math.max(0, Math.round(from * RATE)); i < Math.min(frames, Math.round(to * RATE)); i++) {
    const t = i / RATE
    const turns = rate(t)
    phase = (phase + turns / RATE) % 1
    const strength = gain(t)
    if (strength <= 0) continue
    // Partials of the bell up to 6 kHz: the pulse itself, with no edge a sampled one has
    let v = 0
    const most = Math.min(28, Math.floor(6000 / Math.max(turns, 1)))
    for (let k = 1; k <= most; k++) v += Math.exp(-2 * (Math.PI * k * width) ** 2) * Math.cos(TAU * k * phase)
    v *= strength * (5 * width)
    left[i] += v * (1 - Math.max(0, pan))
    right[i] += v * (1 + Math.min(0, pan))
  }
}
// One knock: a short low drum with a click at its head
function knock (second, gain, pitch = 92, pan = 0, length = 0.32) {
  const from = Math.round(second * RATE)
  for (let i = 0; i < length * RATE && from + i < frames; i++) {
    const t = i / RATE
    const drum = Math.sin(TAU * (pitch * t + 0.9 * (1 - Math.exp(-t * 38)))) * Math.exp(-t * 15)
    const click = Math.sin(TAU * pitch * 11 * t) * Math.exp(-t * 190) * 0.35
    const v = gain * (drum + click) * Math.min(1, t * 1500)
    left[from + i] += v * (1 - Math.max(0, pan))
    right[from + i] += v * (1 + Math.min(0, pan))
  }
}
// The note of clip 1: loud before the first line, then under it, gone with the clip
const [one, oneEnd] = starts['01_pulse']
train(one, oneEnd + 0.4, () => 716.35556, t => (t < marks['say:hook'] - 0.1 ? 0.85 : 0.85 - (0.85 - 0.18 * ALONE) * smooth((t - marks['say:hook'] + 0.1) / 0.5)) * span(one, oneEnd + 0.4, 0.04, 0.9, t))
// The blast
{
  let seed = 7
  const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1 }
  let low = 0
  const from = Math.round(marks.blast * RATE)
  for (let i = 0; i < 4 * RATE && from + i < frames; i++) {
    const t = i / RATE
    low += (noise() - low) * 0.018
    const v = Math.min(1, t * 60) * (0.55 * Math.sin(TAU * (34 * t + 26 * (1 - Math.exp(-t * 3)))) * Math.exp(-t * 1.5) + 2.6 * low * Math.exp(-t * 1.1))
    left[from + i] += v
    right[from + i] += v
  }
}
// Clip 5: the same sum the core's turns are (05_skater.js), told 6 times faster so its first turns are heard at all; then
// the Crab
{
  const start = marks['say:skater']
  const cue = (word, share) => start + (cues.skater?.[word] ?? lines.skater * share)
  const from = cue('ядро', 0.09)
  const till = cue('груди', 0.52) + 0.2
  const radius = t => 7 * (1.6 / 7) ** smooth((t - from) / (till - from))
  let phase = 0.4
  for (let t = starts['05_skater'][0]; t < marks.crab; t += 1 / 480) {
    phase += 6 * 0.08 * (7 / radius(t)) ** 2 / 480
    if (phase >= 1) { phase -= 1; knock(t, 0.4, 96, 0, 0.2) }
  }
  const end = starts['05_skater'][1]
  train(marks.crab, end, () => 29.9469, t => 0.3 * ALONE * span(marks.crab, end, 0.3, 0.5, t), 0.02)
}
for (const [name, second] of Object.entries(marks)) {
  if (name.startsWith('knock:')) knock(second, 0.7)
  if (name.startsWith('beat:')) knock(second, 0.6, 120, 0.2)
}
// Clip 9: the counter's sum (09_spinup.js), its note held to the clip's end
{
  const from = marks.spinup + (cues.mill?.['поток'] ?? lines.mill * 0.09)
  const top = marks.radio - 0.25
  const end = starts['09_spinup'][1]
  train(marks.spinup, end, t => 30 * (716.35556 / 30) ** smooth((t - from) / (top - from)), t => (0.24 * ALONE + (0.74 - 0.24 * ALONE) * smooth((t - marks['say:mill'] - lines.mill) / 0.3)) * span(marks.spinup, end, 0.6, 0.35, t), 0.05)
}
// Clip 10: the fourteen, each a tone and a place of its own, quiet under the lines, louder at the end
{
  const PERIODS = [0.829946, 0.263377, 0.388486, 0.089328, 0.253065, 0.530661, 0.033392, 3.745539, 0.71452, 0.538469, 0.557953, 0.358745, 0.226519, 0.387692]
  const from = marks.clocks
  const end = starts['10_map'][1]
  const record = marks['say:record']
  const home = marks['say:home'] + lines.home
  const level = t => ALONE * (0.07 * (1 - 0.65 * smooth((t - record) / 0.6) * (1 - smooth((t - marks['say:home'] + 0.3) / 0.6))) + 0.09 * smooth((t - home) / 0.5)) * span(from, end, 0.3, 1.4, t)
  PERIODS.forEach((period, i) => {
    const pitch = 262 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31][(i * 5) % 14] / 12)
    const fast = period < 0.1 ? 0.35 : 1
    for (let t = from; t < end; t += period) {
      const start = Math.round(t * RATE)
      const gain = level(t) * fast
      const pan = ((i * 3) % 14) / 7 - 0.93
      for (let j = 0; j < 0.28 * RATE && start + j < frames; j++) {
        const u = j / RATE
        const v = gain * Math.sin(TAU * pitch * u) * Math.exp(-u * 26) * Math.min(1, u * 900)
        left[start + j] += v * (1 - Math.max(0, pan))
        right[start + j] += v * (1 + Math.min(0, pan))
      }
    }
  })
}

// ---- the voice over it, when one is asked for ----
const voice = VOICE ? fs.readFileSync(path.join(film, 'out', `dead_stars${OF_VOICE}.wav`)) : Buffer.alloc(0)
let head = 12
while (VOICE && voice.toString('latin1', head, head + 4) !== 'data') head += 8 + voice.readUInt32LE(head + 4)
const said = i => { const p = head + 8 + i * 4; return p + 3 < voice.length ? [voice.readInt16LE(p) / 32768, voice.readInt16LE(p + 2) / 32768] : [0, 0] }
let peak = 0
for (let i = 0; i < frames; i++) {
  const [l, r] = said(i)
  left[i] = 0.92 * l + 0.75 * Math.tanh(left[i])
  right[i] = 0.92 * r + 0.75 * Math.tanh(right[i])
  peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
}
const data = Buffer.alloc(frames * 4)
const gain = 0.95 / Math.max(peak, 0.95)
for (let i = 0; i < frames; i++) { data.writeInt16LE(Math.round(left[i] * gain * 32767), i * 4); data.writeInt16LE(Math.round(right[i] * gain * 32767), i * 4 + 2) }
const header = Buffer.alloc(44)
header.write('RIFF', 0); header.writeUInt32LE(36 + data.length, 4); header.write('WAVEfmt ', 8); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(2, 22)
header.writeUInt32LE(RATE, 24); header.writeUInt32LE(RATE * 4, 28); header.writeUInt16LE(4, 32); header.writeUInt16LE(16, 34); header.write('data', 36); header.writeUInt32LE(data.length, 40)
const out = path.join(film, 'out', `dead_stars${VOICE && '_' + VOICE}_sound.wav`)
fs.writeFileSync(out, Buffer.concat([header, data]))
console.log(`Wrote ${out}: ${TOTAL.toFixed(1)} s, peak ${peak.toFixed(2)}`)
if (!VOICE) try {
  console.log(`Wrote ${attachAudio({ film: 'dead_stars', sound: out })}, the page's copy`)
} catch (error) {
  console.warn(`The page's copy of the sound was not made: ${error.message}`)
}
for (const [clip, [from, to]] of Object.entries(starts)) console.log(`${from.toFixed(2).padStart(7)} - ${to.toFixed(2)}  ${clip}`)
