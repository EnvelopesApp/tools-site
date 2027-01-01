# Built Useful Website

The website for CleanCut, by Built Useful. Static files on GitHub Pages.

## Live site

<https://builtuseful.com/>

The site is CleanCut's own. How it is put together, where each value lives and
how it goes live: `docs/CLEANCUT_SITE.md`.

## Pages

- `index.html`: the front page of Built Useful, with all apps (since 2027-01-01)
- `cleancut/index.html`: CleanCut's home page (it was `index.html` until then)
- `notes/`: Notes by Built Useful, with its guides
- `support.html`, `privacy.html`, `terms.html`: help, privacy, license and refunds
- `thanks.html`: after buying
- `404.html`: any address that isn't there
- `cleancut.html`: the old address, forwards to `/`
- `envelopes.html`: Envelopes App Store product page (off the menus)
- `polishkey.html`, `snaptask.html`, `about.html`, `apps.html`: older pages,
  still at their addresses, off the menus and out of the sitemap

## Files

- `site-config.js`: **the one place for the price, version, minimum macOS,
  download size, download and checkout links and support email.** Every
  CleanCut page reads it; the same values are written into the pages as a
  fallback
- `cleancut.css`, `cleancut.js`, `home.js`, `assets/icons.svg`: the CleanCut pages
- `styles.css`, `site.js`, `assets/lucide.min.js`: the older pages
- `scripts/check_site.py`: links, anchors, and pages against `site-config.js`
- `apps.json`: app catalog and launch metadata for agents/future automation
- `_redirects`: for Cloudflare Pages; GitHub Pages ignores it
- `docs/CLEANCUT_SITE.md`: the CleanCut site, for whoever changes it next
- `docs/share-image.html`: the drawing behind `assets/share.png`
- `docs/APP_LAUNCH_PLAYBOOK.md`: shared launch/license/release playbook
- `docs/APP_AGENT_TEMPLATE.md`: starter `AGENTS.md` / `CLAUDE.md` for new apps
- `docs/APP_PRODUCT_RECORD_TEMPLATE.md`: starter product record for new apps
- `assets/envelopes-*`, `assets/polishkey-*`, `assets/snaptask-hero.jpg`,
  `assets/built-useful-icon.svg`: pictures on the older pages
- `assets/cleancut-hero.jpg`, `assets/cleancut-demo-*`: from the site before;
  no page shows them now
- `analytics-worker/`: private Cloudflare Worker + D1 dashboard for launch
  analytics

The Mac download button uses the stable signed-release URL, so a new release
published as latest updates it by itself:

<https://github.com/EnvelopesApp/cleancut-updates/releases/latest/download/CleanCut.dmg>

Do not replace it with a version-specific asset. The Intel and Windows files on
`support.html#older` are the exception: they are the last ones, so their links
name their release (1.0.43 for Intel, `windows-v1.0.44` for Windows).

## Adding Another App

Start in `docs/APP_LAUNCH_PLAYBOOK.md`. Every new app should have its own app
folder instructions, Polar product/license benefit, release repo or release
plan, and product record before the website advertises it as available.

The site is CleanCut's now; another app would get its own page off the menus.

Website sequence:

1. Add the app to `apps.json`.
2. Add or update the card in `apps.html`.
3. Add a full showcase page when the app is ready for public attention.
4. Add support/privacy copy for anything app-specific.
5. Use stable release URLs for downloads.
6. Keep unavailable platforms clearly disabled or marked coming soon.
7. Update `sitemap.xml` when a new public HTML page is added.
8. Commit, push, wait for GitHub Pages, and verify the live page.

## Deployment

Plain files served by GitHub Pages from `main`, with no build step. Work on a
branch, look at it locally, run `python3 scripts/check_site.py`, then merge and
push `main` only when the owner asks. Then verify the live pages.

## Analytics dashboard

The private launch dashboard is deployed as a Cloudflare Worker:

<https://toolshelf-analytics.envelopes-app-com.workers.dev/admin>

For the website it stores one event in D1: a page was opened, with the page, the
referring host, phone or computer, and the country. No session ID, no clicks and
no campaign tags since the CleanCut site. The app sends its own anonymous counts.
It also accepts signed Polar webhooks at `/polar/webhook` for paid/refunded
orders so the dashboard can show purchases and revenue. It does not store raw IP
addresses, source videos, transcripts, license keys, Polar buyer names/emails, or
card details.

The dashboard uses Basic Auth. The username is `ryan`; the password is stored
as the Worker secret `DASHBOARD_PASSWORD`.

The Polar webhook secret is stored as the Worker secret
`POLAR_WEBHOOK_SECRET`.

## Release boundary

Website edits and app releases are separate:

- Copy, price, platform requirements, or legal/contact changes require a
  website commit.
- A normal CleanCut app update requires only a new signed/notarized GitHub
  release; the stable download link follows it automatically.
- Never point the public button at an unsigned local build or a legacy update
  payload.
