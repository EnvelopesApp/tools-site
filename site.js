const menuButton = document.querySelector(".menu-toggle");
const menu = document.querySelector(".nav-links");

if (menuButton && menu) {
  menuButton.addEventListener("click", () => {
    const isOpen = menu.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    document.body.classList.toggle("menu-open", isOpen);
  });

  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menu.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
      document.body.classList.remove("menu-open");
    });
  });
}

if (window.lucide) {
  window.lucide.createIcons({
    attrs: {
      "aria-hidden": "true",
      "stroke-width": 1.8
    }
  });
}

/* Counts the visit: which page, from which site, phone or computer. No cookie,
   no ID, and nothing when the browser asks not to be tracked. The CleanCut
   pages do the same in cleancut.js. */
(() => {
  const here = ["builtuseful.com", "www.builtuseful.com"];
  if (!here.includes(location.hostname) || navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;
  // Robots, and a browser that opened the site once with "?dont-count" (ours).
  if (navigator.webdriver || /bot[/;)-]|crawl|spider|inspectiontool|lighthouse|pagespeed|headless|preview/i.test(navigator.userAgent || "")) return;
  try { if (localStorage.getItem("dont-count") === "1") return; } catch { /* none */ }
  let from = null;
  try { from = document.referrer ? new URL(document.referrer).hostname : null; } catch { /* none */ }
  if (here.includes(from)) from = null;
  const app = ["envelopes", "polishkey", "snaptask"].find((name) => location.pathname.includes(name)) || "built_useful";
  fetch("https://toolshelf-analytics.envelopes-app-com.workers.dev/track", {
    method: "POST", mode: "cors", keepalive: true, credentials: "omit", referrerPolicy: "origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      event: "page_view", app, pagePath: location.pathname, referrerHost: from,
      device: matchMedia("(max-width: 700px)").matches ? "mobile" : "desktop"
    })
  }).catch(() => {});
})();
