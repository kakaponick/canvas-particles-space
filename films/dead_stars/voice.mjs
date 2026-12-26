// The narration of films/dead_stars/dead_stars.json, a reel: what is said is each clip's own LINES, and the words its
// picture answers to are the cues[line][word] it asks for, both read from the clips. The jobs are
// scripts/voice.mjs's, spoken by VoiceStudio on this machine:
//   node films/dead_stars/voice.mjs          speaks the lines not yet spoken and writes their lengths into the reel
//   node films/dead_stars/voice.mjs verify   shows where the words heard differ from the line
//   node films/dead_stars/voice.mjs mix      writes films/dead_stars/out/dead_stars.wav, the voice alone
//   node films/dead_stars/voice.mjs sample   makes the narrator (below), once
// The voice times the clips and their subtitles, and is heard in no published film (the operator, 26.12.2026):
// films/dead_stars/sound.mjs, run after every mix, writes the film's sound without it, and `sound.mjs <voice>` a test's
// with it, into out/ alone.
//
// Two voices. narrator, the film's own, is nobody: OmniVoice draws a voice from a description (NARRATOR), says SAMPLE in
// it, and every line is a clone of that recording; it is the narrator of films/it_wakes. surdin (speak surdin, mix
// surdin, sound.mjs surdin) clones the operator's VoiceStudio profile "Владимир Сурдин" for a test video, the
// operator's word of 25.12.2026: a real person's voice, so its reel, its sound and its render stay out of git and are
// not published.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { linesOfReel, voiceFilm } from '../../scripts/voice.mjs'

const NARRATOR = { instruct: 'male, middle-aged, low pitch', seed: '7', num_step: '48', speed: '0.9' }
const SAMPLE = {
  audio: 'films/voice/iw_narrator.wav',
  text: 'Ночью небо кажется неподвижным. Но это только кажется. Звёзды рождаются, стареют и гаснут, а галактики медленно плывут навстречу друг другу. Давайте посмотрим поближе.'
}
// Lines shown one way and said another
const SPOKEN = [['716', 'семьсот шестнадцать'], ['1967', 'тысяча девятьсот шестьдесят седьмом']]
const say = (name, text) => SPOKEN.reduce((said, [shown, spoken]) => said.replaceAll(shown, spoken), text)

if (process.argv[2] === 'sample') {
  const form = new FormData()
  for (const [key, value] of Object.entries({ text: SAMPLE.text, language: 'Russian', engine: 'omnivoice', ...NARRATOR })) form.set(key, value)
  const response = await fetch((process.env.VOICESTUDIO_URL ?? 'http://127.0.0.1:3900') + '/generate', { method: 'POST', body: form })
  if (!response.ok) throw new Error(`VoiceStudio refused the sample: ${response.status} ${(await response.text()).slice(0, 300)}`)
  const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', SAMPLE.audio)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, Buffer.from(await response.arrayBuffer()))
  console.log(`Wrote ${SAMPLE.audio}`)
} else {
  const { lines, cues } = linesOfReel('dead_stars')
  await voiceFilm({
    film: 'dead_stars',
    lines,
    cues,
    heardAs: { вояджеров: ['voyager'] },
    language: 'Russian',
    seed: 7,
    delivery: '',
    voices: {
      narrator: { engine: 'omnivoice', fields: { num_step: '48', speed: '1.05' }, own: true, sample: SAMPLE, say },
      surdin: { engine: 'omnivoice', fields: { num_step: '48' }, profile: 'Владимир Сурдин', say }
    },
    takes: 'ds_'
  })
}
