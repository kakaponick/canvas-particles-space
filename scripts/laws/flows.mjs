// The flows (src/lib/flows.ts): matter told where to go, on a path of two powers, its fall and its turn. Under
// Gravity Pace those come of the field's law (gravityPace): the field's matter on its circles and falling from
// rest at infinity, by Gravity, Pull Falloff, Relativity and Far Clock, as the stars and the step move.
//
// gravityPace's units are handed over: lengths in the hole's Schwarzschild radii and times in r_s / c, so GM is
// 1/2 and light's speed 1. A flow's radius is the shadow's, SHADOW_RADII of them, as the scene has it.
import { frameOf } from './stand_in.mjs'

const GM = 0.5
// The flow: born twelve of its radii out and falling to one, the new flow's
const FROM = 12
const TO = 1

export default function flows ({ law }, m) {
  const { gravityPace, PACE_SWIRL, PACE_FALLOFF, PACE_FALL, PACE_LIFE, FLOW_SEGMENTS } = m.flows
  const { createOrbitTuning } = m.orbiters
  const { SHADOW_RADII, REFERENCE_FPS } = m.units
  const out = new Float64Array(4)
  const pace = ({ gravity = 1, falloff = 2, relativity = 0, farClock = 0, from = FROM, to = TO } = {}) => {
    gravityPace(out, from, to, SHADOW_RADII, 1, 1, { ...createOrbitTuning(), gravity, falloff, relativity }, farClock)
    return { swirl: out[PACE_SWIRL], falloff: out[PACE_FALLOFF], fall: out[PACE_FALL], life: out[PACE_LIFE] }
  }
  // The flow's path at `r` Schwarzschild radii, as the shader follows it: its turn, radians per r_s / c, and the
  // speed along the radius, both by the far camera's clock
  const turnAt = (p, r) => 2 * Math.PI * p.swirl * Math.pow(r / SHADOW_RADII, -p.falloff)
  const fallAt = (p, r, from = FROM, to = TO) => {
    const first = from * SHADOW_RADII
    const last = to * SHADOW_RADII
    return Math.abs(Math.pow(first, p.fall) - Math.pow(last, p.fall)) / p.life / (p.fall * Math.pow(r, p.fall - 1))
  }
  const ends = [FROM * SHADOW_RADII, TO * SHADOW_RADII]

  law('Gravity Pace at Newton\'s knobs turns a flow at Kepler\'s rate, r^-1.5, and lets it fall along r^1.5 in the time a fall from rest at infinity takes between its radii', t => {
    const p = pace()
    const radius = SHADOW_RADII
    t.within('the turns a second at one radius', p.swirl, Math.sqrt(GM / radius ** 3) / (2 * Math.PI), 1e-12)
    t.within('the power the turn falls by', p.falloff, 1.5, 1e-12)
    t.within('the power whose r^power falls evenly', p.fall, 1.5, 1e-12)
    t.within('the fall\'s time, r_s / c', p.life, 2 / 3 * Math.abs(ends[0] ** 1.5 - ends[1] ** 1.5) / Math.sqrt(2 * GM), 1e-12)
    t.within('at Gravity 4, the turn twice as fast', pace({ gravity: 4 }).swirl / p.swirl, 2, 1e-12)
  })

  law('Gravity Pace follows Pull Falloff: a pull falling as r^-n turns a flow as r^-(n + 1) / 2 and lets it fall along that power from rest at infinity; at n 1 or less nothing falls from there and the flow keeps its own fall', t => {
    for (const n of [1.5, 3, 6]) {
      const p = pace({ falloff: n })
      // The pull at the shadow's edge is GM / R^2, falling from there as (R / r)^n (Pull Falloff)
      const A = GM * Math.pow(SHADOW_RADII, n - 2)
      const power = (n + 1) / 2
      t.within(`at Pull Falloff ${n}, the turn at one radius, radians per r_s / c`, 2 * Math.PI * p.swirl, Math.sqrt(A * Math.pow(SHADOW_RADII, -n - 1)), 1e-12)
      t.within(`its turn's power`, p.falloff, power, 1e-12)
      t.within(`its fall's power`, p.fall, power, 1e-12)
      t.within('its fall\'s time', p.life, Math.abs(ends[0] ** power - ends[1] ** power) / (power * Math.sqrt(2 * A / (n - 1))), 1e-12)
    }
    const flat = pace({ falloff: 1 })
    t.within('at Pull Falloff 1, the turn\'s power', flat.falloff, 1, 1e-12)
    t.is('and no fall of its own', Number.isNaN(flat.fall) && Number.isNaN(flat.life), true)
  })

  law('With Relativity and by a far camera\'s clock, a flow under Gravity Pace turns at Schwarzschild\'s rate at both its radii, sqrt(GM / r^3), and falls there at (1 - r_s / r) sqrt(r_s / r) c', t => {
    const p = pace({ relativity: 1, farClock: 1 })
    t.within('the turn\'s power, Kepler\'s', p.falloff, 1.5, 1e-12)
    for (const r of ends) {
      t.within(`the turn at ${r.toFixed(2)} r_s`, turnAt(p, r), Math.sqrt(GM / r ** 3), 1e-12)
      t.within(`the fall's speed there`, fallAt(p, r), (1 - 1 / r) * Math.sqrt(1 / r), 1e-12)
    }
  })

  law('By its own clock (Far Clock 0) a flow under Gravity Pace turns at both its radii at the proper rate of Schwarzschild\'s circle, sqrt(GM / r^3) / sqrt(1 - 1.5 r_s / r), and falls at Newton\'s speed sqrt(r_s / r) c', t => {
    const p = pace({ relativity: 1 })
    for (const r of ends) {
      t.within(`the turn at ${r.toFixed(2)} r_s`, turnAt(p, r), Math.sqrt(GM / r ** 3) / Math.sqrt(1 - 1.5 / r), 1e-12)
      t.within(`the fall's speed there`, fallAt(p, r), Math.sqrt(1 / r), 1e-12)
    }
  })

  law('The scene hands a flow under Gravity Pace Kepler\'s pace round the hole it shows: the field\'s pull, GM = Gravity c^2 r_s / 2 at the scene\'s light, in the flow\'s radii, at Relativity and Far Clock 0 and both 1 alike', t => {
    const flow = { flowA: 1, flowAFrom: FROM, flowATo: TO, flowASwirl: 0.3, flowATrail: 0.4, flowGravity: 1 }
    const paceOf = knobs => {
      const frame = frameOf(m, { ...flow, ...knobs })
      const shown = frame.flows[0]
      const seconds = 0.4 / (shown.piece * FLOW_SEGMENTS)
      const turn = shown.law[1]
      return { swirl: shown.wound / (seconds * 2 * Math.PI * Math.pow(FROM, -turn)), turn, fall: 1 / shown.law[0], seconds, step: frame.step }
    }
    const newton = paceOf({ gravityRelativity: 0, gravityFarClock: 0 })
    const { light, holeRadius, gravityStrength } = newton.step
    t.above('the hole\'s shadow, CSS pixels', holeRadius, 1)
    // GM / R^3 a 60 Hz frame squared, R the shadow's radius in pixels, r_s = R / SHADOW_RADII
    const kepler = Math.sqrt(gravityStrength * light * light / (2 * SHADOW_RADII * holeRadius * holeRadius)) * REFERENCE_FPS
    t.within('the turns a second at one radius', newton.swirl, kepler / (2 * Math.PI), 1e-9)
    t.within('the turn\'s power, held in a float', newton.turn, 1.5, 1e-6)
    t.within('the fall\'s power, held in a float', newton.fall, 1.5, 1e-6)
    t.within('the fall\'s seconds', newton.seconds, 2 / 3 * Math.abs(FROM ** 1.5 - TO ** 1.5) / Math.sqrt(2 * kepler * kepler), 1e-9)
    const schwarzschild = paceOf({ gravityRelativity: 1, gravityFarClock: 1 })
    t.within('by a far camera\'s clock with Relativity, the same turn a second at one radius', schwarzschild.swirl, newton.swirl, 1e-9)
    t.within('and its power', schwarzschild.turn, 1.5, 1e-6)
  })
}
