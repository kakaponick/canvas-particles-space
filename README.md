# Gravitational Lensing Particle Simulator

A WebGL2 particle flight through space that ends in a black hole. Particles fly past the camera, and the black
hole pulls them in and bends the light behind it: a shadow, a photon ring and an Einstein ring. Stars can circle
it on real orbits, a second black hole can circle with it and send out gravitational waves, two grids show curved
space, and the camera zooms in on the shadow or pulls back. React drives only the deck; the scene runs in one
`requestAnimationFrame` loop.

The same scene can be scripted from the browser's console or by an AI agent through `window.space`, and rendered
to an mp4 film from a JSON description or a script (see [Films](#films)).

## Tech Stack

- **React** 18 and **TypeScript** 5, built with **Vite** 5
- **Tailwind CSS** 3, Radix UI primitives through shadcn/ui (`src/components/ui/`), lucide-react icons
- **Zustand** 4 - state; the animation loop reads the stores directly, so React never renders per frame
- **WebGL2** - instanced particle strokes and one full-screen composite pass for the lens, the ring, the opening
  and the grids. There is no fallback: a browser without WebGL2 gets a message instead of the scene
- **mediabunny** - encodes films to H.264 mp4 through WebCodecs; loaded only when a film is rendered. The film server uses the graphics card's encoder through ffmpeg instead on a machine set up for it (`docs/films.md`)
- **Vercel** - hosting (`vercel.json`) and Vercel Analytics

## Getting Started

### Prerequisites

- Node.js 18+ for the page; Node.js 22+ for the film server (`mcp/space_mcp.mjs`), which also needs Chrome,
  Chromium or Edge
- pnpm

### Installation

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Type check and build for production into dist/
pnpm build

# Preview production build
pnpm preview

# Lint
pnpm lint

# Frame time against an earlier commit (see docs/checks.md)
node scripts/bench.mjs page --against HEAD
```

## Opening

The page opens on its own, no click needed. A star brightens and explodes: its light races outward at
the on-screen speed of light, visible only where it strikes dust, which keeps glowing for a moment
(a light echo). The ejected matter follows more slowly and becomes the particle field. The core's light
reddens away as it collapses, a black hole forms and rings down, its shadow wobbling as its horizon does, and
it swallows the title and then drifts to your cursor. The whole opening takes
about 6 seconds. With the system "reduce motion" setting the explosion, fronts and wobble are skipped and
the scene fades in.

## Controls

On the scene:

- **Mouse movement**: the black hole follows your cursor with inertia
- **Mouse Look** (a switch of the Camera card): the camera as in a game. The cursor is hidden and the mouse turns the
  camera round and over the hole with no limit; Esc frees the mouse, a click on the scene takes it again
- **Click**: set a following black hole down where it is; a click on an anchored black hole picks it up
  again, and a click beside it moves nothing
- **Drag**: circle the camera round the black hole, wherever the hole stands. The right or the middle button
  slides the view, and so does Shift with a drag off the hole: it moves the camera across and up
- **Drag the black hole**, once it is anchored, to a new place: with Shift along one line; it holds on to the
  middle of the frame unless Alt is held. **Drag its edge** to size it
- **Wheel**: zoom toward the pointer; out past the whole picture the camera backs away. Turned
  sideways it slides the view. With Shift it changes Base Speed (up is faster), with Alt the black hole's
  size
- **Double-click**: zoom in on that point; on the black hole, frame it in the middle of the view
- **Right-click**: the scene's menu, for the black hole under the pointer or for that point of the scene. A
  click of the middle button puts the view back where the preset in use has it
- **The controls over the scene**, at the foot of its right side: a gizmo of the scene's three axes (drag it
  to turn the camera, press an end to look from that side) with a step of the turn on each side, and buttons
  for the hole's following, zooming, framing the hole, going back to the view before and putting
  the view back where the preset has it. They step aside for a card that floats over their place; on a
  narrow screen they fold to the gizmo and the hole's following, with a button that brings out the
  rest. An arrow at the frame's edge points to a black hole that is off the screen, and frames it when
  pressed
- **Touch**: swipe to circle the camera; drag the black
  hole with a finger; two fingers pinch to zoom, carry a zoomed-in picture and twist to roll it; a
  double tap zooms in on that point, or frames the hole; press and hold for the scene's menu
- **Keyboard**: Tab reaches the scene first. With the focus on it the arrow keys circle the camera; plus and minus zoom; I J K L slide the view; F frames the black hole;
  1, 3 and 7 show it from the front, the side and the top, with Shift from the other side; Home puts
  the view back where the preset has it; Backspace goes back to the view before, and with Shift forward
  again. W A S D move the black hole and the square brackets size it; Enter or Space sets it down or lets it
  follow the pointer; C puts it in the middle; Page Up and Page Down raise and lower Base Speed. Shift makes
  each step finer, Shift+F10 opens the scene's menu and Escape takes back a drag. A screen reader hears where
  the camera now stands
- **Your own hand**: the sheet of controls (`?`) lists all of this, and under the lists sets how fast a drag
  turns the camera and the wheel zooms, which way each goes, whether the wheel is a trackpad's two fingers,
  and whether the camera glides on after a drag

One bar along the top is where everything is opened from. At its left a field finds any setting, category,
preset or command by what you type (`/` from anywhere; the arrows and Enter take one; a slip of the hand is
forgiven). Then come the families of categories (View, Particles, Bodies, Events, Space, Sky, Image), each a
menu of its categories with a switch for every one that can be turned off and a count of what you changed in
it. After them come the measured frame rate, while FPS Counter is on, and the name of the preset in use, with
"changed" once your setup differs from it; a press on it opens the presets. At the right end: undo and redo,
Changed, the Bench, the films, the sheet of what the mouse, a finger and the keys do (`?`), fullscreen and
the deck's own menu. A bar too narrow for all of it drops the tools' names first, then gathers the families
behind one button and leaves the preset's name to the Presets row of their menu. A control drawn as a sign
alone (a tool of the bar, a card's buttons, the controls over the scene) shows its name beside it under the
keyboard's focus, and after a long press of a finger.

- **A category opens as a card**, as large as what it holds. Opened from the bar it stands under the bar,
  beside the middle of the frame, where the black hole is, and clear of the cards you kept, until you open
  another or press Escape. Keep it by its pin and it joins the stack along the nearer edge, so the frame
  between the stacks stays free for the picture and the next card; drag it out by its header, or ask its
  menu, and it floats where you put it. Several can stand at once; a floating card
  comes forward when pressed, takes more or fewer columns by its right edge and a height by its foot, and
  moves with the arrows on its header's handle; a kept card rolls up to its header; the layout is kept in
  this browser
- **A setting off its default is marked where it stands**: a point up in blue above the default, a point down
  in orange below it, where it came from written before where it stands (a slider's default, a switch's
  side, a colour's default swatch), with a reset at the row's end, and counted on its category and its
  family. **Changed** lists them all, each with its reset; where the camera stands is counted apart, as
  looking round changes no setup. A category's Reset puts its settings back at one press, which Ctrl+Z takes
  back, and leaves the camera where it stands: Home puts the view back. A setting whose effect the scene is
  still building shows a turning ring at its left until the picture has it
- **A category's switch**, in its card's first line and beside its name in the menu, takes the whole effect
  out of the picture and brings it back as it stood
- **A slider** is dragged from where its value stands, and with Shift ten times finer. A click on its number,
  Enter or a digit types the value, with or without its unit; a number past an end is taken as the end, and
  the scene says so, and text that is no value is answered with the range it takes. With the focus on it the
  arrows move it a hundredth of its range and Page Up and Page Down a tenth (with Shift one step and ten),
  Home and End go to its ends, and Delete or a double click puts it back on its default. A choice between
  named options is a list, a setting of two states a switch
- **Undo and redo**: Ctrl+Z takes back the last step on the settings (a drag, a preset, a reset, the hole
  moved or sized), and Ctrl+Shift+Z or Ctrl+Y puts it again; the bar's two buttons name the step. Looking
  round has a history of its own: with the scene in focus Backspace goes back to the view before and
  Shift+Backspace forward again, and the Previous view button over the scene goes back too
- **Compare and hide**: `\` shows the scene as the preset in use was saved, and again your settings; H puts
  the interface away and brings it back. Both, with `/` and `?`, can be turned off in the sheet of keys
  (Single-key Shortcuts)
- **The Bench**: the settings kept at hand for the task, in your order. Drag a setting by the mark at its left
  onto the Bench or its button in the bar, or add it from its menu
- **Passing a setup on**: over the presets' list, and in the deck's menu, Copy link makes a link that opens
  the scene with your settings, Save file writes them with your saved presets, and Load file reads such a file
- The cards show no help text: click the grip at a row's left or right-click the control (or press Shift+F10
  or the Menu key on it, or long-press it on a touch screen) for its one-line hint, what its unit counts, its
  full explanation, a reset to its default, copy and paste of its value, and Add to the Bench. The current
  settings are kept in this browser across reloads

### Settings

The cards are built from `src/lib/simulation_specs.ts`, which holds every slider's range, step, unit
and meaning; `window.space.describe()` reads the same text. The groups:

- **Presets**: **Default** is tuned for the look; **Schwarzschild** is a real non-rotating black hole as far as
  the scene shows one: a ray-traced lens and capture at the edge of the shadow; **Kerr** is the same hole spinning
  at 0.99, seen side-on. Twenty-five scenes stand under headings after them, one to a thing the engine draws:
  Matter (Accretion Ring, Gas Disc, Tidal Disruption, Star Rosette, Traced Disc, Spiral
  Galaxy), Light (Einstein Ring, Photon Ring, Light Front, Bent Light, Warp Flight), Space (Gravity Well,
  Curved Space, Space Lattice, Spinning Horizon, Hubble Flow, Observable Universe), Bodies (Magnetar, Earth,
  Binary, Merger, Supernova) and Show (Title Card, Particle Figure). Over the list the card shows a still of
  the preset under the pointer beside what it shows. Save your own setups under a name; they stay in this
  browser. Every length around the hole is in black hole radii, so Black Hole Size alone scales it
- **Playback**: Scene Motion (freeze the scene), **FPS Limit** (AUTO follows the display, or a cap of 30-240;
  motion speed does not depend on the frame rate) and FPS Counter; **Graphics**: Render Scale (the picture drawn up
  to twice finer than the screen and averaged down) and Antialiasing (SMAA), both kept in this browser
- **Camera**: where it stands and what it shows. The field is a column of particles flowing
  through space past the black hole, stepped with gravity along the true distance, and a camera circles the
  hole: **Orbit Angle** around it, **Elevation** above or below it, **Auto Orbit** in degrees a second. It moves
  off its circle (**Move Right**, **Move Up**, **Move In**, in radii), and **Zoom** magnifies the view: the scene
  is drawn anew at the zoom, not enlarged, so particles, orbits, the ring and the grids stay sharp and hairlines
  stay hairlines. While it is zoomed in the frame can look beside the black hole (**Pan X**, **Pan Y**, in
  radii) and, in a pair, at either black hole (**Pan in Pair**); it moves inside the picture the scene draws and
  stops at its edge.
  What stands in front of the holes is the Black Hole's section, matter drawn where
  the rays show it the lens's. The shadow, ring and
  lens look the same from every side, as a non-rotating hole's do; the orbiting stars, the second black hole, the
  sky and the space sheet turn with the camera (the sheet fades out as the camera comes level with it)
- **Particles**: the field (**Count**, 500-200 000; 24 000 by default, 12 000 on screens narrower than 768 px),
  its depth and spawn disc, Base Speed and its spread, the scroll step, particle size and how fast trails fade
- **Particle Lighting**: brightness, how brightness follows speed and depth, the opacity range, the pulse
- **Colors**: the particle palette, each colour with its share of the mix, and the background colour
- **Black Hole**: **Size** (shadow radius as a share of the screen's short side), the Event Horizon where
  particles are captured, the depth it sits at, **Spin** with the tilt and direction of its axis (a spinning
  hole's shadow flattens on the side turning toward the camera and shifts the other way, the photon ring follows
  it, the orbiting stars and the particles near the hole are dragged round, the particles as hard as **Frame Drag** says, and so is the light), **Gravity**, **Orbital Force**, **Inertia** (how much of the speed gravity gives the particles they keep: at 0 the classic look, near 1 they swing past the hole along bent paths), **Gravity Reach** (in black hole
  radii), Follow Cursor and how stiffly it follows, and its resting position
- **Second Black Hole**: a companion of **Size** (in main hole radii, 0 = none) at **Distance** from the main
  one. The two circle their common centre at the rate Kepler's law gives, faster as they close in (**Orbit
  Speed** scales it, its sign is the direction), each with its own shadow, lens, ring, gravity and well in the
  sheet, and send out a spiral of gravitational **Waves**. Below a Distance of 1 + Size their shadows overlap and
  the main hole grows by the companion's mass; at 0 they are one, an oval that keeps turning as it rings down and
  sends a last wave. The waves stretch the picture across their path and weaken as 1 over the distance, as real
  ones do
- **Photon Ring**: brightness, glow, thickness, the Doppler contrast between its approaching and receding sides,
  and the light that infalling particles leave on it
- **Gravitational Lensing**: every pixel's ray is followed round the black hole, spinning (Kerr) or not, so
  the Einstein ring, the mirrored image inside it and the thin rings of light that circled the hole come from
  the physics, and **Einstein Radius** (in black hole radii, 0 = no lens) places the camera
- **Orbiting Stars**: stars with real orbits around the black hole (**Count**, 0 = none): ellipses that precess,
  faster the closer they come, with a trace that stays lit for **Trail** seconds. The traces are lines kept
  around the black hole, so they move and grow with it. **Orbit Size**, **Eccentricity** and **Orbit Speed**
  (its sign is the direction) shape them; a star that crosses the Event Horizon lights the photon ring
- **Space Grid**: grids for explaining curved space, each off until its brightness is above 0. **Sheet** is a
  grid in the hole's equator, which the camera sees at a slant by its **Elevation**, dented where the black
  hole sits (**Well Depth**) by how much time is slowed there; gravitational waves ripple through it. **Lattice** is the same law in three dimensions:
  lines along all three axes around the black hole, drawn in towards it (**Lattice Pull**) by how much time is
  slowed at each node, with a cell of **Lattice Spacing** black hole radii; it is seen through the lens and is
  made for the camera that circles it. **Lensed Grid** is a flat grid on the sky read through the
  lens, so it shows what the lens does
- **Background Stars**: brightness, density and spacing

## Driving the scene from the console

Open the page with `?agent` in the address (in development `window.space` is always there) and call
`space.help()` in the console: it lists every command. `space.describe()` lists every setting with its range,
default and meaning; `space.set({ gravityStrength: 5 })`, `space.reset()` and
`space.preset.apply('Schwarzschild')` change the scene, and `space.opening.replay()` and `space.opening.skip()`
play the page's opening again and end it. The API is a separate chunk that visitors without `?agent` never
download. The `space-scene` skill in `.claude/skills/` is the manual for agents.

## Films

The scene can be rendered to an mp4 (1 s to an hour, H.264, up to 4K and 240 fps) from one JSON description: its length and
frame, a seed, starting settings, and a timeline: keyframes for any setting, among them the clocks of what
plays out in time (a supernova, a horizon ringing, a title arriving and leaving), slow motion and still
frames, a camera that zooms and pans, shapes drawn over the picture (lines and arrows, circles, charts,
pictures), captions and an optional narration. The same film is the same video on any machine. The page's
own opening is such a film, `films/opening/opening.json`, played over the viewer's settings.

```json
{
  "duration": 12,
  "preset": "Schwarzschild",
  "settings": { "gridSheet": 0.6, "orbitCount": 12 },
  "tracks": { "cameraZoom": [[0, 1], [12, 2.5]] },
  "captions": [{ "text": "Event horizon", "from": 2, "to": 8, "at": "hole" }]
}
```

A longer film is easier written as a script: JavaScript that plays the film forward, where no second is
written by hand, a part of a film is a function and a path is a function of time. It comes to the same JSON
(`films/language/language.js` is one):

```js
film({ preset: 'Schwarzschild', settings: { gridSheet: 0.6, orbitCount: 12 } })
set({ fade: 1 })
shot('arrival', () => {
  caption('A black hole, from a distance')
  to({ fade: 0 }, 2)
  wait(3)
})
shot('approach', () => {
  caption('Event horizon', { at: 'hole' })
  to({ cameraZoom: 2.5 }, 6, 'spring')
  slow(0.15, () => { wait(3) })
})
to({ fade: 1 }, 1.5)
```

- **For AI agents**: the `space` MCP server (`mcp/space_mcp.mjs`, listed in `.mcp.json`) has five tools:
  `space_guide` (the format, a page and its topics), `space_describe` (what can be set), `space_check`
  (a film read back as a timeline, with every mistake and its line), `space_preview` (frames of the film
  side by side, or one film with several values of a setting, each frame told in numbers) and `space_render` (the mp4,
  with where it is black, stands still, jumps, rushes or stops). Run `pnpm build` first; it needs Node 22+ and Chrome, Chromium or Edge.
  The `space-scene` skill in `.claude/skills/` is the manual that goes with them: every setting by the physical
  law it belongs to, how to drive the live page through `window.space`, how to make a film that reads, the same
  tools from a shell (`scripts/space.mjs`) and a check that agents reach every knob (`scripts/audit.mjs`).
- **An agent that has only the address** learns the rest from it: the page's HTML carries a short description
  of `window.space` behind `?agent` for a reader that runs no script, and the address answers with the same
  text when asked for markdown (`Accept: text/markdown`). The text is `public/index.md`.
- **By hand**: open the page with `?agent` and call `await space.film.render(film, { download: 'film.mp4' })`
  in the console; `space.film.guide()` prints a page of the format, `space.film.guide('all')` the whole of it.
- **A film that explains**: captions take the text popular science is written in. `r_{s} = 2GM / c^{2}` is drawn
  with its lowered and raised parts, `*{event horizon}` in an accent colour, `#{cameraZoom:1}` or a counter of the
  caption's own is a number read from the film as it plays; Greek, mathematics and the signs of the Sun and the
  planets are bundled (Noto Sans, Noto Sans Math, Noto Sans Symbols), so they are the same on every machine; a
  caption can arrive a letter, a word or a line at a time, stand on a plate, in a column, on black, or point at a
  distance from the hole. `films/horizon/horizon.js` is a 40 s film about the event horizon made of these.
- **Several films in one**: a JSON object with `clips` is a reel, taken by the same tools: clips of the scene and
  of the fractal one after another, each a film's JSON, a script or a path to a film that exists, cut to a
  stretch with `from` and `to`, joined by a cut, through black or by a dissolve. `films/reel/reel.json` goes from a
  stretch of `horizon.js` into the fractal and out to a stretch of `graphics.js`.
- **A film that draws**: `graphics` lays shapes over the picture: a line or an arrow, a circle or an arc, a
  rectangle, a small chart with a dot that walks along its curve, a picture. A shape can ride on the scene (its
  places in black hole radii, following the hole, the zoom and the pan) and read its numbers from the film, so a
  ring stays on the Einstein radius while a track moves it. `films/graphics/graphics.js` is a 34 s film made of these, with
  a camera that pans from the centre of a pair to its second black hole.
- **A film to start from**: `films/showreel/showreel.json` is a 50 s tour of what a film can do (the opening with its own
  title, a zoom with labels on the shadow, the lens changed by keyframes, orbiting stars, the sheet, two black
  holes merging). `node films/showreel/sound.mjs` writes its soundtrack, `films/showreel/out/showreel.wav`, to give
  `space_render` as `audio`; `node films/showreel/voice.mjs` then lays a narration over it
  (`films/showreel/out/showreel_voiced.wav`), spoken by a [VoiceStudio](https://github.com/debpalash/VoiceStudio) running on
  this machine, in a designed voice or in the voice of a recording named in `SHOWREEL_VOICE`. Rendered videos
  and sound files in `films/` stay out of git.
- **Five more films** in `films/`, each built on one thing the scene can do. `exposure.json`: trails that never
  fade and a field that only gravity moves, so the black hole draws a knot with its own pull. `rosette.json`
  (square): orbiting stars whose precession weaves a rosette, until a growing horizon takes them. `graph_paper.json`:
  the lens travelling over the lensed grid, wound up by Twist, then two lenses. `rapid.json` (60 fps): the opening
  stretched until the light takes four seconds to cross the frame. `waltz.json` (vertical, 60 fps): two black
  holes closing and parting over the sheet before they merge.
- **The zoom on its own**: `films/zoom/zoom.json` (60 fps, silent) pushes in from 1× to 8× on the photon ring, which
  stays a line of a pixel and a half, cuts between 1×, 2×, 4× and 8×, travels with the black hole over the lensed
  grid at 4× and pulls back with the trails streaking behind the camera.

### Watching films in the browser

The clapperboard button in the bar opens the film mode: a film plays live on the page, drawn as it plays
by the same players that render the mp4, so every frame on screen is the frame the video will have. When the
machine falls behind, a frame is stepped without being shown, and the film slows down rather than skip ahead. It
plays films of the scene, fractal films and reels, as JSON or as scripts. The panel opens a film from a file, or
from a file dropped anywhere on the page or text pasted onto it; it also lists the films opened before and the
films in `films/`, which are bundled with the page and stand on shelves by kind: Films, Reels, Fractal zooms,
and Scratch for the trial films, which opens when asked. A film whose shapes use a picture, or a reel that names
other files, asks for those files, and they can be opened or dropped next to the film; files in `films/` are
found by themselves. From Scene turns the scene as it is set now into a 20 s film. Under the picture there is Play
and Pause (Space or K) and the film's progress. Save MP4 renders the film on this machine at the quality chosen;
Film File and Copy hand over the film's own text. `?film=kerr_around` in the address opens a film of the library
straight away.

### Mandelbrot zoom

The film renderer has a fork that draws a zoom into the Mandelbrot set instead of the scene, as deep as asked:
×10¹⁵, where ordinary doubles give out, ×10³⁰⁰ or ×10¹⁰⁰⁰. A fractal film is one JSON object (target, depth or
pace, palette, frame); `window.space.fractal.guide()` and the `space_fractal_guide` tool give the format, and
`space_fractal_preview` and `space_fractal_render` (or `space.mjs fractal-preview` and `fractal-render`) draw it.
The camera falls into a Misiurewicz point, where the set has structure at every depth. That point is placed by
Newton's method on BigInt to as many bits as the deepest frame needs. Every pixel is drawn on the graphics card
as the offset of its orbit from that point's orbit (perturbation), with an exponent of its own so it never
underflows, and rebased so the zoom has no glitches. `"loop": true` makes a clip that falls forever when played
on repeat. A fractal film is a timeline too: the pace, the turn and the colours move along keyframes, and it takes
a fade, captions with a live ×10ⁿ, and shots. It can be written as a script in the films' own language
(`space.fractal.script`). `films/mandelbrot/mandelbrot.json` falls for 60 s to ×10⁶⁰, `films/mandelbrot_loop/mandelbrot_loop.json` is a 12 s
loop, and `films/mandelbrot_story/mandelbrot_story.js` tells a fall in words, speeding up past the depth where ordinary numbers give
out and stopping there. The film mode on the page plays a fractal film like any other.

## Project Structure

```
src/
├── components/
│   ├── particle_canvas.tsx      # Animation loop, frame-rate cap, pointer and touch input
│   ├── workspace.tsx            # The deck over the scene: its bar, its cards and their stacks
│   ├── film_mode.tsx            # The film mode: a film played live, opened and saved
│   ├── settings_body.tsx        # Every setting, built once with the page
│   ├── deck/                    # The bar with its menus and palette, a card, Changed, the Bench, a mark's name
│   ├── controls/                # Sliders, switches, presets, colours, the hint menu (hint_menu.tsx)
│   └── ui/                      # shadcn/ui components
├── lib/
│   ├── scene.ts                 # The scene apart from the page: one frame from its inputs
│   ├── particle_simulation.ts   # The particle field as it is born, and the numbers a step is given
│   ├── field_step.ts            # The field's step, a vertex shader: its door, its main and the join of its parts
│   ├── step_*.ts                # The step's parts: the laws, the loops (space, the sheet, a shape), the gas,
│   │                            # births, light, the stroke, its numbers and the record
│   ├── field_feedback.ts        # The field's buffers on the graphics card, the step's pass, the ring's light
│   ├── camera_pose.ts           # The camera: where it stands and looks
│   ├── particle_renderer.ts     # WebGL passes: trails, particles, orbits, composite, space sheet
│   ├── webgl_shaders.ts         # The door to the GLSL sources and to gl_program.ts, the making of a program
│   ├── composite_shader.ts      # The composite pass, joined from composite_sky, _grid, _lens, _bodies, _show, _film
│   ├── stroke_shaders.ts        # The trails' fade and a particle's stroke; line_shaders.ts the traces, the lattice, the flows
│   ├── sheet_glsl.ts            # The space sheet's shared GLSL; grid_shaders.ts its lines; behind_glsl.ts the sides of the holes
│   ├── finish_shaders.ts        # The bloom and the finish
│   ├── uniform_rows.ts          # A packed uniform as a row: its components' names for the GLSL and for its send
│   ├── texture_units.ts         # The renderer's texture units, each by name
│   ├── simulation_specs.ts      # Name, range, unit and meaning of every setting
│   ├── simulation_presets.ts    # Named snapshots of the settings
│   ├── preset_scenes.ts         # The twenty-six scenes among the built-in presets, as what each sets
│   ├── setting_gates.ts         # What a setting needs to act, read off its spec's gate and mode
│   ├── opening.ts               # The page's opening: the film films/opening over the page's own settings
│   ├── orbiters.ts              # Stars in real orbits around the black hole
│   ├── companion.ts             # A second black hole: the pair's orbit, merger and waves
│   ├── space_grid.ts            # The space sheet: its lines and where its well goes
│   ├── space_lattice.ts         # The space lattice: its lines in three dimensions
│   ├── ring_energy.ts           # Light that infalling matter leaves on the photon ring
│   ├── title_sprite.ts          # What the title's sprite is: its faces, its style, its measure
│   ├── title_draw.ts            # Draws the title's sprite, for the page and a film to hand the scene
│   ├── black_hole_motion.ts     # Spring follow of the black hole
│   ├── base_speed.ts            # Base Speed range and the scroll dial
│   ├── scroll_motion.ts         # How everything the wheel moves goes to its goal, as Lenis scrolls
│   ├── panel_scroll.ts          # The same for every list of the page that scrolls
│   ├── value_scroll.ts          # The same for the value of a slider
│   ├── frame_pacing.ts          # Keeps a one-off stall from making the scene jump
│   ├── random.ts                # Seeded random generator of a scene
│   ├── scene_api.ts             # window.space: the scene for agents and the console
│   ├── agent_values.ts          # How values given to the API and to films are checked
│   ├── film.ts                  # A film: its JSON format, the plan made from it, its guide
│   ├── film_script.ts           # A film written as a script, and the script's guide
│   ├── film_render.ts           # Plays a film in a scene of its own: mp4 and contact sheet
│   ├── film_live.ts             # Plays a film live on the page, paced by the clock (film_session.ts drives it)
│   ├── film_library.ts          # The films of films/, bundled for the film mode
│   ├── film_captions.ts         # Captions drawn over a film's frames
│   ├── reel.ts                  # A reel: several films in one video, its format and guide (reel_render.ts plays it)
│   ├── film_graphics.ts         # Shapes drawn over a film's frames: lines, circles, charts, pictures
│   └── caption_text.ts          # The marks a caption's text takes
├── store/
│   ├── particle_store.ts        # Simulation settings and runtime state
│   ├── settings_persistence.ts  # Keeps the current settings across reloads
│   ├── preset_store.ts          # The built-in presets (Default, Nature's, the scenes) and the saved ones
│   ├── setting_changes.ts       # Which settings stand off their defaults, and which way each moved
│   ├── setting_history.ts       # The steps on the settings, and the view's own, taken back and put again
│   ├── setting_inert.ts         # Which settings change nothing as the scene stands, for their rows
│   ├── setting_pending.ts       # Which settings the scene is still building the effect of, for their rows
│   ├── workspace_store.ts       # The deck: the cards open, where each stands, the Bench's pins, the folds
│   └── film_store.ts            # The film mode: the film in it, how it plays, the films opened before
├── hooks/                       # The palette's store, a narrow screen, the preset in use, what the scene waits for
├── app.tsx                      # Main app component
├── main.tsx                     # Entry point; loads window.space in development or with ?agent
└── index.css                    # Global styles and the bundled fonts
mcp/space_mcp.mjs                # The space MCP server: films from a shell or an agent
films/                           # Example films (.json and .js) and the showreel's sound scripts
public/index.md                  # The page's description for agents
public/presets/                  # The built-in presets' stills (scripts/preset_stills.mjs draws them)
.claude/skills/space-scene/      # The manual for agents, with the knob map and the audit
```

## License

MIT. The fonts in `public/fonts` are under the SIL Open Font License; the Noto faces' copy of it is
`public/fonts/noto-OFL.txt`.
