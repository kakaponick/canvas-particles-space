# C. The registry: what an agent can ask a knob

A spec (`simulation_specs.ts`) says a knob's unit, nature's value (`real`), what it needs to act (`gate`,
`mode`) and its category; `describe` gives them (`docs/settings.md`). A gate is held to the picture by
`scripts/gates.mjs`; `real` only to its slider's grid. The panel shows none of `real`, `gate` or `mode`, and no
package asks it to yet.
