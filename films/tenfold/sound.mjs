// The sound of films/tenfold/tenfold.json, laid under the voice: a tone that falls as long as the frame grows and never
// gets lower (Shepard and Risset's), the ear's twin of a zoom that goes on and on. Its partials stand an octave apart
// under one still bell of loudness; each falls an octave every three seconds, the seconds a power of ten takes, so a new
// one has always come in at the top as the lowest goes out. Where the camera brakes to pass Andromeda the fall all but
// stops, and gathers again with it; where the frame lands on the survey it stops, and the partials stay as one open chord.
//   node films/tenfold/voice.mjs mix   the voice alone, first
//   node films/tenfold/sound.mjs       writes out/tenfold_sound.wav, for space_render, and the page's copy
// The seconds are the clip's own marks and keys (space.mjs check), so it is run again whenever its timing moves.
import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { attachAudio } from '../../scripts/films.mjs'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const film = path.join(root, 'films', 'tenfold')
const RATE = 48000
const TAU = 2 * Math.PI
const smooth = u => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v) }

const space = path.join(root, '.claude', 'skills', 'space-scene', 'scripts', 'space.mjs')
const told = execFileSync(process.execPath, [space, 'check', path.join(film, 'clips', '01_out.js'), '--input', path.join(root, 'films', 'voice', 'tenfold_lines.json')], { cwd: root, encoding: 'utf8' })
const TOTAL = +/The film: ([\d.]+) s/.exec(told)[1]
const marks = Object.fromEntries([...(/Marks: (.*)/.exec(told)?.[1] ?? '').matchAll(/([^,]+?) ([\d.]+) s(?:, |$)/g)].map(([, name, second]) => [name.trim(), +second]))
// The clip's own seconds: tenfold every three of them but past Andromeda, and still from the last
const { brakes, passes, leaves, gathers, slows, lands } = marks

const frames = Math.ceil(TOTAL * RATE)
const left = new Float32Array(frames)
const right = new Float32Array(frames)

// How far the tone has fallen by second t, in octaves
const pace = t => (1 - smooth((t - slows) / (lands - slows))) * (1 - 0.96 * smooth((t - brakes) / (passes - brakes)) * (1 - smooth((t - leaves) / (gathers - leaves)))) / 3
// How loud it is: up as the film begins, thin where nothing is on the frame, open over the survey, out with the picture
const loud = t => smooth(t / 1.5) * (1 - 0.45 * smooth((t - 21) / 2) * (1 - smooth((t - marks['say:first']) / 2))) *
  (1 - 0.35 * smooth((t - lands) / 4)) * (1 - smooth((t - TOTAL + 2) / 2))
const LOWEST = 32.7
const OCTAVES = 9
const MIDDLE = 3.1 // octaves above the lowest the bell stands at
const phases = new Float64Array(OCTAVES * 2)
let fallen = 0
for (let i = 0; i < frames; i++) {
  const t = i / RATE
  fallen += pace(t) / RATE
  const gain = 0.05 * loud(t)
  let l = 0
  let r = 0
  for (let k = 0; k < OCTAVES; k++) {
    const height = ((k - fallen) % OCTAVES + OCTAVES) % OCTAVES
    const bell = Math.exp(-0.5 * ((height - MIDDLE) / 1.35) ** 2) * smooth(height / 0.6) * smooth((OCTAVES - height) / 0.6)
    const pitch = LOWEST * 2 ** height
    // Two voices a little apart, one to each ear, beat slowly against each other
    for (const [side, off] of [[0, -0.35], [1, 0.35]]) {
      const at = k * 2 + side
      phases[at] = (phases[at] + (pitch + off) / RATE) % 1
      const v = bell * (Math.sin(TAU * phases[at]) + 0.18 * Math.sin(2 * TAU * phases[at]))
      if (side === 0) l += v
      else r += v
    }
  }
  left[i] += gain * (l + 0.3 * r)
  right[i] += gain * (r + 0.3 * l)
}
// A soft low knock as the camera passes the light
if (marks.ring !== undefined) {
  let phase = 0
  for (let i = Math.round(marks.ring * RATE); i < Math.min(frames, Math.round((marks.ring + 2.5) * RATE)); i++) {
    const s = i / RATE - marks.ring
    phase = (phase + (44 + 60 * Math.exp(-s / 0.05)) / RATE) % 1
    const v = 0.3 * smooth(s / 0.006) * Math.exp(-s / 0.5) * Math.sin(TAU * phase)
    left[i] += v
    right[i] += v
  }
}

// ---- under the voice ----
const wav = fs.readFileSync(path.join(film, 'out', 'tenfold.wav'))
let data = 12
while (wav.toString('latin1', data, data + 4) !== 'data') data += 8 + wav.readUInt32LE(data + 4)
const channels = wav.readUInt16LE(22)
const rate = wav.readUInt32LE(24)
if (rate !== RATE) throw new Error(`the voice is at ${rate} Hz, ${RATE} expected`)
const spoken = Math.floor(wav.readUInt32LE(data + 4) / (2 * channels))
let heard = 0
const out = Buffer.alloc(44 + frames * 4)
let peak = 0
for (let i = 0; i < frames; i++) {
  const v = i < spoken ? wav.readInt16LE(data + 8 + i * 2 * channels) / 32768 : 0
  // The fall gives way while a word is said
  heard = Math.max(Math.abs(v), heard * (1 - 1 / (0.35 * RATE)))
  const under = 1 - 0.45 * smooth(heard / 0.12)
  left[i] = v + left[i] * under
  right[i] = v + right[i] * under
  peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
}
const level = Math.min(1, 0.95 / peak)
out.write('RIFF', 0, 'latin1'); out.writeUInt32LE(36 + frames * 4, 4); out.write('WAVEfmt ', 8, 'latin1')
out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22); out.writeUInt32LE(RATE, 24)
out.writeUInt32LE(RATE * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34); out.write('data', 36, 'latin1'); out.writeUInt32LE(frames * 4, 40)
for (let i = 0; i < frames; i++) {
  out.writeInt16LE(Math.round(left[i] * level * 32767), 44 + i * 4)
  out.writeInt16LE(Math.round(right[i] * level * 32767), 46 + i * 4)
}
const file = path.join(film, 'out', 'tenfold_sound.wav')
fs.writeFileSync(file, out)
console.log(`Wrote ${path.relative(root, file)}: ${TOTAL} s, peak ${(peak * level).toFixed(2)}`)
console.log(`Wrote ${path.relative(root, attachAudio({ film: 'tenfold', sound: file }))}, the page's copy`)
