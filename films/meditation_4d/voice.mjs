// The narration of films/meditation_4d/meditation_4d.json, a reel: what is said is each clip's own LINES, and
// the words its picture answers to are the cues[line][word] it asks for, both read from the clips (linesOfReel).
// The text is new, written after the author's video ("Переход в 4D реальность, часть 3"): her two states, her
// "first" and "second", her plain imperatives, in words of its own; the voice is hers, the sample below, in
// films/voice/meditation_author_sample.wav (out of git). Fish Audio Drama 3 clones it on a rented machine
// (the film-voice skill); its licence is non-commercial.
//   RUNPOD_KEY_FILE=<key file> node scripts/drama3_pod.mjs meditation_4d author,author_b   speaks both builds
//   node films/meditation_4d/voice.mjs plan [voice]     lists the lines not yet spoken, asking no server
//   node films/meditation_4d/voice.mjs verify [voice]   shows where the words heard differ
//   node films/meditation_4d/voice.mjs mix [voice]      writes films/meditation_4d/out/meditation_4d.wav
// "author" paces the film's own reel; "author_b" is the same voice with the other build of the two key lines,
// which speak writes as its own reel in the film's voices/, so the two can be heard side by side.
import process from 'node:process'
import { linesOfReel, voiceFilm } from '../../scripts/voice.mjs'

const { lines, cues } = linesOfReel('meditation_4d')

// The delivery, in Drama 3's bracketed tags: the author's own calm for what she states; the two thoughts that
// come in clip 3 muttered, as the mind says them to itself, and her answer to each plain and unbothered; the
// breath said as it is done
const CALM = '[calm, warm and unhurried]'
const TAG = {
  title: '[clear and inviting]',
  first: '[gently, but firmly]',
  ask: '[softly, thoughtful]',
  news: '[muttering to herself, distracted, a little anxious]',
  pass: '[calmly, almost amused]',
  vain: '[half-whisper, worried]',
  notmine: '[gently, but firmly]',
  in: '[slowly, breathing in]',
  hold: '[softly]',
  out: '[slowly, letting the breath go]',
  warm: '[quietly, warm]',
  second: '[clear]',
  nocheck: '[lightly, with a smile]',
  question: '[softly, thoughtful]',
  still: '[quietly, certain]'
}
// The two key lines, each in two builds: the wish said as a thing already done, and the last word
const BUILD = {
  a: {
    already: '[slowly, letting each word land] Не «хочу», [a short pause, then quietly certain] а так, будто оно уже случилось.',
    act: '[warm and firm] Встань. [a breath, then decisive] Действуй.'
  },
  b: {
    already: '[warm, smiling] Не «хочу», [softly, with wonder] а так, будто оно уже случилось.',
    act: '[softly, then rising] Встань. [quietly certain] Действуй.'
  }
}
// A build must say the line's own words: the words heard are checked against the line, not the build
const said = text => text.toLowerCase().replace(/ё/g, 'е').split(/[^\p{L}\p{N}]+/u).filter(Boolean)
const plain = text => text.replace(/\[[^\]]*\]\s*/g, '')
for (const [name, text] of Object.values(BUILD).flatMap(build => Object.entries(build))) {
  if (said(plain(text)).join(' ') !== said(lines[name]).join(' ')) throw new Error(`The build of "${name}" changes its words`)
}
// What the model is given where it differs from the line as written, which is what the subtitles show: "4D" is
// read out as "четыре-дэ"; and two takes were made from an earlier wording and say the line as it is written
// now (the recognizer heard "ничего" and "Называть" in them, and again in the word cut out and heard alone), so
// the model keeps the text that made them
const SPOKEN = [['4D', 'четыре-дэ'], ['Ничего не отвечай', 'Ничему не отвечай'], ['Называть и', 'Назвать и']]
const spoken = text => SPOKEN.reduce((said, [written, as]) => said.replace(written, as), text)
const sayAs = build => (name, text) => BUILD[build][name] ?? `${TAG[name] ?? CALM} ${spoken(text)}`

// The author's recording and its words, word for word as large-v3 hears them ("Пастулирование" is how she
// says it): 34.4 s of 4d-meditation.mp4 from 30.60 s, "Для практики" to "Да будет так", cut between words
const sample = {
  audio: 'films/voice/meditation_author_sample.wav',
  text: 'Для практики такого состояния начинай медитировать. Не на денежную купюру и не на звуки водопада, а на твою истинную реальность, на дыхание, на ощущения в теле. Медитация есть у меня в ленте, не ленись, сделай. Второе. Пастулирование. Манифестация твоих желаний. Всё то, о чём ты мечтаешь, всё то, чего ты хочешь, так уже есть. Так это и будет. Манифестация — это закрепление твоего состояния знанием. Да будет так!'
}
const servers = process.env.DRAMA3_SERVERS?.split(',').filter(Boolean) ?? []
// top_p 0.97 sounded far better than 0.8 in the benchmark (scripts/drama3_bench.mjs)
const VOICES = {
  author: { engine: 'drama3', own: true, fields: { options: { top_p: 0.97 } }, say: sayAs('a'), servers, sample },
  author_b: { engine: 'drama3', fields: { options: { top_p: 0.97 } }, say: sayAs('b'), servers, sample }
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
