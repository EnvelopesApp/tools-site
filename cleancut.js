/* What every CleanCut page shares: the values from site-config.js, the menu,
   the look switch, "Send this to my Mac" and the visit counter. The pages work
   without it. */
(() => {
  const root = document.documentElement;
  const cfg = window.CLEANCUT || {};
  const all = (selector) => document.querySelectorAll(selector);

  // Values from site-config.js, over the same ones written in the page.
  all("[data-cfg]").forEach((el) => {
    if (cfg[el.dataset.cfg]) el.textContent = cfg[el.dataset.cfg];
  });
  all("[data-href]").forEach((el) => {
    const value = cfg[el.dataset.href];
    if (!value) return;
    el.href = el.dataset.href === "email"
      ? `mailto:${value}${el.dataset.subject ? `?subject=${encodeURIComponent(el.dataset.subject)}` : ""}`
      : value;
  });

  // Menu on small screens.
  const menu = document.querySelector(".menu");
  const nav = document.querySelector(".nav");
  if (menu && nav) {
    const open = (on) => {
      nav.classList.toggle("open", on);
      menu.setAttribute("aria-expanded", String(on));
    };
    menu.addEventListener("click", () => open(!nav.classList.contains("open")));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) open(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("open")) { open(false); menu.focus(); }
    });
    document.addEventListener("click", (e) => { if (!e.target.closest(".top")) open(false); });
  }

  // Look: the system's, until someone picks the other one. Picking the
  // system's own again goes back to following it.
  const look = document.querySelector(".look");
  const light = matchMedia("(prefers-color-scheme: light)");
  const now = () => root.dataset.theme || (light.matches ? "light" : "dark");
  const paint = () => {
    const other = now() === "dark" ? "light" : "dark";
    if (look) {
      look.querySelector("use").setAttribute("href", `${look.dataset.icons}#${other === "light" ? "sun" : "moon"}`);
      look.querySelector("span").textContent = other === "light" ? "Light look" : "Dark look";
      look.setAttribute("aria-label", other === "light" ? "Switch to the light look" : "Switch to the dark look");
    }
    all('meta[name="theme-color"]').forEach((m) => { m.content = now() === "dark" ? "#0B0C0F" : "#F6F6F3"; });
  };
  if (look) {
    look.hidden = false;
    look.addEventListener("click", () => {
      const next = now() === "dark" ? "light" : "dark";
      const same = next === (light.matches ? "light" : "dark");
      if (same) delete root.dataset.theme; else root.dataset.theme = next;
      try { same ? localStorage.removeItem("look") : localStorage.setItem("look", next); } catch { /* private window */ }
      paint();
    });
  }
  light.addEventListener("change", paint);
  paint();

  // Phones: the share sheet (AirDrop, Messages, Mail), or the link's own
  // ready-made email where there is none. "?sent" says no more than that.
  all("[data-send]").forEach((el) => el.addEventListener("click", (e) => {
    if (!navigator.share) return;
    e.preventDefault();
    navigator.share({ title: el.dataset.title || "CleanCut for Mac", url: `${el.dataset.send || cfg.site || "https://builtuseful.com/cleancut/"}?sent` }).catch(() => {});
  }));

  // A Copy button above each command, where copying works.
  if (navigator.clipboard) all("pre.code:not([data-names])").forEach((pre) => {
    const box = document.createElement("div");
    const button = document.createElement("button");
    box.className = "copybox";
    button.type = "button";
    button.textContent = "Copy";
    pre.replaceWith(box);
    box.append(button, pre);
    pre.tabIndex = 0;  // (wide ones scroll, with the arrow keys too)
    let back;
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(pre.textContent.trim());
        button.textContent = "Copied";
      } catch {
        getSelection().selectAllChildren(pre);
        button.textContent = "Press ⌘C";
      }
      clearTimeout(back);
      back = setTimeout(() => { button.textContent = "Copy"; }, 2000);
    });
  });

  // An address that points into a closed answer opens it.
  const reveal = () => {
    let el = null;
    try { el = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { /* odd address */ }
    const box = el && el.closest("details");
    if (!box || box.open) return;
    box.open = true;
    // While the page still loads, the browser's own jump would stop this one.
    const go = () => el.scrollIntoView({ behavior: "instant" });
    if (document.readyState === "complete") go();
    else addEventListener("load", () => setTimeout(go), { once: true });
  };
  addEventListener("hashchange", reveal);
  reveal();

  // Counts the visit: which page, from which site, phone or computer. No
  // cookie, no ID, and nothing at all when the browser asks not to be tracked.
  // Not counted either: robots (Google looks at a page as a phone and as a
  // computer), a page that isn't there, and a browser that opened the site
  // once with "?dont-count" (our own).
  // Counted at the first sign of a person: a moved mouse, a touch, the wheel, a
  // key. Some robots say they are an ordinary Chrome that comes from Google or
  // Bing (seen January 2027); they touch nothing.
  const ours = () => {
    try {
      if (new URLSearchParams(location.search).has("dont-count")) localStorage.setItem("dont-count", "1");
      return localStorage.getItem("dont-count") === "1";
    } catch { return false; }
  };
  const robot = navigator.webdriver || /bot[/;)-]|crawl|spider|inspectiontool|lighthouse|pagespeed|headless|preview/i.test(navigator.userAgent || "");
  const missing = document.documentElement.dataset.missing != null;
  if (cfg.counter && (cfg.countOn || []).includes(location.hostname)
      && !navigator.globalPrivacyControl && navigator.doNotTrack !== "1" && !robot && !missing && !ours()) {
    let from = null;
    try { from = document.referrer ? new URL(document.referrer).hostname : null; } catch { /* none */ }
    if (from && cfg.countOn.includes(from)) from = null;
    // ChatGPT says who sent the visitor in the address instead, and so does
    // the link on our YouTube channel: its app sends no site.
    // A page sent to one's own Mac (or to somebody) ends in "?sent".
    const says = new URLSearchParams(location.search);
    const by = says.get("utm_source");
    if (!from && says.has("sent")) from = "sent";
    else if (!from && (by === "chatgpt.com" || by === "youtube.com")) from = by;
    const signs = ["pointermove", "pointerdown", "touchstart", "wheel", "keydown"];
    const count = (e) => {
      if (!e.isTrusted) return;
      signs.forEach((s) => removeEventListener(s, count));
      fetch(cfg.counter, {
        method: "POST", mode: "cors", keepalive: true, credentials: "omit", referrerPolicy: "origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          event: "page_view", app: "cleancut", pagePath: location.pathname, referrerHost: from,
          device: matchMedia("(hover: none) and (pointer: coarse)").matches ? "mobile" : "desktop"
        })
      }).catch(() => {});
    };
    signs.forEach((s) => addEventListener(s, count, { passive: true }));
  }
})();
