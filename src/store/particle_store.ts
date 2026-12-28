import { createWithEqualityFn } from 'zustand/traditional'
import {
  SIMULATION_COLOR_SPECS, SIMULATION_SETTING_SPECS, SIMULATION_SHAPE_SPECS, SIMULATION_SWITCHES, SIMULATION_SYSTEM_SPECS, SIMULATION_TEXT_SPECS,
  type SimulationColorKey, type SimulationShapeKey, type SimulationSliderKey, type SimulationSwitchKey, type SimulationSystemKey, type SimulationTextKey
} from '../lib/simulation_specs'

export interface ParticleColor {
  r: number
  g: number
  b: number
  enabled: boolean
  percent: number
}

// A setting a spec declares holds a value of its kind: a slider a number, a colour, a shape, a list of bodies and words a string,
// a switch true or false. Its default is its spec's (simulation_specs.ts)
type SpecValues = Record<SimulationSliderKey, number> & Record<SimulationColorKey | SimulationShapeKey | SimulationSystemKey | SimulationTextKey, string> &
  Record<SimulationSwitchKey, boolean>

export interface ParticleState extends SpecValues {
  // The particles' palette and the background's channels, 0 to 255: the settings with no spec
  colorPalette: ParticleColor[]
  backgroundR: number
  backgroundG: number
  backgroundB: number
  // The loops that lead the sliders, their JSON text, '' for none (knob_loops.ts)
  loops: string
  isPaused: boolean
  frameRateCap: number
  // How many times finer than the screen the picture is drawn each way
  renderScale: number
  measuredFps: number
  // The opening has handed the scene to the viewer (opening.ts): the hints show
  openingOver: boolean

  setBaseSpeed: (speed: number) => void
  toggleRing: () => void
  toggleRingFeed: () => void
  toggleBlackHoleFollowing: () => void
  // Moving a position slider anchors the black hole there
  setBlackHoleX: (x: number) => void
  setBlackHoleY: (y: number) => void
  setBlackHolePosition: (x: number, y: number) => void
  // Drops the black hole at a place on the screen, as shares of its width and height, and anchors it
  anchorBlackHoleAt: (x: number, y: number) => void
  addColor: (color: ParticleColor) => void
  removeColor: (index: number) => void
  updateColor: (index: number, updates: Partial<ParticleColor>) => void
  setBackgroundColor: (r: number, g: number, b: number) => void
  toggleLensing: () => void
  togglePause: () => void
  toggleField: () => void
  setFrameRateCap: (fps: number) => void
  setRenderScale: (scale: number) => void
  setMeasuredFps: (fps: number) => void
  toggleFpsCounter: () => void
  setOpeningOver: (over: boolean) => void
}

// A position on screen as a share of its size, kept to a tenth of a percent so presets compare equal
const toShare = (value: number) => Math.round(Math.min(Math.max(value, 0), 1) * 1000) / 1000

// Each spec's default, by its key
const defaultsOf = <Value>(specs: Record<string, { default: Value }>) =>
  Object.fromEntries(Object.entries(specs).map(([key, spec]) => [key, spec.default])) as Record<string, Value>
const SPEC_DEFAULTS = {
  ...defaultsOf(SIMULATION_SETTING_SPECS), ...defaultsOf(SIMULATION_COLOR_SPECS), ...defaultsOf(SIMULATION_SHAPE_SPECS),
  ...defaultsOf(SIMULATION_SYSTEM_SPECS), ...defaultsOf(SIMULATION_TEXT_SPECS), ...SIMULATION_SWITCHES
} as SpecValues

export const useParticleStore = createWithEqualityFn<ParticleState>((set) => ({
  ...SPEC_DEFAULTS,
  backgroundR: 0,
  backgroundG: 0,
  backgroundB: 0,
  loops: '',
  isPaused: false,
  frameRateCap: 0,
  renderScale: 1,
  measuredFps: 0,
  openingOver: false,
  // Star colors by temperature, from ~3500 K amber to ~12000 K blue-white
  colorPalette: [
    { r: 255, g: 196, b: 137, enabled: true, percent: 12 },
    { r: 255, g: 222, b: 190, enabled: true, percent: 22 },
    { r: 255, g: 249, b: 251, enabled: true, percent: 32 },
    { r: 222, g: 230, b: 255, enabled: true, percent: 22 },
    { r: 196, g: 213, b: 255, enabled: true, percent: 12 }
  ],

  setBaseSpeed: (speed) => set({ baseSpeed: speed }),
  toggleRing: () => set((state) => ({ ringEnabled: !state.ringEnabled })),
  toggleRingFeed: () => set((state) => ({ ringFeedEnabled: !state.ringFeedEnabled })),
  toggleBlackHoleFollowing: () => set((state) => ({ blackHoleFollowing: !state.blackHoleFollowing })),
  setBlackHoleX: (x) => set({ blackHoleX: toShare(x), blackHoleFollowing: false }),
  setBlackHoleY: (y) => set({ blackHoleY: toShare(y), blackHoleFollowing: false }),
  setBlackHolePosition: (x, y) => set({ blackHoleX: toShare(x), blackHoleY: toShare(y) }),
  anchorBlackHoleAt: (x, y) => set({ blackHoleX: toShare(x), blackHoleY: toShare(y), blackHoleFollowing: false }),
  toggleLensing: () => set((state) => ({ lensingEnabled: !state.lensingEnabled })),
  togglePause: () => set((state) => ({ isPaused: !state.isPaused })),
  toggleField: () => set((state) => ({ fieldEnabled: !state.fieldEnabled })),
  setFrameRateCap: (fps) => set({ frameRateCap: fps }),
  setRenderScale: (scale) => set({ renderScale: scale }),
  setMeasuredFps: (fps) => set({ measuredFps: fps }),
  toggleFpsCounter: () => set((state) => ({ fpsCounter: !state.fpsCounter })),
  setOpeningOver: (over) => set({ openingOver: over }),

  addColor: (color) => set((state) => ({
    colorPalette: [...state.colorPalette, color]
  })),

  removeColor: (index) => set((state) => ({
    colorPalette: state.colorPalette.filter((_, i) => i !== index)
  })),

  updateColor: (index, updates) => set((state) => ({
    colorPalette: state.colorPalette.map((color, i) =>
      i === index ? { ...color, ...updates } : color
    )
  })),

  setBackgroundColor: (r, g, b) => set({ backgroundR: r, backgroundG: g, backgroundB: b })
}))
