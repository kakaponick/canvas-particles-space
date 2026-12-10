---
name: youtube-seo
description: A film's YouTube title, description, tags and keywords. Use when a film goes to YouTube, or for YouTube SEO, a video's title, description, tags or thumbnail text, or a channel's visibility in search.
---

# A film on YouTube: keywords, title, description, tags

Title, description and thumbnail carry one message. The poster is planned with the film (the `space-scene`
skill, `references/poster.md`); publishing is the `postiz` skill's.

## Steps

1. **Seeds.** 8 to 12 short phrases for what the film shows, in its voice's language: the subject ("fourth
   dimension"), its synonyms ("4d space", "tesseract"), the questions it answers ("what is gravity").
2. **Suggest.** `node scripts/yt_keywords.mjs "seed,seed,..." --serp 0 --out yt-keywords/<film>` (its
   header says what each column means). Done when `suggest.csv` is written.
3. **Pick.** Read `suggest.csv` and write 30 to 40 phrases about the film itself, one a line, to
   `yt-keywords/<film>/picked.txt`; the most offered are often a song, a game, a person or a typo.
4. **Search.** `node scripts/yt_keywords.mjs --search yt-keywords/<film>/picked.txt --out yt-keywords/<film>`.
   Done when every picked phrase has results in `serp.csv`; search an empty one again.
5. **Choose.** The primary keyword: high `per_day_med`, low `exact` (watched, and few titles answer it word
   for word). The secondary ones: the next phrases the film really covers. Every keyword is one the film
   answers, however popular another is.
6. **Write**, in the film's language:
   - **Title**: under 60 characters, the primary keyword within its first 55, an emotional hook and the
     film's authority beside it, conversational, capitals only for emphasis.
   - **Description**: the primary and secondary keywords in the first 2 to 3 sentences, its first 160
     characters standing alone; then links (the site, sources).
   - **Tags**: a short set of relevant phrases; the title and description weigh more.
   - **Thumbnail text**: the poster's few words, readable at phone size, high contrast.
7. **Keep the decision**: the phrases with their numbers, the title, the description and the tags go to
   `films/<film>/youtube.md` (as `films/fourth_dimension/youtube.md`; `yt-keywords/` stays out of git). Done when that file holds
   all four.
