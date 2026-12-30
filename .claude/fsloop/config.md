# fsloop config

Verified: 2026-12-26 · 35efc563 · run b3a3e2c5

## Commands

Each runs from the tree's root, whole as it stands. `<main>` below is the main checkout, the first of `git worktree list`;
every other placeholder is the skill's.

| role | command |
|---|---|
| default | `master` |
| install | `pnpm install --offline --frozen-lockfile` |
| type-check | `node node_modules/typescript7/bin/tsc -p tsconfig.json && node node_modules/typescript7/bin/tsc -p tsconfig.node.json --noEmit` — here, a step of lint too: `src/` and `vite.config.ts`; the `.mjs` scripts have no types |
| lint | `pnpm lint` — here, on no pod: the whole repository, the types, every guard and the settings audit in it |
| test, one file | `node scripts/laws.mjs --subject <name>` — a file of `scripts/laws/` without `.mjs`; `node scripts/laws.mjs <words>` runs the laws whose sentence holds the words |
| unit tests | `node scripts/laws.mjs --subject <name>,<name>` — the subjects `git grep -lE '\bm\.<module>\b' -- scripts/laws scripts/mirrors/rows.mjs` finds for each changed module of `src/lib/` and for `particle_store`: a file that `SUBJECTS` of `scripts/laws.mjs` lists is its own subject, `rows.mjs` is `mirrors`; a module left with no subject is reached by the suite alone |
| guards | the lint command |
| suite | `pnpm test` |
| build | `node scripts/pod.mjs run --pod shared --no-page -- pnpm build` — proves that it builds; no `dist/` comes back |
| migrate | none — no database |
| worker | none — a static page with no server of its own |
| machine lock | `node scripts/pod.mjs run --pod shared --no-page -- <cmd>` — see Pods |
| production shape | none — the site keeps no data; `prod-check` still runs after every push, on Deploy check |
| shots | see Shots |
| find-polluter | none — the laws have no such runner |
| impeccable | `IMPECCABLE_QUESTION_DISABLED=1 ~/.claude/skills/impeccable/scripts/impeccable <verb>` |

Nothing tests `src/components/` or a store but `particle_store`, and there is no runner for them: a UI part has no red test
(`RED: —`). A state its brief must prove is a Shots line whose last step is `{"wait":"<selector>"}`, run by the orchestrator in
Verify; exit 2 says the state was not reached.

What else a change owes (shaders, mirrors, the disc's map, gates, stills, a bench) is the table of `CLAUDE.md`, "Checking a
change". The landing runs what `node scripts/land.mjs owes` lists as its own; what it lists as yours goes into the unit's
Done-criteria, and so does `node scripts/preset_stills.mjs --only <ids>` for a preset whose picture changed, which it does
not name.

## Pods

- The queue has places for several commands at once: lanes send theirs side by side, the suite and the build too.
- `scripts/laws.mjs` and every script that calls `podFirst` (`lab.mjs`, `gates.mjs`, `space.mjs`, the stills) send themselves
  there. Any other check, `bench.mjs`, `step_pair.mjs` and `step_hash.mjs` among them, and a script of your own go by the
  machine lock's line, without `--no-page` when they open the page; the line that benches two states of the page is in
  `docs/checks.md`, "The shared pods". Git, the install, `films.mjs made`, `pod.mjs` and `land.mjs` run here.
- The tree goes over as it stands when its place comes: leave it unedited while the line says `waiting for a place`.
- Exit 3: no verdict on the change, since no pod took the command or its pod ended in the middle. With no shared pod up,
  raise one by `withsecret RUN_POD -- node scripts/pod.mjs up shared --again` and send the command again. `up already` from
  it: another agent raises the pod, so send yours, which waits for it. `nothing is left of a yes`,
  or `up` itself ending with 3 (no card came free): the step is OPEN, and a new yes is the operator's to give.
- Exit 75: the connection was lost and the job may still run: `node scripts/pod.mjs wait` takes it up.

## Landing

- Every run takes the worktree mode, a run of one unit too: `land.mjs` refuses the main checkout, where the inline mode
  builds.
- Integrate lands by `CLAUDE.md`, "Working here", step 3, in place of the skill's Merge, Checks and Push. Once `gate
  integrate` is green: the run's commits folded into one that keeps the run's `Fsloop-` trailers; `node scripts/land.mjs`
  from `<wt>`, in the background; `git -C <main> push origin master`, its line in `logs/push.log` labelled `push`.
- It ends in `LANDED <sha>`, the landed commit, or in `REFUSED: <why>` with nothing landed: a failed check is Integrate's
  Red; a conflict is `git -C <wt> rebase master` and Resolve; a check `judged by no pod`, or no pod to land on, goes by Pods,
  exit 3, with no fix. Then `gate integrate`, the fold and the landing again.
- `land.mjs` runs without `--drop`, and the run's trees go by the skill's Removal, `spike-lease.mjs unlink` first, in place
  of step 4: a drop over a standing mirror empties `<main>/.claude/fsloop/spike/`, where the frame driver lives.

## Shared catalogs

- the settings: `src/lib/simulation_specs.ts`, `src/lib/setting_descriptions.ts`, `src/lib/settings_categories.ts`,
  `src/components/settings_body.tsx`, the copy list of a slider's reader (`docs/settings.md`, "A new setting"),
  `.claude/skills/space-scene/references/knobs/` — `.claude/skills/space-scene/scripts/audit.mjs`; a `gate` of a spec —
  `node scripts/gates.mjs --keys <keys>`, outside lint. `.claude/` is closed to implementers, so the orchestrator writes a new
  key into the knobs map in the lane before Verify; an implementer's lint red for that key alone is expected and goes
  under its OPEN with the key and its row
- the presets: `src/store/preset_store.ts`, `src/lib/preset_scenes.ts`, `src/lib/simulation_presets.ts`, `public/presets/` —
  the audit, `scripts/preset_stills.mjs check`
- the films: `films/*/meta.json` (its `made` is append-only), `public/films/` — `scripts/films.mjs check`,
  `scripts/film_stills.mjs check`
- `scripts/scene_kinds.mjs`, the modules the scene reaches — itself
- `scripts/laws.mjs`: `MODULES` — the suite; `SUBJECTS` — unguarded: a file of `scripts/laws/` it does not name never runs, and
  the suite stays green
- `scripts/mirrors/rows.mjs` — the suite; the rows on the card, `node scripts/lab.mjs mirrors`
- `CLAUDE.md`, `docs/` (its ledgers `*_cost.md`, "Laws waiting" of `physics_plan.md`), the friction log, `public/index.md` —
  `scripts/doc_sizes.mjs`, `scripts/doc_rot.mjs`
- `src/lib/texture_units.ts`, the uniform tables (`*_ROWS`, `src/lib/uniform_rows.ts`) — the type-check: a unit's number used
  twice, a component renamed, moved or taken out; what each unit holds at a draw, `node scripts/lab.mjs units`
- `package.json`, `pnpm-lock.yaml` — the install

## Roles

Paths are under `src/components/` unless they begin with `src/`.

| role | component |
|---|---|
| primitives | `ui/button.tsx`, `ui/slider.tsx`, `ui/sheet.tsx`; switch `controls/settings_section.tsx` (`SettingsSwitch`); select `controls/setting_slider.tsx`; text input `controls/setting_shape.tsx`; menu `controls/pop_menu.tsx`; tooltip `deck/tips.tsx`; dialog Radix Dialog, as the keys' sheet of `film_player.tsx` uses it |
| status dot | — |
| glossary tooltip | — |
| blocked action | — a pattern, not a component: `aria-disabled` with its reason, `film_mode.tsx`, `deck/bar.tsx` |
| confirm dialog / confirm button | `src/hooks/use_armed.ts`, armed in place, as `controls/preset_item.tsx` uses it |
| toast | `sayOverScene` of `src/store/scene_pointer_store.ts`, shown by `controls/interaction_hints.tsx`; over a film `sayOverFilm`, shown by `film_player.tsx` |
| empty state | — a pattern, not a component: the empty Bench, `deck/bench.tsx` |
| fact list | `controls/shortcut_list.tsx` |
| page header | `deck/bar.tsx` |
| adaptive toolbar | `deck/bar.tsx` (`useFold`) |
| status bar | — |
| data table | — |

## Design

- `PRODUCT.md` · `DESIGN.md` · system: `src/components/ui/`, `tailwind.config.js`, `src/index.css` · build: — not recorded
- the project's UI rules: `docs/ux.md`, the patterns and the rows, whose table names the file of each other
  part; a run's `CONVENTIONS:` lines go into its "Patterns" where every panel shares them, into its "Rows" for
  a row, else into the file its table names

## Shots

- the panels (the bar, a card, a menu, the palette), with nothing of the scene judged: `cd "<wt>" && node scripts/ui_page.mjs '<frames>'`, seconds a call, on this machine, no pod, no build; its head gives a frame's fields, the steps below are its own, the PNGs stand in `<wt>/scratch/shots/`. What follows is for a frame that shows the scene or a film
- raise: — no database; a state is given inside shoot, in the slot of its kind, and every frame starts from an empty localStorage:
  - storage, in `<fixture>`: `{"deck-v1":{"open":["black-hole"],"places":{"black-hole":{"dock":"left"}}}}`, a card kept open and docked left; other localStorage keys go in the same object
  - address, in `<url>`: `?film=<folder of films/>&t=<s>`, a film; it plays on, so the frame lands about 7 s after `t`
  - step, in `<steps>`: `{"eval":"window.space.preset.apply(\"Kerr\")"}`, `{"eval":"window.space.set({ blackHoleSize: 12 })"}`
- serve: — inside shoot: the pod builds the page of `<wt>`'s working tree and serves it there
- login: — no sign-in
- shoot: `cd "<wt>" && mkdir -p scratch "<run folder>/shots" && rm -rf scratch/shots && cp "<main>/.claude/fsloop/spike/toolkits/page-shots/page_shots.mjs" scratch/ && { node scratch/page_shots.mjs '[{"name":"<out>","url":"<url>","storage":<fixture>,"steps":[<steps>]}]' --viewport 1600x900; c=$?; cp scratch/shots/*.png "<run folder>/shots/"; (exit $c); }` — in the background with a 30 min limit: most of its time is the wait for the pod's card
  - one line takes every frame of a tree, an array item each; the PNG is `<run folder>/shots/<out>.png`
  - `<url>` is what follows the page's address, with no leading slash (Git Bash rewrites one); `""` is the page itself; `storage`, `steps`, `settle` and `region` may be left out; the driver's header has every step
  - a frame is taken when its JSON line says `"ok":true`; exit 1: one is suspect, 2: one was not taken and the others came back, 4: usage, 92: the page did not build
  - the card of controls: `{"press":"?"},{"wait":"[data-controls-list]"}`
  - Presets: `{"click":"[data-preset-in-use]"},{"wait":"[data-card=\"presets\"]"}`
  - a settings card: `{"click":"[data-family=\"<n>\"]"},{"click":"[data-category=\"<id>\"]"}`, n 0 View, 1 Particles, 2 Bodies, 3 Events, 4 Space, 5 Sky, 6 Image, the ids in `src/lib/settings_categories.ts`
  - Changed: `{"click":"[data-changed-button]"},{"wait":"[data-card=\"changed\"]"}`
  - the palette: `{"press":"/"},{"fill":["[data-palette]","<text>"]},{"wait":"[data-hit]"}`
  - a film's timeline, after a `?film=` address: `{"press":"t"},{"wait":"section[aria-label=\"Timeline\"]"}`
- stop: — the server and Chrome end with shoot's own command; one cut short: `node scripts/pod.mjs status` names this tree's job, its id beginning with the tree's folder name and `page_shots.mjs` in its line, and `node scripts/pod.mjs stop <job>` ends it; another id is another run's
- drop: — no database
- refuses: exits 3 and 75 as in Pods; exit 3 too when a variable of this machine's browser is set (`SPACE_DIST`, `SPACE_WAY`, `CHROME_PATH`, `SPACE_ELECTRON`, `SPACE_FFMPEG`, `SPACE_BROWSER_ENCODER`)
- defaults: English, dark, 1600x900, PNG
- shown: a frame the summary links is copied to `<main>/films/out/fsloop-<run id>/` first and linked there (`CLAUDE.md`, "Renders live in one folder")

## Deploy check

- A push of `master` deploys `https://space.xn--c6t.net/` on Cloudflare (`wrangler.jsonc`). It is out when `gh api repos/kakaponick/canvas-particles-space/commits/<sha>/check-runs --jq '.check_runs[] | [.name, .status, .conclusion] | @tsv'` prints `Workers Builds: canvas-particles-space completed success`, `<sha>` being `origin/master` right after the push, and the address answers 200; the page itself shows no sha.
- A deploy adds files alone: no migration, cron, table or setting.
