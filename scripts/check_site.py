#!/usr/bin/env python3
"""Checks the site's pages. Nothing is changed and nothing is built.

  python3 scripts/check_site.py                 links, anchors, icons, and that the
                                                values written in the pages match
                                                site-config.js
  python3 scripts/check_site.py --online        also asks every outside link if it's there
  python3 scripts/check_site.py --words FILE    also looks for words that must not
                                                appear (one pattern a line)
"""
import argparse
import pathlib
import json
import re
import sys
import urllib.error
import urllib.request
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parent.parent
NEW = ["index.html", "cleancut/index.html", "notes/index.html", "support.html", "privacy.html", "terms.html", "thanks.html", "press.html", "404.html", "cleancut.html"]
OLD = ["envelopes.html", "polishkey.html", "snaptask.html", "about.html", "apps.html"]
SITE = "https://builtuseful.com/"
# Their folder's name is their address, and they say other companies' prices.
GUIDES = sorted([p.relative_to(ROOT).as_posix() for p in ROOT.glob("guides/**/index.html")] + [p.relative_to(ROOT).as_posix() for p in ROOT.glob("notes/*/index.html")] + ["swear-word-counter/index.html", "clean-subtitles/index.html", "movie-file-check/index.html", "plex-name-check/index.html", "swear-jar/index.html", "bleep/index.html", "clean-song/index.html", "clean-swear-words/index.html", "subtitle-sync/index.html", "movie-permission-slip/index.html", "kodi-profanity-filter/index.html"])


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.ids, self.links, self.cfg, self.hrefs, self.words = [], [], [], [], []
        self._cfg = None
        self._skip = 0
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("script", "style"):
            self._skip += 1
        if "id" in a:
            self.ids.append(a["id"])
        for name in ("href", "src", "poster"):
            if a.get(name):
                self.links.append(a[name])
        if "data-icons" in a:
            self.links.append(a["data-icons"])
        if "data-href" in a:
            self.hrefs.append((a["data-href"], a.get("href", "")))
        self._cfg = a.get("data-cfg")
        self.words += [v for k, v in attrs if v and k in ("alt", "title", "aria-label", "content", "href")]

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self._skip -= 1

    def handle_data(self, data):
        if self._cfg:
            self.cfg.append((self._cfg, data))
            self._cfg = None
        if not self._skip:
            self.words.append(data)


def config():
    text = (ROOT / "site-config.js").read_text()
    return dict(re.findall(r'^\s*(\w+): "([^"]*)"', text, re.M))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--online", action="store_true")
    ap.add_argument("--words")
    args = ap.parse_args()
    cfg = config()
    pages = {n: Page((ROOT / n).read_text()) for n in NEW + GUIDES + OLD}
    icons = set(Page((ROOT / "assets/icons.svg").read_text()).ids)
    wrong, outside = [], {}

    for name, page in pages.items():
        for i in sorted({i for i in page.ids if page.ids.count(i) > 1}):
            wrong.append(f"{name}: id {i} is there twice")
        for key, text in page.cfg:
            if cfg.get(key) != text:
                wrong.append(f"{name}: {key} says {text!r}, site-config.js says {cfg.get(key)!r}")
        for key, href in page.hrefs:
            want = "mailto:" + cfg["email"] if key == "email" else cfg.get(key)
            if (href.split("?")[0] if key == "email" else href) != want:
                wrong.append(f"{name}: the {key} link is {href}, site-config.js says {want}")
        if name in NEW:
            text = (ROOT / name).read_text().split('<div class="others">')[0]
            for price in set(re.findall(r"\$\d+(?:\.\d\d)?", text)) - {cfg["price"]}:
                wrong.append(f"{name}: says {price}, the price is {cfg['price']}")
        for link in page.links:
            if link.startswith(SITE):
                link = "/" + link[len(SITE):]
            if re.match(r"[a-z]+:", link):
                if link.startswith("http"):
                    outside.setdefault(link, name)
                continue
            path, _, anchor = link.partition("#")
            path = path.split("?")[0]
            target = name if not path else (re.sub(r"^\.?/", "", path) or "index.html")
            if target.endswith("/"):
                target += "index.html"
            if not (ROOT / target).is_file():
                wrong.append(f"{name}: {link} goes nowhere")
            elif anchor and target == "assets/icons.svg":
                if anchor not in icons:
                    wrong.append(f"{name}: no icon called {anchor}")
            elif anchor and target in pages and anchor not in pages[target].ids:
                wrong.append(f"{name}: {link} has no such place on {target}")

    # Every guide is in the sitemap, and the other way round.
    listed = set(re.findall(r"<loc>(.*?)</loc>", (ROOT / "sitemap.xml").read_text()))
    for name in GUIDES:
        if SITE + name.removesuffix("index.html") not in listed:
            wrong.append(f"sitemap.xml: {name} is missing")
    for url in listed:
        path = url.removeprefix(SITE) or "index.html"
        if not (ROOT / (path + "index.html" if path.endswith("/") else path)).is_file():
            wrong.append(f"sitemap.xml: {url} goes nowhere")

    if args.words:
        patterns = [p for p in pathlib.Path(args.words).read_text().splitlines() if p.strip() and not p.startswith("#")]
        texts = {n: " ".join(pages[n].words) for n in NEW + GUIDES}
        texts.update({n: (ROOT / n).read_text() for n in ("home.js", "cleancut.js", "site-config.js", "apps.json", "assets/icons.svg", "docs/share-image.html")})
        for name, text in texts.items():
            for p in patterns:
                for m in re.finditer(p, text, re.I):
                    wrong.append(f"{name}: /{p}/ in …{text[max(0, m.start() - 40):m.end() + 40]!r}…")

    if args.online:
        for url, name in outside.items():
            # YouTube answers 200 for a video that isn't there; this address says 404.
            video = re.match(r"https://(?:youtu\.be/|(?:www\.)?youtube(?:-nocookie)?\.com/(?:watch\?v=|embed/|shorts/))([\w-]{11})", url)
            ask = f"https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v={video[1]}" if video else url
            # GitHub counts even this question as a download: its list of the
            # release's files is asked instead.
            file = re.match(r"https://github\.com/([^/]+/[^/]+)/releases/(latest/download|download/([^/]+))/([^/?#]+)$", url)
            if file:
                ask = f"https://api.github.com/repos/{file[1]}/releases/" + (f"tags/{file[3]}" if file[3] else "latest")
            try:
                req = urllib.request.Request(ask, method="GET" if video or file else "HEAD", headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(req, timeout=25) as answer:
                    code = answer.status
                    if file and file[4] not in {asset["name"] for asset in json.load(answer)["assets"]}:
                        code = "no such file"
            except urllib.error.HTTPError as e:
                code = e.code
            except Exception as e:  # noqa: BLE001
                code = type(e).__name__
            print(f"  {code}  {url}")
            # 403: the site turns scripts away. Open that one in a browser.
            if code not in (200, 403):
                wrong.append(f"{name}: {url} answered {code}")

    print("\n".join(wrong) if wrong else f"All good: {len(pages)} pages, {len(outside)} outside links.")
    return 1 if wrong else 0


if __name__ == "__main__":
    sys.exit(main())
