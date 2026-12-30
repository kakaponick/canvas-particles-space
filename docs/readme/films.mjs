// The README's moving pictures of films: the film its own script makes, read from the README as it is printed, and a
// few seconds of each film of films/.
//
//   pnpm build && node docs/readme/films.mjs [name ...]    film-<name>.avif here, and film-<name>.webp, its still
//   node docs/readme/films.mjs --encode [name ...]         the same from what was drawn before
//
// A piece is drawn by the film server from the film as it stands, so one is drawn again when its film or the scene's
// look changes. Each goes round: its end dissolves into its start. The loops need an ffmpeg with libaom-av1.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { filmLengths } from '../../scripts/film_lengths.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..', '..')
const scratch = path.join(root, 'scratch', 'readme', 'films')
const SPACE = path.join(root, '.claude', 'skills', 'space-scene', 'scripts', 'space.mjs')

// Where in the film the piece starts and ends, in its seconds: one unbroken shot, the one that tells the film
const PIECES = {
  fourth_dimension: [41, 47],
  fourth_dimension_pop: [346, 352],
  engine_tour: [39, 45],
  scale: [107, 113],
  tenfold: [39, 44],
  dead_stars: [52, 57],
  flat_galaxy: [0.5, 5.5],
  sponge: [19, 24],
  it_wakes: [11, 16]
}
const SEAM = 0.6
const RATE = 15
// Twice the width each has on the page; the script's film, the largest, less than twice
const WIDTHS = { script: 960, wide: 784, tall: 300 }
const CRF = { script: 46, wide: 44, tall: 36 }
// The foot of a tall film is left for its subtitles, and is empty without them
const CROP = { script: '', wide: '', tall: 'crop=iw:ih*0.78:0:ih*0.04,' }

const encodeOnly = process.argv.includes('--encode')
const names = process.argv.slice(2).filter(word => word !== '--encode')
const wanted = names.length > 0 ? names : ['script', ...Object.keys(PIECES)]
fs.mkdirSync(scratch, { recursive: true })
const { scenes } = await filmLengths(root)

const run = (command, args) => execFileSync(command, args, { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] })
const readJson = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'))

/** The script the README prints, which it says makes this film */
function printedScript () {
  const [, script] = /```js\r?\n(film\([\s\S]*?)```/.exec(fs.readFileSync(path.join(root, 'README.md'), 'utf8'))
  return script
}

/** The one clip of a reel that holds the piece, cut to it */
function piece (name) {
  const [start, end] = PIECES[name]
  const { clips, ...reel } = readJson(`films/${name}/${name}.json`)
  // A film of one clip has no scenes told
  const starts = scenes[name] ?? [{ start: 0 }]
  const at = starts.findLastIndex(scene => scene.start <= start)
  const { transition: _, ...clip } = clips[at]
  const from = (clip.from ?? 0) + start - starts[at].start
  // A subtitle is too small to read on a tall piece, and a film's is in its own language
  const subtitles = reel.size === 'vertical' ? false : reel.subtitles
  return { ...reel, fps: 30, subtitles, clips: [{ ...clip, from, to: from + end - start }] }
}

for (const name of wanted) {
  const script = name === 'script'
  const film = path.join(scratch, script ? 'script.js' : `${name}.json`)
  const reel = script ? null : piece(name)
  fs.writeFileSync(film, script ? printedScript() : JSON.stringify(reel))
  const mp4 = path.join(scratch, `${name}.mp4`)
  if (!encodeOnly) run(process.execPath, [SPACE, 'render', path.relative(root, film), path.relative(root, mp4), 'high'])

  const kind = script ? 'script' : reel.size === 'vertical' ? 'tall' : 'wide'
  const seconds = script ? 0 : PIECES[name][1] - PIECES[name][0]
  const sized = `fps=${RATE},${CROP[kind]}scale=${WIDTHS[kind]}:-2:flags=lanczos`
  // The script's film starts and ends in black, a seam of its own
  const round = script
    ? `[0]${sized}`
    : `[0]${sized},split[a][b];[a]trim=start=${SEAM},setpts=PTS-STARTPTS[body];[b]trim=end=${SEAM},setpts=PTS-STARTPTS[head];` +
      `[body][head]xfade=duration=${SEAM}:offset=${seconds - 2 * SEAM}`
  const avif = path.join(here, `film-${name}.avif`)
  run('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-filter_complex', round, '-c:v', 'libaom-av1', '-crf', String(CRF[kind]),
    '-cpu-used', '5', '-row-mt', '1', '-threads', '6', '-pix_fmt', 'yuv420p10le', '-loop', '0', avif])
  const webp = path.join(here, `film-${name}.webp`)
  run('ffmpeg', ['-v', 'error', '-y', '-ss', String(script ? 8 : seconds / 2), '-i', mp4, '-frames:v', '1', '-vf',
    `${CROP[kind]}scale=${WIDTHS[kind]}:-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', '82', webp])
  console.log(`${name}: ${Math.round(fs.statSync(avif).size / 1024)} KB, its still ${Math.round(fs.statSync(webp).size / 1024)} KB`)
}
