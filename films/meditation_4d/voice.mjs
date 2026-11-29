// The narration of films/meditation_4d/meditation_4d.json, a reel of one clip, the breath: what is said is the
// clip's own LINES, read from it (linesOfReel). The text is new, written after the author's video ("Переход в
// 4D реальность, часть 3") in words of its own; the voice is hers, the sample below, in
// films/voice/meditation_author_sample.wav (out of git). Fish Audio Drama 3 clones it on a rented machine
// (the film-voice skill); its licence is non-commercial.
//   RUNPOD_KEY_FILE=<key file> node scripts/drama3_pod.mjs meditation_4d   speaks the lines not yet spoken
//   node films/meditation_4d/voice.mjs plan     lists the lines not yet spoken, asking no server
//   node films/meditation_4d/voice.mjs verify   shows where the words heard differ
//   node films/meditation_4d/voice.mjs mix      writes films/meditation_4d/out/meditation_4d.wav
import process from 'node:process'
import { linesOfReel, voiceFilm } from '../../scripts/voice.mjs'

const { lines, cues } = linesOfReel('meditation_4d')

// The delivery, in Drama 3's bracketed tags: the author's own calm for what she states, and the breath said as
// it is done
const CALM = '[calm, warm and unhurried]'
const TAG = {
  in: '[slowly, breathing in]',
  hold: '[softly]',
  out: '[slowly, letting the breath go]',
  warm: '[quietly, warm]'
}
const sayAs = (name, text) => `${TAG[name] ?? CALM} ${text}`
// The author's recording and its words, word for word as large-v3 hears them ("Пастулирование" is how she
// says it): 34.4 s of 4d-meditation.mp4 from 30.60 s, "Для практики" to "Да будет так", cut between words
const sample = {
  audio: 'films/voice/meditation_author_sample.wav',
  text: 'Для практики такого состояния начинай медитировать. Не на денежную купюру и не на звуки водопада, а на твою истинную реальность, на дыхание, на ощущения в теле. Медитация есть у меня в ленте, не ленись, сделай. Второе. Пастулирование. Манифестация твоих желаний. Всё то, о чём ты мечтаешь, всё то, чего ты хочешь, так уже есть. Так это и будет. Манифестация — это закрепление твоего состояния знанием. Да будет так!'
}
const servers = process.env.DRAMA3_SERVERS?.split(',').filter(Boolean) ?? []
// top_p 0.97 sounded far better than 0.8 in the benchmark (scripts/drama3_bench.mjs)
const VOICES = {
  author: { engine: 'drama3', own: true, fields: { options: { top_p: 0.97 } }, say: sayAs, servers, sample }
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
