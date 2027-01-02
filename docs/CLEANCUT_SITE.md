# The CleanCut site

How builtuseful.com is put together since it became CleanCut's own site
(live since 2026-12-23; the version for 2.1, with the guides, since 2026-12-25).

## The pages

| Page | What it is |
| --- | --- |
| `index.html` | Since 2027-01-01 the front page of Built Useful, with CleanCut, Notes and Envelopes. Both apps stand side by side in the first screen, also on a phone, then each has a band with eight things it does; four free tools show, the others open with a tap (a new tool goes into the list inside `<details class="more">`). Its first script sends the old links to a part of CleanCut's page (`/#get`, `/#qa`, `/?sent`) on to `/cleancut/` |
| `cleancut/index.html` | CleanCut's home page: each feature with a small demo, Try a mix, Q&A, Get CleanCut. **Since the evening of 2027-01-01 the owner wants the library first** (folders, plays anywhere, subtitles, drive checks, backup) and muting as one medium part, here and wherever CleanCut is described. The box `#names` ("Coming next") holds Name & organize in words only. On the day 2.2.0 is out: real pictures instead of the box, second tile, first line of the page, its line on the front page New links to CleanCut go to `/cleancut/`, and to buying it `/cleancut/#get` |
| `notes/` | Notes by Built Useful: its page, and one folder for each guide. `built.css` has what these pages and the front page add to `cleancut.css`. The films and pictures (`assets/notes/`, `assets/home/`, `assets/share-built.jpg`) come from `marketing/video/` in the Note and Calendar Build folder: the real app, with made-up people |
| `support.html` | Install, key, moving a license, refunds, a word that slipped through, folders and drives, update, uninstall, older versions |
| `privacy.html` | What the app sends, what stays on the Mac, what the site counts |
| `terms.html` | License, refunds, no warranty, the FFmpeg notice (`#ffmpeg`), who runs it |
| `guides/` | How-to pages people search for (since 2026-12-25), each in its own folder. Plain pages; `marketing/site/guides.py` in the Auto Download repository wrote them. The prices of other companies on them are checked by hand: look again once a month and change the date |
| `swear-word-counter/`, `clean-subtitles/`, `movie-file-check/`, `plex-name-check/`, `swear-jar/`, `bleep/`, `censor-beep/` (its files come from `beep_files.mjs`), `clean-song/`, `clean-swear-words/`, `subtitle-sync/`, `foreign-parts-subtitles/`, `add-subtitles-to-mp4/`, `how-many-movies-fit/`, `plex-library-list/` (reads names with `plex-name-check/check.js`), `movie-permission-slip/`, `kodi-profanity-filter/` | The free tools. `marketing/site/counter_page.py` and the `*.src.js` beside it (Auto Download) write them: an edit made here, in the HTML or JS, is lost at the next build. Same for `guides/` and `guides.py`. Both builders write the links to `/cleancut/` since 2027-01-01 |
| `press.html` | Facts, pictures and the demo video, for whoever writes about it. Its files are in `assets/press/` (the video is made by `marketing/video/make.sh` in Auto Download) |
| `thanks.html` | After buying. Not in the sitemap, marked noindex |
| `404.html` | Its links start with `/`, because it is shown at any address |
| `cleancut.html` | The old address. Forwards to `/cleancut/`, keeping what follows `?` and `#` |
| `envelopes.html` | The Envelopes page, at its old address. Off the menus |
| `polishkey.html`, `snaptask.html`, `about.html`, `apps.html` | Still at their addresses. Off the menus and out of the sitemap |

Envelopes, PolishKey and SnapTask keep their help and privacy texts, folded up
at the bottom of Support and Privacy. `support.html#envelopes`,
`privacy.html#envelopes`, `#polishkey` and `#snaptask` still open them:
stores, sign-in screens and the older pages may point there.

Two chats work on this site: CleanCut (Auto Download) and Notes (Note and Calendar Build). Before a push: `git fetch`, merge `origin/main`, `python3 scripts/check_site.py`. A new free tool also gets a tile on `index.html`.

## The files

- `cleancut.css`: the look. Dark is the app's Pulse, light its Focus; the
  colors are at the top. It follows the visitor's system setting. The switch
  in the menu sets `data-theme` and remembers it in the browser.
- `cleancut.js`: the menu, the look switch, "Send this to my Mac", the values
  from `site-config.js`, and the visit counter.
- `home.js`: the demos on the home page.
- `assets/icons.svg`: every icon, by name.
- `favicon.svg`, `assets/icon-96.png`, `favicon.ico`: the site's icon (Google shows no SVG one).
- `googlee463842c3397a02e.html`: the proof for Google Search Console (account envelopes.app.com). Leave it there.
- `sitemap.xml`: a new guide goes in there too; `check_site.py` says when it doesn't.
- `85863e67f55469cc50c86b45010b1116.txt`: the proof that we may tell Bing and others of a new page at once (IndexNow; no account, not a secret):
  `python3 scripts/tell_search.py` after a page went live. Google has no such thing: Search Console › URL inspection › Request indexing.
- `styles.css`, `site.js`, `assets/lucide.min.js`: only for the older pages.

Plain HTML, CSS and JavaScript: no build step, no outside fonts or scripts.
The menu and the footer are written into each page, so a change there goes in
all six. The pages read fine without JavaScript.

## Where each value lives

`site-config.js` holds the price, version, minimum macOS, download size, the
download and checkout links, the older downloads, the support email and the
counter. Every page reads it. The same values are written into the pages for
visitors without JavaScript, so after changing one:

```bash
python3 scripts/check_site.py            # lists every page to follow
python3 scripts/check_site.py --online   # also asks every outside link
```

Not in the file, so look at them by hand when the price changes: the home
page's description (`<meta>`, twice), "a lot more than five bucks a month" in
the last question, `apps.html` and `apps.json`. The price is by the month: the
words "a month" are written after it on each page.

`plan` is Polar's page where buyers cancel, change their card and get receipts.
The 14 days in "My card didn't go through" (Support) are a setting at Polar
(Settings, Subscriptions, Grace period for benefit revocation): keep the two
the same.

The Intel and Windows downloads name their release instead of using
`latest/download`. The next Mac release won't have those files, and `latest`
would then lead nowhere.

## Rules for the words

- Only say what the app people download can do today. Sample names stay
  neutral (`VIDEO_0042.mkv`, "The Long Field").
- Every feature reads as optional: "can", "if you want".
- Short sentences, contractions, honest limits, no hype, no exclamation
  marks, no long dashes. American spelling, like the app.
- A word that must not appear can go in a list kept outside this repository:
  `python3 scripts/check_site.py --words <file>`.

## The visit counter

One small note per page opened: the page, the site it came from, phone or
computer. It's sent at the first sign of a person (mouse, touch, wheel, key):
most visits before January 2, 2027 were robots that looked like an ordinary
Chrome from Google or Bing. Somebody who only reads, without touching anything,
isn't counted. The worker adds the country. No cookie, no ID, no clicks, nothing
when the browser asks not to be tracked, and only on builtuseful.com. Google's
tag is gone from every page, the older ones too, so Privacy can say so. The
worker (`analytics-worker/`) is unchanged; its dashboard's download, checkout
and campaign numbers for the website stay at zero from now on. Orders still
arrive from Polar, and the app's own counts are separate.

## Looking at it

```bash
python3 -m http.server 8931 --bind 127.0.0.1
```

The share picture is `docs/share-image.html`, photographed:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new \
  --hide-scrollbars --window-size=1200,630 --screenshot="$PWD/assets/share.png" \
  http://127.0.0.1:8931/docs/share-image.html
```

## Going live (not done)

1. The Apple silicon release this site describes is published in
   `cleancut-updates`, and `latest/download/CleanCut.dmg` is it. Before that,
   the site would promise what the download can't do.
2. Put its version in `site-config.js` and the pages; run both checks above.
3. Check each claim on the home page against that build.
4. In Polar, set the checkout's success page to
   `https://builtuseful.com/thanks.html`.
5. Merge `launch/cleancut` into `main`. GitHub Pages publishes `main`.
6. If it moves to Cloudflare Pages: same repository, no build command, output
   folder `/`. `_redirects` is for there. It serves `/support.html` as
   `/support`; the old addresses forward, with their `#` part. Everything in
   the repository is served, `docs/` and `analytics-worker/` too, as on
   GitHub Pages today. Keep GitHub Pages up until the new one is proven.
7. Afterwards: open every address in the table on the live site, on a phone
   too, and press Download and Buy once.

## Stand-ins and open points

- **Version `2.0.0`** (set 2026-12-23): the release isn't out yet. The download is 1.7 GB (1.69, 2026-12-23).
- **The pictures**: the app windows are drawings of the features, not
  screenshots.
- **The clip in `#mute`** (`assets/demo/`, since 2.1): two moments of *Sprite
  Fright* (Blender Studio, 2021), 14 seconds. CC BY 4.0: free to use, cut and
  change, also to sell something, with the credit under the clip (keep it).
  Cleaned four ways by CleanCut's engine (both words muted, either one,
  neither), with "hell" added to the starting word list. Made by `movie.sh`
  and `clean.py` in the Auto Download repository's `site-demo/`; the lines in
  `home.js` are the subtitles it made. Other clips looked at: *Tears of Steel*
  asks that its actors aren't used in advertising; *Night of the Living Dead*
  is in the public domain, but shows real people. Never put a clip here that
  isn't free to use to sell something.
- **Support's words for the app** (Settings › License › Move to another Mac, Activate, Word list, Copy report, Add a folder,
  and its folder `~/Library/Application Support/com.builtuseful.cleancut`): checked against the source 2026-12-23.
- **The 1.5 GB of listening files** fetched with the first video (Support and
  Privacy): true of today's app. Take it out if the release ships them inside.
- **Old keys**: a key from version 1 works in version 2 (same product at Polar), and the new app takes it over by
  itself. Support says so under Update it.
- **The terms** are plain words, not a lawyer's. No legal name, address or
  state is given: only "Built Useful" and "Envelopes".
- **The support email** is still the Envelopes one.
