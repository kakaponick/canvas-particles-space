// What the loops of the sliders are called: a round's length, a loop in a line, all of them in a word
import { loopSpec, readLoops, type KnobLoop } from './knob_loops'
import { settingName } from './setting_names'

/** A round's length: "12 s", "1 min 30 s", "10 min" */
export function roundWords (seconds: number) {
  if (seconds < 60) return `${seconds} s`
  const whole = Math.round(seconds)
  const rest = whole % 60
  return `${Math.floor(whole / 60)} min${rest === 0 ? '' : ` ${rest} s`}`
}

/** A length as a hand types it: seconds, or minutes and seconds in the row's words; null where it is none */
export function readRound (text: string): number | null {
  const words = text.trim().replace(',', '.')
  const minutes = /^([\d.]+)\s*m(?:in)?(?:\s*([\d.]+)\s*(?:s(?:ec)?)?)?$/i.exec(words)
  const seconds = minutes ? Number(minutes[1]) * 60 + Number(minutes[2] ?? 0) : Number(words.replace(/\s*s(?:ec)?$/i, ''))
  return words !== '' && Number.isFinite(seconds) ? seconds : null
}

/** Where a loop goes and how long a round takes: "to 20° and back in 12 s" */
export function loopWords (loop: KnobLoop) {
  const length = roundWords(loop.seconds)
  if (loop.way === 'round') return `full circle in ${length}`
  if (loop.way === 'back') return `full circle back in ${length}`
  const to = loop.to === undefined ? '' : loopSpec(loop.key)?.format(loop.to) ?? String(loop.to)
  return loop.way === 'swing' ? `to ${to} and back in ${length}` : `to ${to} in ${length}, then again`
}

/** The loops of a text in a word: none, the one slider's name, or how many */
export function loopsWords (text: string) {
  const loops = readLoops(text)
  return loops.length === 0 ? 'none' : loops.length === 1 ? settingName(loops[0].key) : `${loops.length} sliders`
}
