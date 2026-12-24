// The text space_describe gives (space_mcp.mjs): what window.space.describe() and the presets return, laid
// out a group to a heading. Its own module so the audit (.claude/skills/space-scene/scripts/audit.mjs) can
// check that every group of describe() is told.

const round = (value) => typeof value === 'number' ? Number(value.toFixed(4)) : value

// What a film cannot set, so space_describe leaves it out: a film has no cursor and no device of its own.
// The audit reads the list from here
export const FILMLESS = [
  'blackHoleFollowing', 'cameraFollowing', 'cameraFollowAside', 'cameraFollowRise', 'cameraFollowLag', 'fpsCounter', 'frameRateCap', 'renderScale', 'antialiasing', 'scrollSpeedStep'
]

// What a slider's spec knows beside its range: its unit and nature's value always, and with `whole` what it
// needs to act
function facts (entry, whole) {
  const told = []
  if (entry.unit && entry.unit !== 'none' && entry.unit !== 'choice') told.push(`unit ${entry.unit}`)
  if (entry.real !== undefined) told.push(`real ${entry.real}`)
  if (whole && entry.gate) told.push(`needs ${entry.gate.join(', ')}`)
  return told
}

// `filter` is the word the settings were searched by and `category` the category they were taken from, as
// the call gave them: either makes the answer the full one
export function describeText (settings, presets, filter, category) {
  const full = Boolean(filter)
  const whole = full || Boolean(category)
  const lines = []
  const about = entry => full ? entry.description : entry.hint ?? entry.description
  const filmless = FILMLESS

  const sliders = settings.sliders.filter(entry => !filmless.includes(entry.key))
  if (sliders.length > 0) {
    lines.push('SETTINGS  set in "settings", animate in "tracks"; a choice is set by its number or its name and switches at a key\'s second. ' +
      '"real" is nature\'s value ("none": a stand-in that has none)' +
      (whole ? '; "needs" the settings that must be on for it to act ("a|b": either, "!a": off)' : ''))
    for (const entry of sliders) {
      // A choice is a slider over its options, told by their names
      const range = entry.options
        ? `one of ${entry.options.map((option, index) => `${index} "${option}"`).join(' | ')}, default ${round(entry.default)}`
        : `${round(entry.min)}..${round(entry.max)}, default ${round(entry.default)}`
      lines.push(`  ${entry.key}  ${[range, ...facts(entry, whole)].join(', ')}  ${entry.label}: ${about(entry)}`)
    }
    const units = Object.entries(settings.units ?? {}).filter(([unit]) => unit !== 'none' && unit !== 'choice')
    if (units.length > 0) {
      lines.push('UNITS  what a setting\'s number counts')
      for (const [unit, meaning] of units) lines.push(`  ${unit}  ${meaning}`)
    }
  }
  const toggles = settings.toggles.filter(entry => !filmless.includes(entry.key))
  if (toggles.length > 0) {
    lines.push('SWITCHES  true or false, in "settings"; in "tracks" a switch flips at its second')
    for (const entry of toggles) lines.push(`  ${entry.key}  default ${entry.default}  ${entry.description}`)
  }
  const colors = settings.colors ?? []
  if (colors.length > 0) {
    lines.push('COLOURS  "#rrggbb", in "settings"; in "tracks" a colour moves channel by channel')
    for (const entry of colors) lines.push(`  ${entry.key}  default ${entry.default}  ${entry.label}: ${about(entry)}`)
  }
  const shapes = settings.shapes ?? []
  if (shapes.length > 0) {
    lines.push('SHAPES OF THE FIELD  text, in "settings"; in "tracks" a shape switches at its second, and shapeMorph moves between them')
    for (const entry of shapes) lines.push(`  ${entry.key}  default ${JSON.stringify(entry.default)}  ${entry.label}: ${about(entry)}`)
  }
  const texts = settings.texts ?? []
  if (texts.length > 0) {
    lines.push('WORDS  text, in "settings"; in "tracks" the words switch at a key\'s second')
    for (const entry of texts) lines.push(`  ${entry.key}  default ${JSON.stringify(entry.default)}  ${entry.label}: ${about(entry)}`)
  }
  const other = settings.other.filter(entry => !filmless.includes(entry.key))
  if (other.length > 0) {
    lines.push('OTHER  in "settings"; the background channels also in "tracks"')
    for (const entry of other) lines.push(`  ${entry.key}  ${entry.description}`)
  }
  const word = filter?.toLowerCase()
  // A preset found by its name or description reads as the settings it sets
  const named = full ? presets.filter(preset => preset.name.toLowerCase().includes(word) || (preset.description ?? '').toLowerCase().includes(word)) : []
  if (named.length > 0) {
    lines.push('PRESETS  "preset": a starting point the film\'s "settings" go on top of')
    for (const preset of named) {
      const sets = Object.entries(preset.sets ?? {}).map(([key, value]) => `${key} ${typeof value === 'number' ? round(value) : JSON.stringify(value)}`)
      lines.push(`  ${preset.name}${preset.description ? `  ${preset.description}` : ''}${sets.length > 0 ? `; sets apart from Default: ${sets.join(', ')}` : ''}`)
    }
  }
  if (!whole) {
    lines.push(`PRESETS  "preset": ${presets.map(preset => preset.name).join(' | ')} (a preset's name as the filter shows what it sets)`)
    lines.push('TIME  "speed": the pace of the scene\'s time along the film, 0 (a still frame) to 4, as keyframes or one number')
    lines.push('Give a filter word for the full meaning of the keys that match it, or a category for its keys alone with what each needs.')
  }
  return lines.length > 0 ? lines.join('\n') : `Nothing matches ${[filter && `"${filter}"`, category && `the category "${category}"`].filter(Boolean).join(' in ')}. Call space_describe without a filter for every key.`
}
