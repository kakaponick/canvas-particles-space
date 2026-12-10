# A reel: several films in one video

Its keys are `space_guide`'s; `films/reel/reel.json` is one.

- Reach for a reel when one film cannot be it: another setup of the scene that starts fresh (its own seed
  and warm-up), another kind of picture (the fall into the fractal), or a stretch of a film that exists
  (`"film": "films/horizon/horizon.js"` with `from` and `to`). What one scene does by tracks stays one
  film: a reel's clips share nothing but the frame.
- Make and check each clip alone first; in the reel it draws the same frames, so what is left to judge is
  the joins.
- `from` is paid for: the seconds before it are stepped unseen, so a clip cut from near the end of a long
  film costs nearly the whole film.
- A cut wants a change the eye can name (closer, another subject, another colour). Through black joins two
  pictures with nothing in common, and gives the narration a pause. A dissolve joins two pictures that
  rhyme: a round shadow into a round bulb of the fractal, one grid into another.
- Each clip carries its own copy of what it draws: before a thing's look changes in one clip, grep the
  reel's clips and its sibling films for it (`grep -n "earth" films/<reel>/clips/*.js`) and carry the change
  to each; a body the scene draws by keys (`planet`) is the same wherever the keys are.
- Words that run over a join go on both clips, in the same place and size.
- A clip written for another frame is drawn in the reel's: place its captions for the reel's frame.
- A reel's `input` keeps the cues of the take each line was spoken from until the line is voiced again, so a
  rewritten line's surviving cue words land at their old seconds: voice a rewritten line before judging its
  timing, and where two captions must keep an order, key the second to `Math.max(its word, the first + a
  beat)`.
