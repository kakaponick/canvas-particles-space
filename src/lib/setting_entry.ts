// A slider's value typed as text: what its row's number field starts with, and the value a typed or pasted
// text stands for. A row shows its value through its spec's `format`, one spelling to a unit
// (simulation_specs.ts); this is that spelling read back, so what a row shows, typed into it, is its value.
import type { SettingUnit, SimulationSettingSpec } from './simulation_specs'
import { SCALES } from './life_size'
import { GRANULE_LIFE_S } from './units'

export type EntrySpec = Pick<SimulationSettingSpec, 'min' | 'max' | 'step' | 'unit' | 'digits' | 'format' | 'default'> & { options?: readonly string[] }

// The units shown as the power of ten they are: the slider moves the exponent, and so does a typed number
const POWER_UNITS: ReadonlySet<SettingUnit> = new Set<SettingUnit>(['metres', 'gauss', 'rsPower', 'massPower'])
// The units that count whole things
const WHOLE_UNITS: ReadonlySet<SettingUnit> = new Set<SettingUnit>(['count', 'scene', 'choice', 'switch'])
// A number of suns with the word of its scale: 4.3 million, 4.3M, 6.5 billion suns
const SUNS_WRITTEN = /^(.*?[\d.,])\s*(thousand|k|million|m|billion|bn|b|trillion|t)?\s*(?:suns?)?$/
const SCALE_OF: Record<string, number> = { t: 1e3, k: 1e3, m: 1e6, b: 1e9 }
const scaleOf = (word: string | undefined) => word === undefined ? 1 : word.startsWith('tr') || word === 't' ? 1e12 : SCALE_OF[word[0]]
const ON_WORDS = new Set(['on', 'yes', 'true'])
const OFF_WORDS = new Set(['off', 'no', 'false'])

const decimalsOf = (step: number) => Math.max(0, Math.min(8, Math.ceil(-Math.log10(step) - 1e-9)))

// How many digits after the point a value of the spec keeps: its step's, or what its row shows where that is
// more (a share is shown as a percentage, two digits up)
function keptDecimals (spec: EntrySpec) {
  if (WHOLE_UNITS.has(spec.unit)) return 0
  const shown = spec.unit === 'share' ? spec.digits + 2 : spec.digits
  return Math.max(decimalsOf(spec.step), Math.min(shown, 8))
}

function fit (spec: EntrySpec, value: number) {
  const held = Math.min(Math.max(value, spec.min), spec.max)
  return Number(held.toFixed(keptDecimals(spec)))
}

// A number as people write one: a comma for the point, spaces or commas between thousands, the minus sign of
// the typesetter
function readNumber (text: string): number | null {
  let plain = text.replace(/[\s\u00a0\u2009\u202f]/g, '').replace(/\u2212/g, '-')
  if (plain.includes(',')) {
    // Commas beside a point, or in threes, part thousands; one comma alone is the point
    plain = plain.includes('.') || /^[+-]?\d{1,3}(,\d{3})+$/.test(plain) ? plain.replace(/,/g, '') : plain.replace(',', '.')
  }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(plain)) return null
  const value = Number(plain)
  return Number.isFinite(value) ? value : null
}

/**
 * The value a text stands for on a slider, inside its range and on the digits it keeps; null where the text
 * is no value of it. The text may carry the unit as the row writes it (30%, 2.0 r, 10^14.0 G), be one of the
 * words the row shows in place of a number (off, focal, an option's name), or, for a unit shown as a power of
 * ten, the number itself (2e14).
 */
export function typedValue (spec: EntrySpec, text: string): number | null {
  const typed = text.trim().toLowerCase()
  if (typed === '') return null

  // An option by its name, or by the start of it where one option alone starts so
  if (spec.options) {
    const names = spec.options.map(option => option.toLowerCase())
    const exact = names.indexOf(typed)
    if (exact >= 0) return exact
    const starting = names.filter(name => name.startsWith(typed))
    if (starting.length === 1) return names.indexOf(starting[0])
  }
  if (spec.unit === 'switch') {
    if (ON_WORDS.has(typed)) return fit(spec, 1)
    if (OFF_WORDS.has(typed)) return fit(spec, 0)
  }
  // A word the row shows for one of its values: looked for at the values a word stands at
  if (!/\d/.test(typed)) {
    for (const value of [spec.min, spec.max, 0, spec.default]) {
      if (value >= spec.min && value <= spec.max && spec.format(value).toLowerCase() === typed) return value
    }
    return null
  }

  if (POWER_UNITS.has(spec.unit)) {
    const caret = /^10\s*\^\s*([+-]?[\d.,]+)/.exec(typed)
    if (caret) {
      const power = readNumber(caret[1])
      return power === null ? null : fit(spec, power)
    }
    const number = readNumber(typed.replace(/[^\d.,e+\-\s]+$/i, ''))
    if (number === null) return null
    // Written out in full, 2e14 or 200000000000000, it is the number; a bare 14.3 is the power the row shows
    const written = /e/i.test(typed) || number > spec.max
    return written ? (number > 0 ? fit(spec, Math.log10(number)) : null) : fit(spec, number)
  }

  if (spec.unit === 'suns') {
    const written = SUNS_WRITTEN.exec(typed)
    const number = written && readNumber(written[1])
    return written && number !== null ? fit(spec, number * scaleOf(written[2])) : null
  }

  // The number, with whatever unit follows it left off
  const number = readNumber(typed.replace(/[^\d.,]+$/i, '').replace(/^[^\d.,+\-\u2212]+/, ''))
  if (number === null) return null
  return fit(spec, spec.unit === 'share' ? number / 100 : spec.unit === 'solarPace' ? number / GRANULE_LIFE_S : number)
}

/** What a row's number field starts with: the value as the row shows it, without its unit */
export function entryText (spec: EntrySpec, value: number): string {
  const shown = spec.format(value)
  if (spec.unit === 'suns') {
    const [scale, name] = SCALES.find(([least]) => value >= least) ?? [1, '']
    return `${Number((value / scale).toPrecision(12))}${name === '' ? '' : ` ${name}`}`
  }
  const power = /^10\^([+-]?[\d.]+)/.exec(shown)
  if (power) return power[1]
  const number = /^[+-]?[\d,]*\.?\d+/.exec(shown)
  if (number) return number[0].replace(/,/g, '')
  // A word stands for this value: the number under it
  const plain = spec.unit === 'share' ? value * 100 : value
  return String(Number(plain.toFixed(spec.unit === 'share' ? spec.digits : keptDecimals(spec))))
}
