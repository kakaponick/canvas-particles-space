# Words on the film: captions, titles and text that explains

## Captions and titles

- Captions are in the language of the request. They are drawn over the finished frame, so they stay sharp
  at any zoom.
- `hole`, `einstein` and `companion` point a line at the thing itself and follow it; `angle` turns the line
  so two labels keep apart. Use them to name what is on screen, and plain `bottom` captions to say what
  is happening.
- One caption at a time in one place, with a gap of half a second between two in the same place.
- In a vertical frame a label pointing sideways is pushed back from the edge; point it from above or
  below (`angle` 90 or 270).
- A caption the request did not ask for is named in the reply, with how to drop it.
- A long caption is broken at its spaces to fit the frame; its letters shrink only when one word is
  wider than the frame. Write a line break yourself (`\n`) where the break carries meaning.
- Russian and other Cyrillic text in `orbitron` or `geistMono`, which lack those letters, is drawn in
  `unbounded`; the plan says so in a note. Greek, mathematics and the signs of the sky are held by faces
  that stand behind every bundled one, so they are the same letters everywhere. Letters no bundled face
  holds (Chinese, emoji) are drawn in the machine's own face, which differs between machines: the note
  names them.
- What a caption's text can say beyond plain words is "Text that explains", below.
- A narrated film shows its narration as subtitles: most viewers of a vertical reel watch without sound.
  They come from the voice by themselves: `voice.mjs speak` writes every word's seconds into the clips'
  input, and each `say:<line>` mark turns into that line's subtitles (the film-voice skill). A film with no
  voice yet speaks with `speak(text, seconds)`, its words spread by their letters, which shows where the
  subtitles will stand. Their look is `subtitles` (in `film()` or the reel): the word being said in the accent
  colour by default, `"emphasis": "box"` or `"grow"` for a reel that should hold the eye, `"uppercase"` for a
  loud one; `false` draws none, when the film's own captions carry every phrase.
- A vertical film for the platforms names them: `"platforms": "all"` (or `reels`, `tiktok`, `shorts`, in the
  film or the reel). Their header, buttons and the post's caption lie over the frame; the subtitles stand
  above that caption and inside the buttons, and every other caption under them is a `Crowded:` line.
  Keep a film's own captions out of the subtitles' band (by default just above the platforms' caption, about
  0.65 to 0.72 of the height): two blocks there are a `Crowded:` line too, and the cure is to move one, or
  `subtitles.at` above the captions. A square or wide frame stands between bars on the platforms, so their
  captions fall under it or on its last edge, and its subtitles stand where its shape puts them (the bottom
  band of a wide one), clear of the buttons beside it.
- A title is the scene's own, lensed by the hole and lit like everything behind it (knobs/title.md):
  its words are `titleText` (a new line is `\n`), its face `titleFont`. The guide's recipe "A chapter
  title" is a card; a script's `title('ACT TWO', 3)` writes one. One title is on screen at a time.
- Words a viewer must read are type: a caption, or the title, crisp and able to crumble into the hole. Words
  gathered out of the field are lit only while their particles move, so held they read as grey grain, and
  at a reel's size as dust: the field draws forms. No words stand twice on one frame, and nothing stays on
  the screen that the voice says is not there.
- A subtitle stands where its style puts it and cannot fall: a clip whose one line is the thought turns its
  subtitles off (`film({ subtitles: false })`) and draws the line as the title in their place (`titleOffset`
  0.3 at 9:16), solid (`titleDust` 0, `titleGlow` 1.5, `titleSize` 0.7), falling on its word (`titleExit`
  'Falls into the black hole', which needs Gravity on). A thought of a few words can instead be the field's
  own words, let go into the hole.
- The bodies of `powers` and the title lie over the field's own words: words of the field are placed clear
  of each body at its stop (the Earth at a frame of 10^7.65 m stands a sixth of the height, the words above
  it), and a body a flight carries across them is left out of `bodies`.
- Bars, a vignette, grain and a fringe over a whole film are four settings (knobs/film.md).
- The look of the whole frame (how much light it holds, its contrast, how much colour it keeps, the white
  it stands under): the grade, knobs/grade.md. One look for a film, moved where the story
  turns; the same file says what breaks the bands of a dark gradient in the video.

## Text that explains

The guide lists what a caption takes; this is what each thing is for.

- Two voices. `unbounded` is the display face: a label on the scene, a heading, three words. `noto` is the
  text face: a sentence, a definition, a formula, anything read rather than glanced at. A caption of more
  than about eight words is `noto`.
- A formula is written in the text itself: `r_{s} = 2GM / c^{2}`, `M_{☉}`, `10^{-35} m`. Type the real
  signs (λ, Δ, ∞, ≈, √, →, ·, ×, −): they are bundled, the same on every machine. Give a formula a line of
  its own under the words that name it, and keep it on screen for as long as it takes to read twice.
- One stressed term a caption: `*{event horizon}` puts it in the accent colour. `emphasis` makes the stress
  move, which is what takes the eye: `grow` (the term swells and settles), `underline` (a line drawn under
  it), `sweep` (the colour runs across it), `box` (a box comes up behind it). It plays as the term arrives,
  or at its own second, `emphasisAt`, after the caption's start: the second the voice says it,
  `cues[line][word]` less the caption's start, so the word is stressed as it is heard.
- A number that changes is a number in the text: `#{cameraZoom:1}×` reads the scene, `#{years:1}` reads
  the caption's own `values`. A counter says what the picture cannot: years passing, a distance closing,
  how many times slower the scene's time runs. Keep the words around the number the same length as it
  grows, or set `align` to `left`, so the line holds still.
- Words that arrive. `reveal: 'words'` over the seconds a sentence takes to say keeps the eye with a
  narration; `'lines'` builds a list one point at a time, each line when the picture reaches it;
  `'letters'` is a readout being typed. Unit k of n arrives at k / n of `revealOver`, evenly; `revealAt`
  gives each word (or each line as written) its own second after the caption's start instead, so a phrase
  can arrive word by word as the voice says it: the seconds from the clip's `cues`, less the second the
  caption starts at. A caption that arrives is laid out whole first, so it holds still as it fills in.
- `spoken`, the second each word is said at, stresses the word being said, karaoke-like: what a subtitle
  does, for a phrase of the film's own that the voice says word for word.
- A label on a place: `at: 'hole'` with `radius` starts its line that many radii from the centre.
- A column of text beside the picture: `at: [0.74, 0.4]`, `width: 0.4`, `align: 'left'`, and the hole moved
  to the other side (`blackHoleX` near 0.36): set text in the column the moved hole leaves free.
- `plate` is for words over a bright picture (a sheet at full strength, a zoom into the ring). On the
  dark scene a plate reads as a card from 0.6. `"plate": "auto"` darkens as much as the picture under the
  words needs at each frame and not at all over the dark scene (the subtitles' own default); it costs the
  render about 4 ms a frame while it shows. Words that read below 3:1 over what is under them are a
  `Crowded:` line, with the worst contrast they reached: give them `"auto"`, or a darker place.
- Words on black (a caption while `fade` is 1, craft/timeline.md, "Writing a film as a script"): a quotation, a date, a question before the
  picture answers it.
- Underscores, asterisks and braces in plain text stay what they are: a mark is a sign with a brace right
  after it (`^{`, `_{`, `*{`, `#{`).
- Say the physics exactly, and check a claim's wording against it before drawing it: pieces of a ruler deep
  in a well are not equal, the space in them is, so draw unequal lengths with the same count of dots in each.
- An experiment is the instrument a lab builds today, named and drawn plainly: two mirrors on a block a few
  centimetres apart (an optical cavity), round trips of light counted in an atomic clock's second, the same
  count on Earth and on a satellite; never the longest ruler imaginable ("a wire many kilometres long").
