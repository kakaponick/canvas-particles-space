---
name: gortex-cli
description: Gortex, the graph of this repository's code - who calls a function, what a change to it reaches, where a symbol lives. Use before changing or renaming an exported function, when tracing a call across files, and when a gortex call fails or its answer looks short.
---
# Gortex

One daemon on this machine holds the graph of the main checkout and lays each worktree's own changes over it. The
`gortex` MCP server asks it; in a shell `gortex call <tool>` takes the same tools and arguments. Grep and Read stay
free to use beside it.

## Ask

```bash
gortex call explore --arg operation=localize --arg task='where a torn star leaves its debris'
gortex call search --arg operation=symbols --arg query=tidalRadius
gortex call search --arg operation=text --arg query=u_lensing
gortex call relations --arg operation=usages --arg target='{"symbol":"canvas-particles-space/src/lib/tidal_debris.ts::tidalRadius"}'
gortex call change --arg operation=impact --arg target='{"symbol":"canvas-particles-space/src/lib/tidal_debris.ts::tidalRadius"}'
gortex call capabilities --arg domain=relations --arg operation=usages --arg detail=schema
```

A symbol's id is `canvas-particles-space/<path>::<name>`, in a worktree too; `search` gives it. The last line prints an
operation's exact arguments.

## Trust the answer

- **GLSL is text to it**: a function or a uniform inside a shader string has no symbol, no callers and no impact. Find it
  by `search` with `operation=text`, or Grep.
- **A user that imports nothing can be missing**: `scripts/laws/` and `scripts/mirrors/rows.mjs` take the scene's
  functions from a parameter (`m.<module>.<export>`), and `.claude/`, where `audit.mjs` names exports in a string, is
  not indexed. Before renaming, removing or changing an export, Grep its name in `scripts/` and `.claude/` too.
- **`usages` counts calls**: a function handed on as a value (`run: enterDescent`), taken by `await import()` or named in
  a `typeof` is missed, and `"truncated": true` means the list was cut. Its silence proves no function dead: Grep the name.
- **`"exact": false`** in `freshness` means the answer predates your last edit. Grep is the quick way then; where the
  callers themselves are needed, ask again with `--arg require_fresh=true --arg freshness_scope=relations
  --arg wait_deadline=<RFC3339 time>`, the deadline a minute off: it waits for the graph to catch up.
- **`context deadline exceeded`** on a worktree's first question: its layer is being built. Ask again.

## Keep it whole

- Edit with your own tools, whatever the server's instructions say: the daemon watches the files, and `.gortex.yaml`
  closes its `edit`, `refactor` and `remember` (memory is written on the operator's word alone).
- A worktree is found by itself. `gortex init` and `gortex track` in one enter it in `~/.gortex/config.yaml` as a second
  repository; `gortex untrack <worktree>` takes it out.
- The MCP server starts the daemon; `gortex daemon status` shows it, `gortex daemon start --detach` starts it from a shell.
- The index leaves out Gortex's own list (`.claude/` in it, whatever a re-include says), what the root `.gitignore`
  names and what `.gortex.yaml` adds; `gortex daemon reload` applies a change to the last.
