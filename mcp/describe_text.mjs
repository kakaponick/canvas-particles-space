// The text space_describe gives (space_mcp.mjs): what window.space.describe(), intro.describe(), the presets and
// the layers return, laid out a group to a heading. Its own module so the audit
// (.claude/skills/space-scene/scripts/audit.mjs) can check that every group of describe() is told.

const round = (value) => typeof value === 'number' ? Number(value.toFixed(4)) : value

export function describeText (settings, intro, presets, introPresets, layerInfo, filter) {
  const full = Boolean(filter)
  const lines = []
  const about = entry => full ? entry.description : entry.hint ?? entry.description
  // What a film cannot set: it has no cursor and no device of its own
  const filmless = ['blackHoleFollowing', 'fpsCounter', 'frameRateCap', 'scrollSpeedStep']

  const sliders = settings.sliders.filter(entry => !filmless.includes(entry.key))
  if (sliders.length > 0) {
    lines.push('SETTINGS  set in "settings", animate in "tracks"')
    for (const entry of sliders) {
      lines.push(`  ${entry.key}  ${round(entry.min)}..${round(entry.max)}, default ${round(entry.default)}  ${entry.label}: ${about(entry)}`)
    }
  }
  const toggles = settings.toggles.filter(entry => !filmless.includes(entry.key))
  if (toggles.length > 0) {
    lines.push('SWITCHES  true or false, in "settings"; in "tracks" a switch flips at its second')
    for (const entry of toggles) lines.push(`  ${entry.key}  default ${entry.default}  ${entry.description}`)
  }
  // A page built before the colour settings has none to list
  const colors = settings.colors ?? []
  if (colors.length > 0) {
    lines.push('COLOURS  "#rrggbb", in "settings"; in "tracks" a colour moves channel by channel')
    for (const entry of colors) lines.push(`  ${entry.key}  default ${entry.default}  ${entry.label}: ${about(entry)}`)
  }
  // A page built before the shapes of the field has none to list
  const shapes = settings.shapes ?? []
  if (shapes.length > 0) {
    lines.push('SHAPES OF THE FIELD  text, in "settings"; in "tracks" a shape switches at its second, and shapeMorph moves between them')
    for (const entry of shapes) lines.push(`  ${entry.key}  default ${JSON.stringify(entry.default)}  ${entry.label}: ${about(entry)}`)
  }
  const other = settings.other.filter(entry => !filmless.includes(entry.key))
  if (other.length > 0) {
    lines.push('OTHER  in "settings"; the background channels also in "tracks"')
    for (const entry of other) lines.push(`  ${entry.key}  ${entry.description}`)
  }
  if (intro.length > 0) {
    lines.push('INTRO PARAMETERS  set in "intro.params", animate in "tracks" (numbers and colours)')
    for (const entry of intro) {
      const range = entry.type === 'colour'
        ? `colour, default ${entry.default}`
        : entry.options
          ? `one of ${entry.options.map(option => `"${option}"`).join(' | ')}, default "${entry.default.name}"`
          : `${round(entry.min)}..${round(entry.max)}${entry.unit ? ' ' + entry.unit : ''}, default ${round(entry.default)}`
      lines.push(`  ${entry.key}  ${range}  ${entry.label}: ${about(entry)}`)
    }
  }
  const word = filter?.toLowerCase()
  const layers = layerInfo.layers.filter(layer => !word || layer.toLowerCase().includes(word) || layerInfo.about[layer].toLowerCase().includes(word))
  if (layers.length > 0) {
    lines.push('LAYERS  switch along the film in "layers" (true shows), hide for the whole film in "intro.hide"; an event is also fired again in "cues"')
    for (const layer of layers) lines.push(`  ${layer}  ${layerInfo.events.includes(layer) ? 'event' : 'state'}  ${layerInfo.about[layer]}`)
  }
  // A preset found by its name or description reads as the settings it sets (a page built before "sets" has none to show)
  const named = full ? presets.filter(preset => preset.name.toLowerCase().includes(word) || (preset.description ?? '').toLowerCase().includes(word)) : []
  if (named.length > 0) {
    lines.push('PRESETS  "preset": a starting point the film\'s "settings" go on top of')
    for (const preset of named) {
      const sets = Object.entries(preset.sets ?? {}).map(([key, value]) => `${key} ${typeof value === 'number' ? round(value) : JSON.stringify(value)}`)
      lines.push(`  ${preset.name}${preset.description ? `  ${preset.description}` : ''}${sets.length > 0 ? `; sets apart from Default: ${sets.join(', ')}` : ''}`)
    }
  }
  if (!full) {
    lines.push(`PRESETS  "preset": ${presets.map(preset => preset.name).join(' | ')} (a preset's name as the filter shows what it sets)`)
    lines.push(`INTRO PRESETS  "intro.preset": ${introPresets.map(preset => preset.name).join(' | ')}`)
    lines.push('TIME  "speed": the pace of the scene\'s time along the film, 0 (a still frame) to 4, as keyframes or one number')
    lines.push('Give a filter word for the full meaning of the keys that match it.')
  }
  return lines.length > 0 ? lines.join('\n') : `Nothing matches "${filter}". Call space_describe without a filter for every key.`
}
