# One shot over several cards

The rules of `film_parts.ts`, `film_walk.ts`, `mcp/copy_share.mjs`, `scripts/film_cut.mjs` and `scripts/pod_film.mjs`: how a
film without cuts is shared among pods. What a copy holds and how a render goes on from one is [resume.md](resume.md)'s;
how a pod is raised, the `pod-swarm` skill's.

- **A stretch without cuts is walked once and drawn by all.** One pod **walks** it: steps its matter alone and leaves a copy
  of the scene ahead of each part. Every part goes on from its copy, draws unseen its **run-up**, the frames that lay the trails
  again, and then its own frames. Cuts come first: a reel is parted at them, and a stretch between two is walked only where
  there are more places for parts than stretches.
- **A walked frame is the step's two programs** (`SceneInput.matterAlone`, `docs/render.md`, "The step is two programs"): the
  matter's, and the picture's record of it, whose light times the next solve starts from, so the bytes are the drawn film's.
  It draws no stroke, fade, line or body. **What a frame leaves for a later one beside its layers is left by a walked one too**
  (`carryUndrawn` and `holdFlash` in the renderer): a new number of that kind joins them. `scripts/laws/film_parts.mjs` holds
  a walked scene's numbers to a drawn one's, and its `LAID` names those only a drawing lays.
- **The run-up is as long as the light**: back to where the brightest the trails can hold has rounded to nothing in a half
  float, by the film's own Trail Fade and speed at each frame (`lightFrom`), 184 frames of 60 Hz at the defaults. Where the
  run-ups together are longer than the walk (Trail Fade near 0), the walk draws the trails and its copies hold them.
- **A copy is taken where one scene alone is open**, before a dissolve and before a looping film's second scene, and the run-up
  is so much longer. A part begins on a key frame of the whole video.
- **The parts are to end together** (`cut`): a later one waits for the walk, so it is shorter. `COST` in `scripts/film_cut.mjs` is
  what a walked and an unseen frame cost beside a drawn one.
- **A copy goes from pod to pod**, by the port each serves (`mcp/copy_share.mjs`), under a name made for the film. A walk
  that fails is sent to each other pod in turn. A part sent a second time, its pod gone, steps every frame before its own itself.
- **One model of card draws a stretch**, asked before anything is sent. The driver may differ: three of the 595 branch gave
  the same bytes on RTX A4000. What holds it is **the seam**: each part draws the next one's first frame too, and where the two are
  not one to the byte nothing is joined, and the seam is named.
- **The streams are joined as they were encoded**, the sound laid under the whole. The encoder begins anew at a seam, so its first
  frames are off the whole's video by a tenth of a level in the mean light, as at any key frame.

## Checks

- The laws of `scripts/laws/film_parts.mjs`: where a film is cut, and what a walked frame leaves.
- `node scripts/parts_check.mjs <film>`: the film whole and in parts on one card, by the bytes of its frames, and the light of
  the decoded pictures at each seam. After a change to these files or to what a frame leaves for the next, on a film with what
  the change touches, a looping one and a reel with a dissolve.
- `pod_film.mjs --told` leaves the hash of every frame, by which a film over several pods is held to one drawn on one.
