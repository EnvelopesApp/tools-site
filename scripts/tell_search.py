#!/usr/bin/env python3
"""Tells Bing, Yandex and the others behind IndexNow which pages are new or changed. Run it after they are live.

  python3 scripts/tell_search.py              every page of the sitemap
  python3 scripts/tell_search.py URL...       only these

It first looks whether each one really is online. Nothing but the addresses is sent."""
import json
import pathlib
import re
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
KEY = "85863e67f55469cc50c86b45010b1116"
HOST = "builtuseful.com"


def get(url, data=None):
    headers = {"User-Agent": "Mozilla/5.0", **({"Content-Type": "application/json; charset=utf-8"} if data else {})}
    with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=headers), timeout=30) as r:
        return r.status, r.read()


urls = sys.argv[1:] or re.findall(r"<loc>(.*?)</loc>", (ROOT / "sitemap.xml").read_text())
assert get(f"https://{HOST}/{KEY}.txt")[1].decode().strip() == KEY, "the key file isn't online"
for url in urls:
    assert url.startswith(f"https://{HOST}/") and get(url)[0] == 200, url
body = json.dumps({"host": HOST, "key": KEY, "keyLocation": f"https://{HOST}/{KEY}.txt", "urlList": urls}).encode()
print(len(urls), "pages told:", get("https://api.indexnow.org/indexnow", body)[0])
