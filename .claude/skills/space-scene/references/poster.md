# The poster: a YouTube thumbnail planned with the film

The thumbnail is a banner looked at for under a second, before the film and most often instead of it: one
idea and a question the film answers. With the title it decides who clicks and, by what it promises, who
stays; YouTube weighs both. So a film to be published is planned from its poster: the picture first, then
the film that keeps its promise. The poster and the title are one package; the `youtube-seo` skill writes
the title and the description, this file the picture.

1. **The idea before the timeline.** One sentence: why a viewer clicks, what the poster shows, the moment
   of the film it comes from, and its words ("the ring lit from below, the hole a third of the frame, words:
   ONE SECOND TO FALL"). Intrigue, the answer kept for the film: an unusual object, a before and after, the
   moment just before something happens. The picture shows the what and the title the why, or the other way
   round. The film reaches that moment in its first seconds where it can, in its first third at the latest,
   in the poster's mood: a poster the film does not keep gets the click and loses the viewer.
2. **The niche first.** Open the posters of the top results for the film's main phrases (`videos.csv` of
   `scripts/yt_keywords.mjs` holds their ids; a poster is `https://i.ytimg.com/vi/<id>/hqdefault.jpg`) and
   make what is missing there: another colour, closeness or composition.
3. **One focus, at most three elements**: the subject, the background, and the words or one arrow, designed
   for 160 to 360 px wide on a phone:
   - the subject (the hole, the ring, a merger's two holes) a third of the frame or more, set off from a
     plain background by its silhouette, light, a glow;
   - the eye lands on the subject first, then on the words: the rule of thirds, or subject and words on
     opposite halves;
   - two or three colours, one an accent in a contrasting pair (blue and orange, black and yellow),
     saturation and local contrast a little above the film's; the accent any colour but red, YouTube's own.
     Let the sky, a nebula or the stars reach the edges, since a pure black or white edge loses the
     poster's border in the dark or light theme.
4. **Three to five words, or none**, adding context or an emotion to the title, never repeating it; a number
   reads faster than a word. In the viewers' language, one caption in a heavy plain face (`unbounded`, which
   holds Cyrillic, or `orbitron`), its line 1/8 to 1/6 of the frame's height (`size` 0.125 to 0.17), light
   on dark with a `plate` over a busy picture, one key word or number in the accent (`*{word}`). A word that
   does not read small is cut, not shrunk; a picture that says it alone takes no words.
5. **Where it is shown.** Keep the bottom right corner (the length) and the bottom edge (the watched bar)
   free; the middle holds the point, since a vertical crop of a 16:9 poster shows only the middle; no
   channel logo.
6. **A film of its own, at 4K**: `films/<name>/posters/poster.js` (or `.json`) with `"size": "4k"`
   (3840x2160; 1280x720 is the least a Test & Compare take may be), the film's `seed`, the settings of the
   moment it shows (in a script, the function that makes that shot), a `warmup` long enough for the trails,
   a second or two of `duration`, the words as its caption. It stages the moment again, still and lit for
   it, since a frame of the film is often smeared by motion and weak in light. A Short gets a vertical
   poster of its own, `"width": 2160, "height": 3840`.
7. **Two or three takes that differ in their idea**, not in a shade (with words and without, close and
   whole, another colour scheme), each a file (`posters/poster.js`, `posters/poster2.js`), for Test &
   Compare in YouTube Studio on the desktop (up to three; Shorts have none), which picks by share of watch
   time.
8. **Draw each as a still**, several in one call: `node .claude/skills/space-scene/scripts/space.mjs still
   films/<name>/posters/poster.js scratch/poster.jpg 1.5`, each take's jpg copied where films/README.md,
   "Renders", says; then the shrink test at a phone feed's 168 px, `still films/<name>/posters/poster.js
   scratch/poster_small.jpg 1.5 168`. Done when at that size it is clear what happens and a squint leaves
   one bright patch, the subject; simplify what fails.
9. **The user chooses.** Show the takes side by side with the titles they were made for, say which you
   would publish and why. Done when each take holds every step above, is a JPG under 50 MB, and everything
   on it is ours or licensed and within the community guidelines.

Report the poster with the film: the chosen jpg's path and the others', its words, the film's second it
promises, the titles beside it.

To publish, the jpg goes through `postiz upload` (up to 10 MB) and its `id` and `path` become the post's
`thumbnail` (the `postiz` skill). YouTube takes a custom thumbnail only from a verified channel, a JPG or PNG
under 50 MB, with a daily limit ("Daily custom thumbnail limit reached": wait 24 hours). The API Postiz sets
it through may still hold the old 2 MB limit: a refused thumbnail goes in by hand in YouTube Studio.

Once it is out, read the poster with retention against the channel's own films: a high CTR with viewers
leaving early means the poster promised more than the film gives; a low CTR with viewers who stay means the
poster does not sell a good film, and that film gets a new poster. Keep a table of the tests (film, what was
tested, which take won): after ten or fifteen it shows what this channel's viewers click.

Rules: [YouTube Help, custom thumbnails](https://support.google.com/youtube/answer/72431?hl=en),
[Test & Compare](https://support.google.com/youtube/answer/13861714).
