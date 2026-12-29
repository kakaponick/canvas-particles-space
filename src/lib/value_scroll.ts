// A slider's value turned by the wheel (scroll_motion.ts): a notch moves a goal along the slider's steps, the value
// goes to it and lands. One wheel, so one value moves at a time
import { createScroller } from './scroll_motion'

export interface WheelValue {
  value: number
  step: number
  onChange: (value: number) => void
}

interface Run {
  read: () => WheelValue
  at: number
  goal: number
  // What it was last set to: a value a step or more away from it was moved elsewhere
  put: number
}

// A step of the slider, in the scroller's pixels
const STEP_PIXELS = 100
// The goal is met this near to it, as a share of a step: too little to see, and the scene is not written for it
const THERE = 0.01

let run: Run | null = null

function put (held: Run, next: number) {
  const { value, onChange } = held.read()
  held.put = next
  if (next !== value) onChange(next)
}

// A preset, a film or an agent has set it meanwhile: it stays where they put it
function movedElsewhere (held: Run) {
  const { value, step } = held.read()
  return Math.abs(value - held.put) >= step
}

const scroller = createScroller((_x, y) => {
  if (!run) return false
  const held = run
  if (movedElsewhere(held)) {
    run = null
    return false
  }
  const { step } = held.read()
  held.at += y * step / STEP_PIXELS
  const there = Math.abs(held.goal - held.at) < step * THERE
  if (there) run = null
  put(held, there ? held.goal : held.at)
  return !there
})

/** `next`: the new goal from the old; `at`: the wheel event's time */
export function turnValue (read: () => WheelValue, next: (from: number) => number, at: number) {
  if (run?.read !== read) landValue()
  const { value, step } = read()
  // Two notches that undo each other within a frame leave a run with no way to go
  const held = run && scroller.moving() ? run : { read, at: value, goal: value, put: value }
  const goal = next(held.goal)
  if (goal === held.goal) return
  const pixels = (goal - held.goal) / step * STEP_PIXELS
  held.goal = goal
  run = held
  scroller.turn(0, pixels, at)
}

/** Lands on the goal: the value that `read` tells, or any */
export function landValue (read?: () => WheelValue) {
  if (!run || (read && run.read !== read)) return
  const held = run
  const moving = scroller.moving()
  run = null
  scroller.stop()
  if (moving && !movedElsewhere(held)) put(held, held.goal)
}

// A press or a key takes the value as it was asked for, ahead of what they do with it themselves
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', () => landValue(), { capture: true, passive: true })
  window.addEventListener('keydown', () => landValue(), { capture: true, passive: true })
}

// A notch of the wheel, 100 px, turns a pace by 16%: 15 of them make it ten times as fast, or a tenth
const PACE_PER_PIXEL = 0.0015

/** A pace of the hand a turn of the wheel on, `pixels` toward the hand: slower. One that would pass its default (`own`) lands on it */
export function wheelPace (pace: number, pixels: number, min: number, max: number, own: number) {
  const next = Math.min(Math.max(pace * Math.exp(-pixels * PACE_PER_PIXEL), min), max)
  return (pace - own) * (next - own) < 0 ? own : next
}
