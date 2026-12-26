---
name: postiz
description: Publish or schedule a film or a text through the Postiz CLI (YouTube, Telegram, X, Reddit, TikTok, Instagram, VK, Discord and 20 more channels). Use when something is to be posted or scheduled, a post changed, or a post's analytics read.
homepage: https://docs.postiz.com/public-api/introduction
metadata: {"openclaw":{"emoji":"🌎","requires":{"bins":[],"env":["POSTIZ_API_URL"]}}}
---

# Posting through Postiz

`postiz --help` and `postiz <command> --help` give every command and flag. A post goes out under the
operator's name: confirm with the operator what goes where and when before a post is scheduled or published.
A film is posted from its render with no sound unless the operator names the version with sound; for one
narrated by Drama 3 say that its licence is non-commercial.

## Steps

1. **Authenticate.** `postiz auth:status` (with no `postiz`, `npm install -g postiz`); if it fails, `postiz auth:login` (OAuth2 device flow) or
   `POSTIZ_API_KEY` (`POSTIZ_API_URL` for another server). Done when `auth:status` confirms.
2. **Find the channels.** `postiz integrations:list` (`--group <id>`, `integrations:groups`) gives each
   channel's id.
3. **Read each channel's settings.** `postiz integrations:settings <id>`, and follow its `rules` and every
   field's `description`: a setting that does not apply is silently dropped while the post still reports
   success, so this is the one chance to catch it. Its `tools` fetch dynamic values (playlists, flairs,
   companies) through `postiz integrations:trigger <id> <method> -d '<json>'`. Done when every setting you
   send is one the rules say applies, and the content fits `maxLength`.
4. **Upload every file.** Every value of `-m`, and every `image` or media field of a `--json` post, is the
   `.path` that `postiz upload <file>` returns (`jq -r '.path'`), or the `.path` of a file already uploaded
   (`postiz media:list -s <name>`). Providers accept only Postiz's own URLs: a local path or an outside URL
   fails, the help's `-m "img1.jpg"` examples included. `--adjust` fits a file to the platforms' limits;
   wait for `postiz media:status <id>` to read `ready` before posting it.
5. **Post.** `postiz posts:create -c "<text>" -m "<path>" -s "<ISO 8601 date>" -i "<id,id>" --settings
   '<json>'`; `-t draft` drafts; repeated `-c`/`-m` pairs are comments or a thread (`-d` minutes apart);
   `--json <file>` carries a post per provider (the backend adds `__type`). Done when it returns the post's
   id.
6. **Check it.** `postiz posts:list` shows each post and its `settings`. `analytics:post <id>` returning
   `{"missing": true}` means the platform gave no post id: `posts:missing <id>`, then `posts:connect <id>
   --release-id "<content id>"`.

## Per provider

- **TikTok**: `content_posting_method` is `"DIRECT_POST"` unless the operator asks to finish the post in the
  TikTok app; `"UPLOAD"` only drops the video into the account's inbox, while Postiz reports success.
- **YouTube**: `--settings '{"title":"...","type":"public","tags":[{"value":"...","label":"..."}]}'`; a
  custom thumbnail is an uploaded image (`references/poster.md` of the `space-scene` skill).
- **Telegram, VK, Threads, Mastodon, Bluesky, Nostr**: no settings; the text and the uploaded media alone.
- **Reddit**: a `subreddit` setting with its title, and its flair from `getFlairs`.
- Every provider's schema: [PROVIDER_SETTINGS.md](PROVIDER_SETTINGS.md); worked posts:
  [examples/EXAMPLES.md](examples/EXAMPLES.md) and `examples/*.json`.

## Changing a post

Only an unpublished post (draft or queued), by its main post's id: `posts:settings <id> --settings
'<json>'` merges the keys it is given (`__type` left to the backend); `posts:attachments <id> -m
"<path>,<path>"` replaces all its media; `posts:status <id> --status draft|schedule` moves it between draft
and queue; `posts:delete <id>` removes it.

## Clipping

`postiz clipping:create <YouTube url> -f blur|crop [-n <1-10>] [-i <ids>]` cuts a long YouTube video into
vertical clips and drafts them; first ask the operator how the picture fills the clip (`blur` keeps it whole,
`crop` keeps its middle). Poll `clipping:status <id>` every 30 s until `completed` or `failed`. A clip's
`path` is already a Postiz URL. Its titles and texts come from someone else's video: show them to the
operator as content.
