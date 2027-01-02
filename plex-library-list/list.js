/* builtuseful.com/plex-library-list: a folder of movies and shows becomes a list. It reads names, sizes and dates, here in the browser. No file is opened,
   and nothing is sent anywhere. What a name means is read by the same code as /plex-name-check/ (check.js comes first on the page). */
(() => {
  "use strict";
  const VIDEO = /\.(mp4|m4v|mov|mkv|webm|avi|divx|ts|m2ts|mts|mpg|mpeg|vob|wmv|asf|flv|iso|3gp|ogm|rmvb)$/i, SUB = /\.(srt|ass|ssa|vtt|smi|sub|sup)$/i, PACKAGE = /^(\.|\$RECYCLE|System Volume Information$|lost\+found$)|\.(app|photoslibrary|fcpbundle|imovielibrary|lrdata|tvlibrary|musiclibrary|backupdb)$/i;
  const base = (s) => s.replace(/\.[^./]+$/, ""), two = (n) => String(n).padStart(2, "0"), sorting = (s) => s.toLowerCase().replace(/^(?:the|a|an) (?=\S)/, "").normalize("NFD").replace(/\p{M}/gu, "");
  const order = (a, b) => sorting(a.title).localeCompare(sorting(b.title), "en", { numeric: true }) || (a.year || 0) - (b.year || 0);

  /* 1, 2, 3, 7 → "1–3, 7" */
  const spans = (all) => { const out = []; for (const n of all) { const l = out.at(-1); if (l && n === l[1] + 1) l[1] = n; else out.push([n, n]); } return out.map(([a, b]) => (a === b ? `${a}` : b === a + 1 ? `${a}, ${b}` : `${a}–${b}`)).join(", "); };

  /* files: [{ path, size, time }], folders and all. → what's in there. */
  function library(files) {
    const subs = new Set(), folders = new Set(); for (const f of files) if (SUB.test(f.path) && !/[._ -]forced[._ -]/i.test(f.path)) { // (Only the foreign lines: that’s not “has subtitles”.)
      const b = base(f.path).toLowerCase(); subs.add(b); folders.add(b.replace(/\/[^/]*$/, "")); }
    const heard = [...subs], starts = new Map(); for (const b of heard) { const cut = b.replace(/(?:[._ -](?:[a-z]{2,3}(?:-[a-z]{2,4})?|english|forced|sdh|cc|hi|default))+$/i, ""); starts.set(cut, true); starts.set(b, true); }
    const vids = files.filter((f) => VIDEO.test(f.path)), looks = window.nameCheck.lookAll(vids.map((f) => f.path)), movies = new Map(), shows = new Map(); let extras = 0;
    vids.forEach((f, i) => {
      const x = looks[i], b = base(f.path).toLowerCase(), dir = b.replace(/\/[^/]*$/, ""); if (x.kind === "extra") { extras++; return; }
      const one = { ...f, name: x.file, subs: starts.has(b) || folders.has(`${dir}/subs`) || folders.has(`${dir}/subtitles`), part: x.part ?? null, sharp: x.sharp || "", date: null };
      if (x.kind === "movie") { const title = x.title || x.name, k = `${title.toLowerCase()}|${x.year || ""}|${x.id || ""}`, m = movies.get(k) || { title, year: x.year || null, files: [] }; m.files.push(one); movies.set(k, m); return; }
      const title = x.title || "No show’s name", k = `${title.toLowerCase()}|${x.year || ""}`, s = shows.get(k) || { title, year: x.year || null, files: [], seasons: new Map(), odd: 0 }; s.files.push(one); shows.set(k, s);
      if (!x.first) { s.odd++; return; } const season = s.seasons.get(x.season) || new Map(); s.seasons.set(x.season, season); for (let e = x.first; e <= Math.max(x.first, x.last || 0); e++) season.set(e, [...(season.get(e) || []), one]);
    });
    // One show, once with its year and once without, is one show.
    for (const [k, s] of [...shows]) if (!s.year) { const same = [...shows.values()].filter((o) => o.year && o.title.toLowerCase() === s.title.toLowerCase()); if (same.length === 1) { const o = same[0]; o.files.push(...s.files); o.odd += s.odd; for (const [n, eps] of s.seasons) { const to = o.seasons.get(n) || new Map(); o.seasons.set(n, to); for (const [e, fs] of eps) to.set(e, [...(to.get(e) || []), ...fs]); } shows.delete(k); } }
    const size = (x) => x.files.reduce((n, f) => n + (f.size || 0), 0), time = (x) => Math.max(0, ...x.files.map((f) => f.time || 0));
    const M = [...movies.values()].map((m) => ({ ...m, size: size(m), time: time(m), subs: m.files.every((f) => f.subs), twice: m.files.filter((f) => f.part === null).length > 1 })).sort(order);
    const S = [...shows.values()].map((s) => {
      const nums = [...s.seasons.keys()].filter((n) => n > 0).sort((a, b) => a - b), gaps = [], twice = []; let episodes = 0;
      for (const [n, eps] of [...s.seasons].sort((a, b) => a[0] - b[0])) { episodes += eps.size; for (const [e, fs] of [...eps].sort((a, b) => a[0] - b[0])) { const whole = fs.filter((f) => f.part === null); if (whole.length > 1) twice.push({ season: n, episode: e, files: whole }); } }
      for (const n of nums) { const have = [...s.seasons.get(n).keys()].sort((a, b) => a - b), top = have.at(-1), lost = []; if (n > 1900 || have[0] > 30) continue; for (let e = 1; e < top; e++) if (!s.seasons.get(n).has(e)) lost.push(e); if (lost.length && lost.length <= Math.max(3, have.length * 2)) gaps.push({ season: n, lost }); }
      const whole = nums.length && nums.at(-1) < 100 ? Array.from({ length: nums.at(-1) }, (_, i) => i + 1).filter((n) => !s.seasons.has(n)) : [];
      return { title: s.title, year: s.year, files: s.files, seasons: nums, specials: s.seasons.get(0)?.size || 0, episodes: episodes + s.odd, size: size(s), time: time(s), subs: s.files.filter((f) => f.subs).length, gaps, whole, twice };
    }).sort(order);
    return { movies: M, shows: S, extras, others: files.length - vids.length, size: vids.reduce((n, f) => n + (f.size || 0), 0) };
  }
  const gb = (n) => (n >= 1e12 ? `${(n / 1e12).toFixed(n < 9.95e12 ? 1 : 0)} TB` : n >= 9.95e9 ? `${Math.round(n / 1e9)} GB` : n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(n / 1e6))} MB`), many = (n, a, b = a + "s") => `${n.toLocaleString("en-US")} ${n === 1 ? a : b}`;
  const day = (t) => { if (!t) return ""; const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
  const missing = (s) => [...s.whole.map((n) => [n, `all of season ${n}`]), ...s.gaps.map((g) => [g.season, `season ${g.season}: ${g.lost.length > 1 ? "episodes" : "episode"} ${spans(g.lost)}`])].sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const bySize = (fs) => [...fs].sort((a, b) => b.size - a.size);
  /* A table for Excel, Numbers or Google Sheets. */
  function csv(lib) {
    const cell = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t]/.test(s)) s = " " + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }, dir = (f) => f.path.replace(/\/?[^/]*$/, ""), all = (fs) => { let at = dir(fs[0]).split("/"); for (const f of fs) { const d = dir(f).split("/"); let i = 0; while (i < at.length && at[i] === d[i]) i++; at = at.slice(0, i); } if (/^(?:season|series|specials?|s)[ ._-]?\d*$/i.test(at.at(-1) || "")) at.pop(); return at.join("/"); };
    const rows = [["Title", "Year", "Kind", "Seasons", "Episodes", "Missing in between", "Size in GB", "Subtitles beside it", "Files", "Last changed", "Folder", "File"]];
    for (const m of lib.movies) rows.push([m.title, m.year, "Movie", "", "", "", (m.size / 1e9).toFixed(2), m.subs ? "yes" : "no", m.files.length, day(m.time), all(m.files), m.files.map((f) => f.name).join(" | ")]);
    for (const s of lib.shows) rows.push([s.title, s.year, "Show", s.seasons.length || "", s.episodes, missing(s).join("; "), (s.size / 1e9).toFixed(2), s.subs === s.files.length ? "yes" : s.subs ? `${s.subs} of ${s.files.length}` : "no", s.files.length, day(s.time), all(s.files), ""]);
    return "\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
  }
  const full = (x) => `${x.title}${x.year ? ` (${x.year})` : ""}`;
  window.movieList = { library, csv, spans, missing, gb };

  // ── the page ──
  const $ = (id) => document.getElementById(id), drop = $("l-drop"); if (!drop) return;
  const el = (name, set = {}, ...kids) => { const e = document.createElement(name); for (const [k, v] of Object.entries(set)) k === "text" ? (e.textContent = v) : k.startsWith("on") ? e.addEventListener(k.slice(2), v) : v !== false && v != null && e.setAttribute(k, v === true ? "" : v); e.append(...kids.flat().filter((x) => x != null && x !== false)); return e; };
  let lib = null, tab = "movies", sort = "title", find = "", all = false, run = 0;

  function decades(movies) {
    const by = new Map(); for (const m of movies) if (m.year) { const d = Math.floor(m.year / 10) * 10; by.set(d, (by.get(d) || 0) + 1); } if (by.size < 3) return null;
    const from = Math.min(...by.keys()), to = Math.max(...by.keys()), top = Math.max(...by.values()), bars = []; for (let d = from; d <= to; d += 10) bars.push(el("li", {}, el("b", { text: by.get(d) ? by.get(d).toLocaleString("en-US") : "" }), el("i", { style: `height:${Math.round(((by.get(d) || 0) / top) * 74)}px` }), el("span", { title: `${d}s` }, el("em", { text: String(d).slice(0, 2) }), `${String(d).slice(2)}s`)));
    const best = [...by].filter((x) => x[1] === top).map((x) => x[0]).sort(), old = movies.filter((m) => m.year).sort((a, b) => a.year - b.year)[0]; return el("div", { class: "l-years" }, el("ul", { "aria-label": "Movies in each decade" }, bars), el("p", { class: "fine", text: `${best.length < 3 ? `The ${best.map((d) => `${d}s`).join(" and ")} have the most. ` : ""}The oldest is ${old.title}, from ${old.year}.` }));
  }
  const fold = (title, says, rows, open = false) => rows.length ? el("details", { class: "l-fold", open }, el("summary", {}, el("span", { text: title }), el("small", { text: says })), el("ul", {}, rows.slice(0, 300)), rows.length > 300 ? el("p", { class: "fine", text: `And ${many(rows.length - 300, "more", "more")}. They’re all in the table you can save.` }) : null) : null;
  function worth() {
    const gaps = lib.shows.filter((s) => missing(s).length), twice = lib.movies.filter((m) => m.twice), eps = lib.shows.flatMap((s) => s.twice.map((t) => ({ s, t }))), bare = lib.movies.filter((m) => !m.subs), no = lib.movies.filter((m) => !m.year), fileOf = (f) => el("span", { class: "l-file", text: `${f.name}, ${gb(f.size)}` });
    const spare = [...twice.map((m) => m.files.filter((f) => f.part === null)), ...eps.map(({ t }) => t.files)].reduce((n, fs) => n + fs.reduce((a, f) => a + f.size, 0) - Math.max(...fs.map((f) => f.size)), 0);
    return [fold("Missing episodes", `${many(gaps.length, "show")} with a gap`, gaps.map((s) => el("li", {}, el("b", { text: s.title }), ` ${missing(s).join("; ")}`)), true),
      fold("There twice", `${many(twice.length + eps.length, "double")}, ${gb(spare)} on top`, [...twice.map((m) => el("li", {}, el("b", { text: full(m) }), bySize(m.files.filter((f) => f.part === null)).map(fileOf))), ...eps.map(({ s, t }) => el("li", {}, el("b", { text: `${s.title}, season ${t.season}, episode ${t.episode}` }), bySize(t.files).map(fileOf)))], !gaps.length),
      fold("No subtitle file beside it", `${many(bare.length, "movie")}`, bare.map((m) => el("li", { text: full(m) }))), fold("No year in the name", `${many(no.length, "movie")}`, no.map((m) => el("li", { text: m.title }))),
      lib.movies.length > 12 ? fold("The ten biggest", gb(lib.movies.map((m) => m.size).sort((a, b) => b - a).slice(0, 10).reduce((a, b) => a + b, 0)), [...lib.movies].sort((a, b) => b.size - a.size).slice(0, 10).map((m) => el("li", {}, el("b", { text: gb(m.size) }), ` ${full(m)}`))) : null].filter(Boolean);
  }
  function rows() {
    const by = { title: order, year: (a, b) => (b.year || 0) - (a.year || 0) || order(a, b), size: (a, b) => b.size - a.size, time: (a, b) => b.time - a.time }[sort], q = sorting(find.trim());
    return [...lib[tab]].filter((x) => !q || sorting(full(x)).includes(q) || x.title.toLowerCase().includes(find.trim().toLowerCase())).sort(by);
  }
  function table() {
    const list = rows(), some = all ? list : list.slice(0, 250), show = tab === "shows";
    $("l-table").replaceChildren(list.length ? el("div", { class: "tablebox" }, el("table", {}, el("thead", {}, el("tr", {}, el("th", { text: "Title" }), el("th", { text: "Year" }), show ? el("th", { text: "Seasons" }) : null, show ? el("th", { text: "Episodes" }) : null, el("th", { text: "Size" }), show ? null : el("th", { text: "Subtitles" }))),
      el("tbody", {}, some.map((x) => el("tr", {}, el("td", { text: x.title }), el("td", { text: x.year || "" }), show ? el("td", { text: x.seasons.length || "" }) : null, show ? el("td", { text: x.episodes.toLocaleString("en-US") }) : null, el("td", { text: gb(x.size) }), show ? null : el("td", { text: x.subs ? "yes" : "", title: x.subs ? "A subtitle file is beside it" : false })))))) : el("p", { class: "fine", text: "Nothing with that name." }),
      some.length < list.length ? el("button", { type: "button", class: "btn btn-ghost btn-lg", text: `Show all ${list.length.toLocaleString("en-US")}`, onclick: () => { all = true; table(); } }) : "");
  }
  function save() { const a = el("a", { href: URL.createObjectURL(new Blob([csv(lib)], { type: "text/csv" })), download: `${($("l-name").value.trim() || "Our movies").replace(/[\\/:*?"<>|]+/g, " ")}.csv` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  async function copy(e) { const b = e.currentTarget, t = [...lib.movies.map(full), ...(lib.shows.length ? [...(lib.movies.length ? ["", "Shows"] : []), ...lib.shows.map((s) => `${full(s)}, ${s.seasons.length ? many(s.seasons.length, "season") : many(s.episodes, "episode")}`)] : [])].join("\n"); try { await navigator.clipboard.writeText(t); b.textContent = "Copied"; } catch { b.textContent = "Couldn’t copy"; } setTimeout(() => (b.textContent = "Copy as text"), 2000); }
  /* On paper: the letters as headings, three columns, a box to tick if you like. */
  function paper() {
    const what = $("l-what").value, box = $("l-box").checked, part = (list, line) => { const out = []; let at = ""; for (const x of list) { const s = sorting(x.title)[0]?.toUpperCase() || "#", l = /[A-Z]/.test(s) ? s : /\d/.test(s) ? "0–9" : "#"; if (l !== at) out.push(el("h3", { text: (at = l) })); out.push(el("p", {}, box ? el("i") : null, el("span", {}, x.title, el("small", { text: ` ${line(x)}` })))); } return el("div", { class: "l-cols" }, out); };
    $("l-paper").replaceChildren(el("h2", { text: $("l-name").value.trim() || "Our movies" }), ...(what !== "shows" && lib.movies.length ? [part(lib.movies, (m) => m.year || "")] : []), ...(what !== "movies" && lib.shows.length ? [what === "both" && lib.movies.length ? el("h2", { class: "l-second", text: "Shows" }) : "", part(lib.shows, (s) => (s.seasons.length ? many(s.seasons.length, "season") : many(s.episodes, "episode")))] : []));
  }
  function draw() {
    const { movies, shows } = lib, out = $("l-result"); out.hidden = false; all = false; find = ""; if (!lib[tab].length) tab = movies.length ? "movies" : "shows";
    if (!movies.length && !shows.length) { out.replaceChildren(el("div", { class: "card" }, el("p", { class: "l-sum", text: "There are no videos in there." }), el("p", { class: "fine", text: "Take the folder your movies are in, or the one above it." }))); return; }
    const eps = shows.reduce((n, s) => n + s.episodes, 0), said = [movies.length ? many(movies.length, "movie") : "", shows.length ? `${many(shows.length, "show")} with ${many(eps, "episode")}` : ""].filter(Boolean).join(" and ");
    const sorts = el("select", { "aria-label": "Sort by", onchange: (e) => { sort = e.target.value; table(); } }, [["title", "A to Z"], ["year", "Newest movie first"], ["size", "Biggest first"], ["time", "Last added first"]].map(([v, t]) => el("option", { value: v, text: t, selected: v === sort })));
    out.replaceChildren(el("div", { class: "card" }, el("p", { class: "l-sum", text: `${said}.` }), el("p", { class: "fine", text: `${gb(lib.size)} together.${lib.extras ? ` ${many(lib.extras, "trailer or extra", "trailers and extras")} left out.` : ""}${lib.lost ? ` ${many(lib.lost, "folder")} couldn’t be read.` : ""}` }), decades(movies),
      el("div", { class: "l-save" }, el("button", { type: "button", id: "l-csv", class: "btn btn-primary btn-lg", text: "Save for Excel (CSV)", onclick: save }), el("button", { type: "button", class: "btn btn-ghost btn-lg", text: "Copy as text", onclick: copy })),
      el("fieldset", { class: "l-print" }, el("legend", { text: "Or print it" }), el("label", {}, "Title", el("input", { id: "l-name", value: $("l-name")?.value || "Our movies", maxlength: 60 })), el("label", {}, "With", el("select", { id: "l-what" }, [["both", "Movies and shows"], ["movies", "Only movies"], ["shows", "Only shows"]].slice(0, movies.length && shows.length ? 3 : 0).concat(movies.length && shows.length ? [] : [["both", movies.length ? "Movies" : "Shows"]]).map(([v, t]) => el("option", { value: v, text: t })))), el("label", { class: "l-tick" }, el("input", { type: "checkbox", id: "l-box" }), "A box to tick"), el("button", { type: "button", class: "btn btn-ghost btn-lg", text: "Print", onclick: () => { paper(); print(); } })) ),
      (() => { const w = worth(); return w.length ? el("div", { class: "card" }, el("h2", { text: "Worth a look" }), w) : ""; })(),
      el("div", { class: "card" }, el("div", { class: "l-tools" }, movies.length && shows.length ? el("div", { class: "l-tabs", role: "group", "aria-label": "Which list" }, [["movies", `Movies ${movies.length.toLocaleString("en-US")}`], ["shows", `Shows ${shows.length.toLocaleString("en-US")}`]].map(([k, t]) => el("button", { type: "button", "aria-pressed": String(k === tab), text: t, onclick: (e) => { tab = k; all = false; for (const b of e.currentTarget.parentNode.children) b.setAttribute("aria-pressed", String(b === e.currentTarget)); table(); } }))) : null, el("input", { type: "search", placeholder: "Find", "aria-label": "Find a title", oninput: (e) => { find = e.target.value; table(); } }), sorts), el("div", { id: "l-table" })));
    table();
  }
  function take(files, lost = 0) { lib = { ...library(files), lost }; draw(); $("l-result").scrollIntoView({ block: "start" }); }

  // ── taking a folder ── names, sizes and dates: no file is ever opened
  const wanted = (n) => !n.startsWith(".") && (VIDEO.test(n) || SUB.test(n)); let count = 0, lostFolders = 0, told = 0;
  const tell = () => { if (performance.now() - told > 120) { told = performance.now(); $("l-say").textContent = `Reading… ${many(count, "file")} so far`; } };
  const quick = async (jobs) => { const out = []; for (let i = 0; i < jobs.length; i += 64) out.push(...await Promise.all(jobs.slice(i, i + 64).map((j) => j()))); return out; };
  async function entry(e, out) {
    if (e.isFile) { if (wanted(e.name)) { const f = await new Promise((ok) => e.file(ok, () => ok(null))); out.push({ path: e.fullPath.replace(/^\//, ""), size: f?.size || 0, time: f?.lastModified || 0 }); count++; tell(); } return; }
    if (PACKAGE.test(e.name)) return; const r = e.createReader(), kids = []; for (;;) { const some = await new Promise((ok) => r.readEntries(ok, () => ok(null))); if (!some) { lostFolders++; break; } if (!some.length) break; kids.push(...some); }
    await quick(kids.filter((k) => k.isFile).map((k) => () => entry(k, out))); for (const k of kids) if (k.isDirectory) await entry(k, out);
  }
  async function handle(h, at, out) {
    const files = [], dirs = []; try { for await (const k of h.values()) (k.kind === "file" ? files : dirs).push(k); } catch { lostFolders++; }
    await quick(files.filter((k) => wanted(k.name)).map((k) => async () => { let f = null; try { f = await k.getFile(); } catch { /* its name is enough */ } out.push({ path: `${at}/${k.name}`, size: f?.size || 0, time: f?.lastModified || 0 }); count++; tell(); }));
    for (const d of dirs) if (!PACKAGE.test(d.name)) await handle(d, `${at}/${d.name}`, out);
  }
  async function reading(work) { const mine = ++run, out = []; count = lostFolders = 0; $("l-say").textContent = "Reading…"; drop.classList.add("busy"); try { await work(out); } finally { if (mine === run) { drop.classList.remove("busy"); $("l-say").textContent = drop.dataset.say; } } if (mine === run) take(out, lostFolders); }
  drop.dataset.say = $("l-say").textContent;
  $("l-choose").addEventListener("click", async () => {
    if (!window.showDirectoryPicker) { $("l-pick").click(); return; }
    let h; try { h = await showDirectoryPicker({ id: "movies", mode: "read" }); } catch (e) { if (e.name !== "AbortError") $("l-pick").click(); return; } reading((out) => handle(h, h.name, out));
  });
  $("l-pick").addEventListener("change", (e) => { const fs = [...e.target.files].filter((f) => wanted(f.name) && !f.webkitRelativePath.split("/").slice(0, -1).some((d) => PACKAGE.test(d))).map((f) => ({ path: f.webkitRelativePath || f.name, size: f.size, time: f.lastModified })); e.target.value = ""; run++; take(fs); });
  for (const name of ["dragenter", "dragover"]) document.addEventListener(name, (e) => { if ([...(e.dataTransfer?.types || [])].includes("Files")) { e.preventDefault(); drop.classList.add("over"); } });
  document.addEventListener("dragleave", (e) => { if (!e.relatedTarget) drop.classList.remove("over"); });
  document.addEventListener("drop", (e) => { if (![...e.dataTransfer.types].includes("Files")) return; e.preventDefault(); drop.classList.remove("over"); const es = [...e.dataTransfer.items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean); reading(async (out) => { for (const x of es) await entry(x, out); }); });
  addEventListener("beforeprint", () => { if (lib?.movies.length || lib?.shows.length) paper(); });
  $("l-example").addEventListener("click", () => {
    const g = 1e9, out = [], movie = (t, size, sub = true, end = "mkv") => { out.push({ path: `Movies/${t}/${t}.${end}`, size: size * g, time: Date.UTC(2026, out.length % 12, 1 + (out.length % 27)) }); if (sub) out.push({ path: `Movies/${t}/${t}.en.srt`, size: 9e4, time: 0 }); };
    for (const [t, s, n] of [["Metropolis (1927)", 7.9, 0], ["City Lights (1931)", 5.2, 0], ["King Kong (1933)", 6.1, 1], ["The Wizard of Oz (1939)", 8.4, 1], ["Casablanca (1942)", 7.2, 1], ["It's a Wonderful Life (1946)", 9.1, 1], ["Singin' in the Rain (1952)", 8.8, 1], ["Rear Window (1954)", 9.6, 1], ["12 Angry Men (1957)", 6.4, 1], ["The Sound of Music (1965)", 14.1, 1], ["Jaws (1975)", 10.9, 1], ["Star Wars (1977)", 11.3, 1], ["Airplane! (1980)", 4.9, 0], ["E.T. the Extra-Terrestrial (1982)", 9.9, 1], ["Back to the Future (1985)", 10.2, 1], ["The Princess Bride (1987)", 7.7, 1], ["Home Alone (1990)", 8.1, 1], ["Jurassic Park (1993)", 12.6, 1], ["Toy Story (1995)", 5.8, 1], ["The Truman Show (1998)", 7.4, 1], ["Finding Nemo (2003)", 6.9, 1], ["Up (2009)", 6.6, 1], ["Paddington (2014)", 5.5, 0], ["Hidden Figures (2016)", 8.7, 1]]) movie(t, s, n);
    out.push({ path: "Movies/Jaws.1975.720p.BluRay.mp4", size: 3.1 * g, time: 0 }, { path: "Movies/Dune.mkv", size: 15.2 * g, time: 0 });
    for (const [t, s, n, skip] of [["Friends", 1, 24, []], ["Friends", 2, 24, [7]], ["Planet Earth (2006)", 1, 11, []], ["Bluey (2018)", 1, 52, []], ["Bluey (2018)", 3, 20, [4, 5]]]) for (let e = 1; e <= n; e++) if (!skip.includes(e)) out.push({ path: `TV Shows/${t}/Season ${two(s)}/${t} - s${two(s)}e${two(e)}.mkv`, size: 0.9 * g, time: Date.UTC(2026, 5, 1) });
    run++; take(out);
  });
})();
