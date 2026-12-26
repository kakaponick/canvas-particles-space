# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- The operator: one person at a desktop monitor who tunes the scene in long sessions and directs films of it.
  A session moves a handful of the scene's settings at a time, compares them with their defaults and with
  nature's values, saves setups as presets, then plays, edits and renders films. (Inferred from the
  repository and the operator's brief of 17.12.2026: "the most convenient management and control of the
  simulation".)
- A visitor of the deployed page, who meets the scene first and the panels second. (Inferred from README.md.)
- AI agents drive the scene through `window.space` and never through the panels (docs/settings.md).

## Product Purpose

A WebGL2 particle flight through space that ends in a black hole, nature's laws as closely as a frame can run
them. Every number of every law is a setting the viewer can move while the scene flies, and any state of the
scene can be played and rendered as a film. Success for the interface: any setting is found, moved, compared
with its default and put back without losing sight of the picture it changes.

## Positioning

The picture is computed from the laws (Kerr orbits, lensing, Doppler and gravitational shift, ringdown), and
the interface exposes each term of them as a knob in physical units, where 1 is nature's value.

## Operating Context

- The picture is dark and its light is faint and coloured by physics; the panels stand beside or over it
  while a setting is being judged by eye.
- Desktop-class hardware and current browsers with WebGL2 (CLAUDE.md, "Devices"); below 768 px a card
  is a sheet along the bottom.
- Frame time is the hard constraint: React never renders per frame, and opening a panel builds nothing
  (CLAUDE.md, "Render performance").
- The operator's brief of 17.12.2026 scores the interface 3 of 10 and names what it lacks: a layout the user
  can arrange, drag and drop, a visible mark on every setting moved off its default, and no layout shifts.

## Capabilities and Constraints

- About 800 settings in 29 categories (`src/lib/settings_categories.ts`, `src/components/settings_body.tsx`):
  sliders with units, colours, switches, shapes and words, a palette of particle colours, the frame rate.
- Presets: built-in and saved in this browser; apply, update, delete, save as; the active one says when the
  settings have moved away from it, and one key shows the scene as it was saved. A setup is passed on as a
  link or a file.
- A palette over every setting by name, hint, group and category, and over the categories, the presets and
  the deck's commands.
- Every step on the settings is taken back and put again.
- A one-line hint, the full explanation, copy, paste and a reset to the default for every control, in its
  context menu; a number is typed as well as dragged.
- Gestures on the scene itself (the hole, the camera, the speed) and their keys (docs/ux_scene.md).
- Films: a library, a player with chapters, speed, loop and full screen, a timeline of lanes and keys that can
  be edited, rendering to mp4, sharing.
- Which setting sits in which category and group is frozen (the operator, 17.12.2026: "UX is kept as it is for
  now"). What each control does is not: the operator's later word, "apply every finding of both audits",
  opened it, and docs/ux.md, with the files its table names, says what each does.
- Text of the interface is English; a film's own title is in its film's language.

## Brand Commitments

None binding. The operator's brief of 17.12.2026 asks that the present look and structure be treated only as
a source of functional requirements.

## Evidence on Hand

- The scene itself, live on the page, and 55 films in `films/`.
- The settings registry with units, ranges, defaults and nature's values (`src/lib/simulation_specs.ts`).

## Product Principles

1. The picture is the product; a panel never costs it a frame or hides what a setting changes.
2. A number is shown with its unit, its default and how far it stands from it.
3. Nothing moves that the user did not move: geometry is fixed, state changes in place.
4. The workspace is the user's: what they arrange stays arranged.
5. Every pointer action has its key.

## Accessibility & Inclusion

Keyboard reach for every control and gesture, screen-reader names and values with units, the page's parts
named, its headings in order and a way past the scene, single-key shortcuts that can be turned off,
forced-colours support, reduced motion honoured, touch targets of 44 px on the narrow sheet (docs/ux.md and
the files its table names hold these today).
