// The narration of films/tenfold/tenfold.json, a reel of one clip: what is said is the clip's own LINES, and the words
// its picture answers to are the cues[line][word] it asks for. The jobs are scripts/voice.mjs's, spoken by VoiceStudio
// on this machine:
//   node films/tenfold/voice.mjs          speaks the lines not yet spoken and writes their lengths into the reel
//   node films/tenfold/voice.mjs verify   shows where the words heard differ from the line
//   node films/tenfold/voice.mjs mix      writes films/tenfold/out/tenfold.wav, the voice alone
// films/tenfold/sound.mjs then lays the endless fall under it.
//
// The narrator is nobody: the voice of films/it_wakes (its `sample` job makes the recording), drawn by OmniVoice from a
// description, so the film holds no real person's voice.
import { linesOfReel, voiceFilm } from '../../scripts/voice.mjs'

const SAMPLE = {
  audio: 'films/voice/iw_narrator.wav',
  text: 'Ночью небо кажется неподвижным. Но это только кажется. Звёзды рождаются, стареют и гаснут, а галактики медленно плывут навстречу друг другу. Давайте посмотрим поближе.'
}

const { lines, cues } = linesOfReel('tenfold')
await voiceFilm({
  film: 'tenfold',
  lines,
  cues,
  language: 'Russian',
  seed: 7,
  delivery: '',
  voices: {
    narrator: { engine: 'omnivoice', fields: { num_step: '48', speed: '1.08' }, own: true, sample: SAMPLE }
  },
  takes: 'tf_'
})
