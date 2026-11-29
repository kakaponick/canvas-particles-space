// The narration of films/meditation_4d/meditation_4d.json, a reel: what is said is each clip's own LINES, and
// the words its picture answers to are the cues[line][word] it asks for, both read from the clips (linesOfReel).
// The voice is the author's of the video the reel unfolds ("Переход в 4D реальность, часть 3"): 12.8 s of her
// own calm speech, cut from 30.44 to 43.28 s of that video into films/voice/meditation_author_sample.wav (out of
// git), its words written word for word as large-v3 heard them. Fish Audio Drama 3 clones it on a rented
// machine (the film-voice skill); its licence is non-commercial.
//   RUNPOD_KEY_FILE=<key file> node scripts/drama3_pod.mjs meditation_4d author,author_b   speaks both builds
//   node films/meditation_4d/voice.mjs plan [voice]     lists the lines not yet spoken, asking no server
//   node films/meditation_4d/voice.mjs verify [voice]   shows where the words heard differ
//   node films/meditation_4d/voice.mjs mix [voice]      writes films/meditation_4d/out/meditation_4d.wav
// "author" paces the film's own reel; "author_b" is the same voice with the other build of the reel's key
// moment, which speak writes as its own reel in the film's voices/, so the two can be heard side by side.
// "questions", "evening" and "picture" are the same voice saying other texts over the same picture (texts.mjs):
//   RUNPOD_KEY_FILE=<key file> node scripts/drama3_pod.mjs meditation_4d questions,evening,picture
// each speak writing its own reel in voices/, paced by its takes, and each mix its own sound.
import process from 'node:process'
import { linesOfReel, voiceFilm } from '../../scripts/voice.mjs'
import { EVENING, PICTURE, QUESTIONS } from './texts.mjs'

const { lines, cues } = linesOfReel('meditation_4d')

// The delivery, in Drama 3's bracketed tags: the author's own calm for what she states, softer for the
// questions, and a build towards the reel's key moment, "так уже есть" and "Да будет так", in two takes
const CALM = '[calm, warm and unhurried]'
const ASK = '[softly, thoughtful]'
const TAG = {
  title: '[clear and inviting]',
  offer: ASK,
  how: ASK,
  life: ASK,
  do: '[gently, but firmly]',
  act: '[warm and encouraging]'
}
const BUILD = {
  a: {
    already: '[slowly, letting each word land] Всё то, о чём ты мечтаешь, всё то, чего ты хочешь, [a short pause, then quietly certain] так уже есть.',
    amen: '[quietly, with certainty] Да будет так.'
  },
  b: {
    already: '[warm, smiling] Всё то, о чём ты мечтаешь, всё то, чего ты хочешь, [softly, with wonder] так уже есть.',
    amen: '[slowly, almost a whisper] Да будет так.'
  }
}
// A build must say the line's own words: the words heard are checked against the line, not the build
const said = text => text.toLowerCase().replace(/ё/g, 'е').split(/[^\p{L}\p{N}]+/u).filter(Boolean)
const plain = text => text.replace(/\[[^\]]*\]\s*/g, '')
for (const [name, text] of Object.values(BUILD).flatMap(build => Object.entries(build))) {
  if (said(plain(text)).join(' ') !== said(lines[name]).join(' ')) throw new Error(`The build of "${name}" changes its words`)
}
const sayAs = build => (name, text) => BUILD[build][name] ?? `${TAG[name] ?? CALM} ${text}`

// The author's recording and its words, word for word as large-v3 hears them ("Пастулирование" is how she
// says it): 34.4 s of 4d-meditation.mp4 from 30.60 s, "Для практики" to "Да будет так", cut between words
const sample = {
  audio: 'films/voice/meditation_author_sample.wav',
  text: 'Для практики такого состояния начинай медитировать. Не на денежную купюру и не на звуки водопада, а на твою истинную реальность, на дыхание, на ощущения в теле. Медитация есть у меня в ленте, не ленись, сделай. Второе. Пастулирование. Манифестация твоих желаний. Всё то, о чём ты мечтаешь, всё то, чего ты хочешь, так уже есть. Так это и будет. Манифестация — это закрепление твоего состояния знанием. Да будет так!'
}
const servers = process.env.DRAMA3_SERVERS?.split(',').filter(Boolean) ?? []
// top_p 0.97 sounded far better than 0.8 in the benchmark (scripts/drama3_bench.mjs)
// Another text says every line the clips name and nothing else, and each of its cues pairs a word the clip asks
// for with a word of its own line, in the order the line says them
function checked (title, text) {
  const names = Object.keys(lines)
  const missing = names.filter(name => !(name in text.lines))
  const extra = Object.keys(text.lines).filter(name => !names.includes(name))
  if (missing.length + extra.length > 0) throw new Error(`${title}: lines missing ${missing.join(', ') || '-'}, not in the film ${extra.join(', ') || '-'}`)
  for (const [name, pairs] of Object.entries(text.cues)) {
    const line = said(text.lines[name])
    let after = -1
    for (const pair of pairs) {
      const [clip, own] = pair.split('|')
      if (!cues[name]?.includes(clip)) throw new Error(`${title}: the clip of "${name}" asks for no cue "${clip}"`)
      const at = line.indexOf(said(own).join(''))
      if (at <= after) throw new Error(`${title}: "${own}" is not in "${name}" after the cue before it`)
      after = at
    }
  }
  return {
    engine: 'drama3',
    fields: { options: { top_p: 0.97 } },
    say: (name, line) => `${text.tags?.[name] ?? text.tag} ${line}`,
    servers,
    sample,
    lines: text.lines,
    cues: text.cues
  }
}

const VOICES = {
  author: { engine: 'drama3', own: true, fields: { options: { top_p: 0.97 } }, say: sayAs('a'), servers, sample },
  author_b: { engine: 'drama3', fields: { options: { top_p: 0.97 } }, say: sayAs('b'), servers, sample },
  questions: checked('questions', QUESTIONS),
  evening: checked('evening', EVENING),
  picture: checked('picture', PICTURE)
}

await voiceFilm({
  film: 'meditation_4d',
  lines,
  cues,
  language: 'Russian',
  seed: 7,
  voices: VOICES,
  takes: 'm4d_'
})
