import { SIMULATION_COLOR_SPECS, SIMULATION_SETTING_SPECS, type SimulationSettingSpec } from './simulation_specs'

// The Settings panel is as wide as its widest row and no wider. Its rows are set in Geist Mono at 12 px,
// whose every character is 0.6 em wide, so a row's width follows from its characters: the widest name and
// value of any setting, worked out from the registry once with the page, keeps the panel fitted as settings
// come and go, with no row measured
const CHARACTER = 12 * 0.6
// A row's padding (12 px each side) and the gap between its name and its value
const ROW_FRAME = 12 + 12 + 8
// A colour row's swatch and the gap after it, beside its hex value of seven characters
const SWATCH = 16 + 8
const HEX = 7
// The panel's own padding round the rows (12 px each side), and the rail of categories beside them: its
// 36 px tabs, 4 px either side, and its 1 px edge
const PANE_PADDING = 12 + 12
export const RAIL_WIDTH = 36 + 4 + 4 + 1
// The widest the panel goes on a wide screen; a narrow one is taken whole (control_panel.tsx)
const PANEL_MAX = 420

// The longest a value of a setting is written: at the ends of its range, its middle and its first step,
// which between them reach every sign, digit and word a value shows
function widestValue (spec: SimulationSettingSpec) {
  const { min, max, step, format } = spec
  return Math.max(...[min, max, (min + max) / 2, min + step, max - step].map(value => format(value).length))
}

function widestRow () {
  let widest = 0
  for (const spec of Object.values(SIMULATION_SETTING_SPECS) as SimulationSettingSpec[]) {
    widest = Math.max(widest, (spec.label.length + widestValue(spec)) * CHARACTER)
  }
  for (const spec of Object.values(SIMULATION_COLOR_SPECS)) {
    widest = Math.max(widest, (spec.label.length + HEX) * CHARACTER + SWATCH)
  }
  return Math.ceil(widest) + ROW_FRAME
}

export const SETTINGS_PANEL_WIDTH = Math.min(PANEL_MAX, RAIL_WIDTH + PANE_PADDING + widestRow())
