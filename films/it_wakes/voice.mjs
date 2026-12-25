// The narration of films/it_wakes/it_wakes.json, a reel: what is said is each clip's own LINES, and the words its
// picture answers to are the cues[line][word] it asks for, both read from the clips. The jobs are
// scripts/voice.mjs's, spoken by VoiceStudio on this machine:
//   node films/it_wakes/voice.mjs          speaks the lines not yet spoken and writes their lengths into the reel
//   node films/it_wakes/voice.mjs verify   shows where the words heard differ from the line
//   node films/it_wakes/voice.mjs mix      writes films/it_wakes/out/it_wakes.wav: give it to space_render
//   node films/it_wakes/voice.mjs sample   makes the narrator (below), once
//
// The narrator is nobody: OmniVoice draws a voice from a description (NARRATOR), says SAMPLE in it, and every line
// is a clone of that recording, so the film holds no real person's voice and one voice from end to end.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { linesOfReel, voiceFilm } from '../../scripts/voice.mjs'

const NARRATOR = { instruct: 'male, middle-aged, low pitch', seed: process.env.NARRATOR_SEED ?? '7', num_step: '48', speed: '0.9' }
const SAMPLE = {
  audio: `films/voice/iw_narrator${process.env.NARRATOR_SEED ? '_' + process.env.NARRATOR_SEED : ''}.wav`,
  text: 'Ночью небо кажется неподвижным. Но это только кажется. Звёзды рождаются, стареют и гаснут, а галактики медленно плывут навстречу друг другу. Давайте посмотрим поближе.'
}

// A test the operator asked for, not for publishing: a clone of the VoiceStudio profile "Владимир Сурдин", 3.25 to
// 17.5 s of its 35 s recording, cut in its pauses since OmniVoice keeps a sample whole up to 20 s
const SURDIN = {
  audio: 'films/voice/iw_surdin.wav',
  text: 'Причин много. Ну, во-первых, у телескопа всегда холодно. Даже летом холодно, потому что в горах ночь всё равно холодно. А ночью в горах зимой очень холодно. Там два тулупа можно на себя надеть, валенки.'
}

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
  const { lines, cues } = linesOfReel('it_wakes')
  await voiceFilm({
    film: 'it_wakes',
    lines,
    cues,
    // The recognizer writes numbers in figures
    heardAs: { четыре: ['4'] },
    language: 'Russian',
    seed: 7,
    delivery: '',
    voices: {
      narrator: { engine: 'omnivoice', fields: { num_step: '48', speed: '1.12' }, own: true, sample: SAMPLE },
      surdin: { engine: 'omnivoice', fields: { num_step: '48', speed: '1' }, sample: SURDIN, seeds: { gas: 11, now: 21 } }
    },
    takes: 'iw_'
  })
}
