import { SIMULATION_COLOR_SPECS, SIMULATION_SETTING_SPECS, type SimulationSettingSpec } from './simulation_specs'

// The Settings pane is as wide as its widest row and no wider. Its rows are set in Geist Mono, every
// character of which has one width, so a row's width is its characters in `ch`, measured by the browser on
// the pane's own type, plus its frame in rem: the widest name and value of any setting, worked out from the
// registry once with the page, keeps the pane fitted as settings come and go, with no row measured and at
// any text size. The rail beside it and so the panel take the width of what they hold (control_panel.tsx)
// A row's padding (0.75 rem each side), the gap between its name and its value, and the pane's own padding
// round the rows (0.75 rem each side)
const FRAME = 0.75 + 0.75 + 0.5 + 0.75 + 0.75
// A colour row's swatch and the gap after it, beside its hex value of seven characters
const SWATCH = 1 + 0.5
const HEX = 7

// The longest a value of a setting is written: at the ends of its range, its middle and its first step,
// which between them reach every sign, digit and word a value shows
function widestValue (spec: SimulationSettingSpec) {
  const { min, max, step, format } = spec
  return Math.max(...[min, max, (min + max) / 2, min + step, max - step].map(value => format(value).length))
}

function widestCharacters () {
  let slider = 0
  for (const spec of Object.values(SIMULATION_SETTING_SPECS) as SimulationSettingSpec[]) {
    slider = Math.max(slider, spec.label.length + widestValue(spec))
  }
  let colour = 0
  for (const spec of Object.values(SIMULATION_COLOR_SPECS)) colour = Math.max(colour, spec.label.length + HEX)
  return { slider, colour }
}

const { slider, colour } = widestCharacters()

// The pane's width, for the pane itself, which is set in the page's Geist Mono at 1 rem: a row's character
// is 0.75 of the pane's `ch`. The wider of the widest slider row and the widest colour row
const ROW_CH = 0.75
export const SETTINGS_PANE_WIDTH = `max(calc(${slider * ROW_CH}ch + ${FRAME}rem), calc(${colour * ROW_CH}ch + ${FRAME + SWATCH}rem))`
