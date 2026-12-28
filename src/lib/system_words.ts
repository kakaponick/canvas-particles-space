// A star system's list (star_system.ts) in words, for whatever names the setting away from its editor: the Bench, the
// Changed card, the palette, a step taken back, a film's timeline. None of them shows its JSON
import { SIMULATION_SYSTEM_SPECS, inUnit } from './simulation_specs'
import { SYSTEM_FIELDS, SYSTEM_KEYS, readStarSystem, type SystemBody, type SystemField, type SystemKey } from './star_system'

/** How many bodies a list holds, as a row writes a value: 'none', '1 body', '9 bodies' */
export function systemCount (written: string) {
  const count = readStarSystem(written).length
  return count === 0 ? 'none' : `${count} ${count === 1 ? 'body' : 'bodies'}`
}

/** The bodies by their names, in the list's order; 'none' for no list */
export const systemNames = (written: string) => readStarSystem(written).map(body => body.name).join(', ') || 'none'

/** A list as a film's timeline tells it: '2 bodies (Sun, Earth)', 'none' */
export const systemWords = (written: string) => written === '' ? 'none' : `${systemCount(written)} (${systemNames(written)})`

/** A face as a sentence says it: "neutron star" */
export const faceName = (face: string) => (SYSTEM_FIELDS.face.options as Readonly<Record<string, string>>)[face] ?? face

/** Where a body stands, in a line: "in the hole's place", "round Sun", "round the center" */
export const standsWords = ({ stead, round }: SystemBody) => stead === 'orbit' ? `round ${round === '' ? 'the center' : round}` : SYSTEM_FIELDS.stead.options[stead]

/** A field of a body as its row writes it */
export function fieldText (key: SystemKey, value: string | number) {
  const field: SystemField = SYSTEM_FIELDS[key]
  if (field.kind === 'number') return inUnit(field.unit, field.digits)(value as number)
  if (field.kind === 'choice') return field.options[value as string] ?? value as string
  if (field.kind === 'color') return (value as string).toUpperCase()
  return value === '' ? 'the center' : value as string
}

/** A field of a body by its whole name, as a menu and a step taken back say it: "Earth's Closest" */
export const fieldName = (name: string, key: SystemKey) => `${name}'s ${SYSTEM_FIELDS[key].label}`

export interface SystemStep {
  // What the step did, after "Undo"
  name: string
  // What the field it moved went between, as its row writes them; null where it moved no one field
  values: readonly [from: string, to: string] | null
}

/** What lies between two lists, as a step of the history is told: a body come or gone, renamed, or the field that moved */
export function systemStep (before: string, after: string): SystemStep {
  const was = readStarSystem(before)
  const now = readStarSystem(after)
  const whole: SystemStep = { name: SIMULATION_SYSTEM_SPECS.starSystem.spokenName, values: [systemCount(before), systemCount(after)] }
  const named = (list: readonly SystemBody[], name: string) => list.find(body => body.name === name)
  const gone = was.filter(body => !named(now, body.name))
  const come = now.filter(body => !named(was, body.name))
  if (gone.length === 0 && come.length === 1) return { name: `adding ${come[0].name}`, values: null }
  if (gone.length === 1 && come.length === 0) return { name: `removing ${gone[0].name}`, values: null }
  if (gone.length === 1 && come.length === 1 && was.length === now.length) return { name: `renaming ${gone[0].name}`, values: [gone[0].name, come[0].name] }
  if (gone.length > 0 || come.length > 0) return whole
  const moved = now.map(body => ({ body, from: named(was, body.name)! }))
    .map(({ body, from }) => ({ body, from, keys: SYSTEM_KEYS.filter(key => body[key] !== from[key]) })).filter(({ keys }) => keys.length > 0)
  // The same bodies in another order: the first of them stands at the centre where no hole does
  if (moved.length === 0) return { name: `putting ${now[0].name} at the center`, values: null }
  if (moved.length > 1) return whole
  const [{ body, from, keys }] = moved
  // An orbit opened into a passage holds its phase to where the passage reaches: the eccentricity is what was moved
  const key = keys.length === 1 || (keys.length === 2 && keys[0] === 'eccentricity' && keys[1] === 'phase') ? keys[0] : null
  return key === null ? { name: body.name, values: null } : { name: fieldName(body.name, key), values: [fieldText(key, from[key]), fieldText(key, body[key])] }
}
