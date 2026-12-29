# A reel: several films in one video

Its keys are `space_guide`'s; `films/engine_tour/engine_tour.json` is one.

- Reach for a reel when one film cannot be it: another setup of the scene that starts fresh (its own seed
  and warm-up), or a stretch of a film that exists
  (`"film": "films/opening/opening.json"` with `from` and `to`). What one scene does by tracks stays one
  film: a reel's clips share nothing but the frame.
- **Check each clip alone first**: write the reel's `platforms` into the clip's own `film({ ... })` too and preview it
  with its words (`--input`, a file of the clip's `input`), so a caption under a platform's header is a `Crowded:`
  line there; without them neither its preview nor `review.mjs sheets`, which draws a reel's clips alone, tells of it.
  In the reel it draws the same scene, so what is left to judge is the joins.
- `from` is paid for: the seconds before it are stepped unseen, so a clip cut from near the end of a long
  film costs nearly the whole film.
- **A cut wants a change the eye can name** (closer, another subject, another colour). Through black joins two
  pictures with nothing in common, and gives the narration a pause. A dissolve joins two pictures that
  rhyme: a round shadow into a round star, one grid into another.
- Each clip carries its own copy of what it draws: before a thing's look changes in one clip, grep the
  reel's clips and its sibling films for it (`grep -n "earth" films/<reel>/clips/*.js`) and carry the change
  to each; a body the scene draws by keys (`starSystem`) is the same wherever the keys are.
- Words that run over a join go on both clips, in the same place and size.
- A clip written for another frame is drawn in the reel's: place its captions for the reel's frame.
- A reel's `input` keeps the cues of the take each line was spoken from until the line is voiced again, so a
  rewritten line's surviving cue words land at their old seconds: voice a rewritten line before judging its
  timing, and where two captions must keep an order, key the second to `Math.max(its word, the first + a
  beat)`.
