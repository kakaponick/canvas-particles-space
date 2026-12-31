# Words on the film: captions, titles and text that explains

A caption's keys and marks are FILM_GUIDE's ("captions"); this is what each is for.

## Captions and titles

- Captions are in the language of the request, drawn over the finished frame, sharp at any zoom.
- Name what is on screen with `hole`, `einstein` and `companion`, which point a line at the thing and follow
  it (`angle` turns the line so two labels keep apart); say what is happening with plain `bottom` captions.
- One caption at a time in one place, half a second apart.
- In a vertical frame point a label from above or below (`angle` 90 or 270): a sideways one is pushed back
  from the edge.
- A caption the request did not ask for is named in the reply, with how to drop it.
- Write a line break (`\n`) where the break carries meaning; a long caption otherwise breaks at its spaces.
- Letters no bundled face holds (Chinese, emoji) are drawn in the machine's own face, which differs between
  machines; the plan's note names them.
- A narrated film shows its narration as subtitles: most viewers of a vertical reel watch without sound.
  They come from the voice by themselves (`voice.mjs speak` writes every word's seconds into the clips'
  input, and each `say:<line>` mark becomes that line's subtitles; the film-voice skill). A film with no
  voice yet speaks with `speak(text, seconds)`, which shows where the subtitles will stand. Their look is
  `subtitles`: `"emphasis": "box"` or `"grow"` for a reel that should hold the eye, `"uppercase"` for a loud
  one, `false` when the film's own captions carry every phrase.
- A vertical film for the platforms names them (`"platforms": "all"`, or `reels`, `tiktok`, `shorts`). Keep
  its own captions out of the subtitles' band (just above the platforms' caption, about 0.65 to 0.72 of the
  height), or move the subtitles above them (`subtitles.at`): two blocks there are a `Crowded:` line. At the
  top, a line centred at 0.135 and a number of size 0.12 at 0.165 clear every platform's header. A
  square or wide frame stands between bars on the platforms, its subtitles where its shape puts them, clear
  of the buttons.
- A title is the scene's own, lensed by the hole and lit like everything behind it (knobs/title.md): its
  words `titleText`, its face `titleFont`; the guide's recipe "A chapter title" is a card, `title('ACT
  TWO', 3)` in a script. One title on screen at a time.
- Words a viewer must read are type (a caption, or the title, which can crumble into the hole): words
  gathered out of the field are lit only while their particles move, so held they read as grey grain, and
  at a reel's size as dust; the field draws forms. Each word stands once on a frame, and the screen holds
  only what the voice says is there.
- A clip whose one line is the thought turns its subtitles off (`film({ subtitles: false })`) and draws the
  line as the title in their place (`titleOffset` 0.3 at 9:16), solid (`titleDust` 0, `titleGlow` 1.5,
  `titleSize` 0.7), falling on its word (`titleExit` 'Falls into the black hole', which needs Gravity on): a
  subtitle cannot fall. A thought of a few words can instead be the field's own words, let go into the hole.
- The bodies of `powers` and the title lie over the field's own words: place those clear of each body at its
  stop (the Earth at a frame of 10^7.65 m stands a sixth of the height, the words above it), and leave out
  of `bodies` a body a flight carries across them.
- Bars, a vignette, grain and a fringe over a whole film are four settings (knobs/film.md). The look of the
  whole frame (its light, contrast, colour, white) is the grade, knobs/grade.md: one look for a film, moved
  where the story turns; the same file says what breaks the bands of a dark gradient in the video.

## The type

A frame is read at a glance on a phone: one thing is plainly first, and every word reads at 12 points.

- Three steps, set by `size`, a share of the frame's short side:

  | Step | Size | Face | For |
  |---|---|---|---|
  | Headline | 0.05 and up | a display face (`unbounded`) | a chapter's heading, the number that is the shot's subject |
  | Text | 0.04 to 0.05 | `noto` | a sentence, a definition, a formula; the subtitles |
  | Label | 0.032 to 0.036 | `noto` | a name on the picture, a value beside a line, a source |

- One headline a frame; while the voice speaks the subtitles are its only words at the text step, the others a
  headline or labels.
- Words are white; secondary words a quieter grey (`#c3cede`) at the label step. One accent colour a film, for the
  stressed term of captions and subtitles alike; a second colour only for a second thing the film names in it
  (`films/fourth_dimension_pop`, clip 8: red for the hypothesis, gold for known physics).
- The scene lays a soft dark edge round every letter, enough over stars and dim gas with no plate.
- A label stands beside its thing; a sentence at the top line (0.135 of the height in a vertical frame) or in the
  subtitles' band; a source under its picture, clear of the subtitles' band.

## Text that explains

- A formula is written in the text (`r_{s} = 2GM / c^{2}`, `M_{☉}`, `10^{-35} m`) with the real signs (λ, Δ,
  ∞, ≈, √, →, ·, ×, −), on a line of its own under the words that name it, on screen as long as it takes to
  read twice.
- One stressed term a caption (`*{event horizon}`). `emphasis` makes the stress move, which takes the eye:
  `grow`, `underline`, `sweep` or `box`, played as the term arrives or at `emphasisAt`: the second the voice
  says it, `cues[line][word]` less the caption's start.
- A number that changes is a number in the text (`#{cameraZoom:1}×` reads the scene, `#{years:1}` the
  caption's own `values`). A counter says what the picture cannot: years passing, a distance closing, how
  many times slower the scene's time runs. Keep the words round it the same length as it grows, or `align`
  it `left`, so the line holds still.
- Words that arrive: `reveal: 'words'` over the seconds a sentence takes to say keeps the eye with a
  narration; `'lines'` builds a list one point at a time, each line when the picture reaches it; `'letters'`
  is a readout being typed. `revealAt` gives each word its second as the voice says it: the clip's `cues`
  less the caption's start.
- `spoken` stresses the word being said, karaoke-like: for a phrase of the film's own the voice says word for
  word.
- A column of text beside the picture: `at: [0.74, 0.4]`, `width: 0.4`, `align: 'left'`, the hole moved to
  the other side (`blackHoleX` near 0.36).
- `plate` is for words over a bright picture (a sheet at full strength, a zoom into the ring). `"plate": "auto"`
  darkens only as much as the picture under the words needs, at a cost of about 4 ms a frame while it shows; it is
  the cure for a contrast `Crowded:` line, or a darker place.
- Words on black (a caption while `fade` is 1): a quotation, a date, a question before the picture answers.
- Say the physics exactly, and check a claim's wording against it before drawing it: pieces of a ruler deep
  in a well are not equal, the space in them is, so draw unequal lengths with the same count of dots in each.
- An experiment is the instrument a lab builds today, named and drawn plainly: two mirrors on a block a few
  centimetres apart (an optical cavity), round trips of light counted in an atomic clock's second, the same
  count on Earth and on a satellite; the ruler a lab could build, never "a wire many kilometres long".

## How a line is written

A film's lines explain: plain statements built on checked facts, each with its number. The plan's `wording` note
names three slips by itself (a word of wonder, a line about the film, two questions in one line); the rest is read
line by line before the voice is made.

- Open on the first fact, or on the one question the film goes on to answer (`films/flat_galaxy`: «Где у
  Галактики верх, а где низ?»).
- A sentence gives the fact with its number and unit: «тяжелее Солнца, но уместилась бы внутри МКАД», where an
  advert would say «невероятно плотная».
- One question a line, answered by the next picture.
- The film speaks of its subject from the first line, the film itself unnamed.
- «Не X, а Y» where both halves are facts the film shows: «не рисунок, а карта».
- A belief corrected is named with whose it was and when; with no such holder it is left out, and the fact said.
- «Представьте» opens a thought experiment the next picture carries out (`films/sponge`, clip 7: paint for the
  sponge's walls).
- Effort is told by its facts: the years, the measurements, the names.
- A claim at its source's strength: measured, predicted, a hypothesis, each said as such
  (`films/fourth_dimension_pop`, clip 8, keeps the two apart on screen).
- The last line is the film's own: its last fact, or the sentence of its strongest picture; a slogan or a moral adds
  nothing the film showed.
