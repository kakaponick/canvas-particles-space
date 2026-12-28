// The film guide in parts for an agent: GUIDE_FIRST, enough for a film of one shot, and the topics it names, stretches
// of FILM_GUIDE (film.ts), SCRIPT_GUIDE (film_script.ts) and REEL_GUIDE (reel.ts). A topic has no text of its own, so
// the format changes in one place. The audit holds that the topics make up the whole guides.
import { fail } from './agent_values'
import { FILM_GUIDE } from './film'
import { SCRIPT_GUIDE } from './film_script'
import { REEL_GUIDE } from './reel'

// `opens`: where a topic begins in FILM_GUIDE; it runs to the next one's, so the list keeps the guide's order
const FILM_TOPICS = [
  { topic: 'frame', opens: '', holds: 'duration, fps, size, scale, seed, preset, settings, warmup, settle, loop, calm' },
  { topic: 'tracks', opens: '\n  "tracks": {', holds: 'keyframes and their eases, the clocks (blast, ringing, merger, title), speed, fade, seconds hung on an event, shots' },
  { topic: 'captions', opens: '\n  "captions": [', holds: 'captions, speech, subtitles, platforms' },
  { topic: 'graphics', opens: '\n  "graphics": [', holds: 'shapes over the picture: lines, circles, plots, images, globes, bodies, and the places they stand at; an inset, a second camera in a window' },
  { topic: 'powers', opens: '\n  "powers": {', holds: 'a journey through the powers of ten' },
  { topic: 'recipes', opens: '\nRecipes\n', holds: 'some fifty effects, each as the keys that make it' }
] as const

const kilobytes = (text: string) => `${Math.max(1, Math.round(text.length / 1024))} KB`

function filmTopics () {
  const starts = FILM_TOPICS.map(({ topic, opens }) => {
    const at = FILM_GUIDE.indexOf(opens)
    if (at < 0) fail(`The film guide has no part that opens with ${JSON.stringify(opens.trim())}, which the topic "${topic}" begins at`)
    return at
  })
  return FILM_TOPICS.map(({ topic, holds }, index) => ({ topic, holds, text: FILM_GUIDE.slice(starts[index], starts[index + 1]) }))
}

export const GUIDE_TOPICS: readonly { topic: string, holds: string, text: string }[] = [
  ...filmTopics(),
  { topic: 'script', holds: 'a film as JavaScript that plays it forward: for more than a few things on the timeline', text: SCRIPT_GUIDE },
  { topic: 'reel', holds: 'several films in one video', text: REEL_GUIDE }
]

// The first page's film; the audit holds that it plans without a note
export const GUIDE_FIRST_FILM = `{
  "duration": 8, "size": "720p", "warmup": 8,
  "preset": "Accretion Ring",
  "tracks": { "cameraZoom": [[0, 1], [6, 1.6]] },
  "fade": [[0, 1], [1, 0]],
  "captions": [{ "text": "Matter circles the hole", "from": 2, "to": 7 }]
}`

export const GUIDE_FIRST = `A film is one JSON object; the scene renders it to an mp4, the same video for the same film.

${GUIDE_FIRST_FILM}

duration   seconds. The only key a film must have.
size       720p, 1080p, vertical and more; "fps" and "scale" beside it.
preset     a starting point; "settings" go over it: { "gridSky": 0.5 }. space_describe lists every key and preset.
warmup     seconds the scene runs before the first frame: 0 for a look drawn from the knobs at once (the lens, the
           grids, the camera), up to 8 or 10 for one the field has to grow (a ring, trails).
tracks     any setting along keyframes [second, value, ease]; ease is linear | in | out | hold, or left out. A track
           holds its first key's value from the first frame and its last key's to the end.
speed      the pace of the scene's time, fade how dark the picture is: keyframes too, or one number.
captions, graphics
           words and shapes over the picture. "at": "hole" points a caption at the hole.

The loop
1. space_check reads the film without drawing it, in a second or two: every mistake at once, what changes nothing
   (Inert), what was moved into range (Adjusted), the timeline as it was understood.
2. space_preview draws frames of it and tells each in numbers: how light it is and where, how much of it is black,
   what changed since the frame before, what the field's particles are doing. Read the numbers first.
   "variants": [{ "gravityInertia": 0 }, { "gravityInertia": 0.9 }] draws the film once for each, on one sheet.
3. space_render writes the mp4 and tells where it is black, stands still, jumps in light, rushes or stops.

More, a topic a call: space_guide with "topic"
${GUIDE_TOPICS.map(({ topic, holds, text }) => `  ${topic.padEnd(9)}${holds} (${kilobytes(text)})`).join('\n')}
  all      the whole of it (${kilobytes(GUIDE_TOPICS.map(({ text }) => text).join(''))})`

export function filmGuide (topic?: unknown): string {
  if (topic === undefined || topic === null || topic === '') return GUIDE_FIRST
  if (topic === 'all') return `${FILM_GUIDE}\n\n${SCRIPT_GUIDE}\n\n${REEL_GUIDE}`
  const found = GUIDE_TOPICS.find(entry => entry.topic === topic)
  if (!found) fail(`The guide has no topic ${JSON.stringify(topic)}; it has ${GUIDE_TOPICS.map(entry => entry.topic).join(', ')} and all`)
  return found.text.replace(/^\n/, '')
}
