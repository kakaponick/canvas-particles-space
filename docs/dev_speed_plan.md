# The development loop: what is left

What shortens the way from an edit to its answer and is not built yet. The commit that builds a piece deletes it here; the
last one deletes this file and the line of `docs/checks.md` that names it.

| Piece | Changes | Done when |
|---|---|---|
| Vite 8 | the packages, `vite.config.ts` | `vite build` timed before and after on one pod is faster, the laws hold, the preset stills keep their bytes |
| A pod warm before its first command | `up` of `scripts/pod_client.mjs` | the packages, master's page and its browser stand when `up` says ready, or soon after |

- **Vite 8** bundles by Rolldown (Rust) and no longer brings esbuild (Go), which the laws, the landing, the audit and
  `vite.config.ts` take from it: esbuild becomes a package of the project's own. A law's key holds esbuild's version, so the
  change runs every law once.
- **Read again after two days of work**, from the logs (`pod.mjs waits`, `land.mjs log`): the seconds before a command, how
  many browsers were warm, `pnpm test` on a new pod. Over eight sessions before these tools a still took 17 s, and
  `pnpm test` 446 minutes in 53 landings.

Weighed and left:
- A law keyed by the functions it ran in place of its subject. It would cut the runs that find their kept results and
  still run nearly every law (97 of the 446 minutes); it needs a trial of its own, since a wrong key passes a broken law.
- The heaviest law itself, two fifths of a run with nothing kept.
- A dev server in place of the built page on a pod: another bundle has to be shown to draw the same bytes first.
- Oxlint (Rust). It named every fault planted for this repository's rules, but the rules on form and on the wheel run
  there as JavaScript plugins, and the whole takes 2.3 to 3.4 s, as long as ESLint on its kept results. It wins only a
  checkout's first lint (ESLint 18 s). Its own rules alone take 0.3 s: worth another look if the rules on form go.
- The laws or the model of the card in Rust or Go. A law runs the page's own modules and the shader's own text; a copy in
  another language would be a second text to hold against the first. Kept runs win the time without one.
- uv (Rust) for a pod's Python packages: they come after the pod takes commands, so they hold up only a first job in
  Python.
- A command that waits for a pod which finds no card: it still waits, as `pod.mjs --help` says.
- DVC and moon for a chain's steps. DVC takes no steps from a folder git ignores (`scratch/`) and keeps no output outside the
  repository (`/tmp`), where chains stand; moon keeps its cache in each checkout. Both are told every file by hand, where
  `kept.mjs` sees them.
