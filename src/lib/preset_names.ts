// The names presets take, and the films changed here (film_recent.ts): which one is free, why one is refused, and what a
// file of the setup is called
import { PRESET_NAME_MAX_LENGTH, cleanPresetName } from './simulation_presets'

const keyOf = (name: string) => cleanPresetName(name).toLowerCase()

/** Whether one of these names is this one, whatever its capitals and spaces */
export const hasName = (names: readonly string[], name: string) => names.some(other => keyOf(other) === keyOf(name))

/** The name given where none of these is it, else it with the first number free: "Kerr", "Kerr 2", and from "Kerr 2" on, "Kerr 3". No longer than `most` letters */
export function freeName (names: readonly string[], name: string, most = PRESET_NAME_MAX_LENGTH) {
  const cut = (text: string, length: number) => [...text].slice(0, length).join('')
  let free = cut(cleanPresetName(name), most)
  const [, base, number] = /^(.+) (\d{1,2})$/u.exec(free) ?? [null, free, '1']
  for (let count = Number(number) + 1; hasName(names, free); count++) {
    const end = ` ${count}`
    free = cut(base, most - end.length).trimEnd() + end
  }
  return free
}

/** Why a preset cannot take this name; empty where it can. `taken` are the names it may not repeat beside the built-in presets' */
export function nameProblem (raw: string, builtIn: readonly string[], taken: readonly string[]) {
  const name = cleanPresetName(raw)
  const letters = [...name].length
  if (name === '') return 'Type a name first'
  if (letters > PRESET_NAME_MAX_LENGTH) return `${PRESET_NAME_MAX_LENGTH} letters at most: this has ${letters}`
  if (hasName(builtIn, name)) return 'A built-in preset has this name: type another'
  return hasName(taken, name) ? 'Another preset has this name: type another' : ''
}

/** A name as a file and an address write it: the letters and the digits of any alphabet, small, its words joined by dashes */
export const slugOf = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '')

/** What a setup's file is called, by its preset's name */
export const fileNameOf = (name: string) => `${slugOf(name) || 'setup'}.space.json`
