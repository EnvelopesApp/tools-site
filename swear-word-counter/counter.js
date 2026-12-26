/* The swear word counter: reads subtitle files in the browser. Nothing is sent anywhere.
   The words to look for are in DATA, packed only so that they don't stand here in the open. */
(() => {
  "use strict";
  const DATA = "eyJraW5kcyI6IFt7ImlkIjogImdvZCIsICJuYW1lIjogIkdvZOKAmXMgbmFtZSIsICJwbGFpbiI6IDEsICJyZSI6ICJcXGJnb2RbLSBdP2RhbVthLXpdKnxcXGIoPzpiZSk/amVzdXMoPzpbICxdKyg/OmhcXC4/ICk/Y2hyaXN0KT9cXGJ8XFxiY2hyaXNzYWtlcz9cXGJ8XFxiY2hyaXN0KD8hbWFzfGlhbnxlbnxpbnxvcGgpXFxifFxcYig/Om9oWyAsXSspP215IGdvZFxcYnxcXGJmb3IgKD86Z29kfGNocmlzdHxwZXRlKVsn4oCZXT9zIHNha2VcXGJ8XFxic3dlYXIgdG8gZ29kXFxifFxcYmdvZFstIF0/KD86YXdmdWx8Zm9yc2FrZW4pXFxifFxcYig/Omdvb2R8ZGVhcikgKD86Z29kfGxvcmQpXFxiIn0sIHsiaWQiOiAiZiIsICJuYW1lIjogIlRoZSBGLXdvcmQiLCAicmUiOiAiW2Etel17MCwxMn0tP2YoPzp1fFxcKnxAKWM/a1thLXpdezAsMjB9KD86WyfigJldKD8hc1xcYilbYS16XXswLDJ9KT98W2Etel17MCwxMn1mW3UqQCMtXVtjKkAjLV1rW2Etel17MCwyMH18XFxiZlsqX117Mix9W2Etel0qfFxcYmYtezIsfVthLXpdKnxcXGJmdVsqLV17Mn1bYS16XSoifSwgeyJpZCI6ICJzIiwgIm5hbWUiOiAiVGhlIFMtd29yZCIsICJyZSI6ICJcXGJbYS16XXswLDEyfXNoKD86aXxcXCp8ISl0W2Etel17MCwyMH18XFxic1sqXXsyLH1bYS16XSp8XFxic2hbKl17Mn1bYS16XSoifSwgeyJpZCI6ICJiIiwgIm5hbWUiOiAiQi13b3JkcyIsICJyZSI6ICJcXGJiaXRjaFthLXpdKnxcXGJiWypdezIsfVthLXpdKnxcXGJiYXN0YXJkcz9cXGJ8XFxic29uIG9mIGEgYlxcYiJ9LCB7ImlkIjogImEiLCAibmFtZSI6ICJBLXdvcmRzIiwgInJlIjogIlxcYig/OlthLXpdKy0pPyg/OmR1bWJ8YmFkfGphY2t8c21hcnR8aGFyZHxsYXJkfGZhdHxoYWxmfGtpY2t8Y2FuZHl8cHVua3xsYW1lfHdpc2V8Y3Jhenl8c29ycnkpPy0/YXNzKD86ZXN8ZWR8aG9sZXxob2xlc3xoYXR8aGF0c3x3aXBlfHdpcGVzKT9cXGJ8XFxiYXJzZSg/OnN8aG9sZXxob2xlcyk/XFxifFxcYmFbKl17Mix9W2Etel0qIn0sIHsiaWQiOiAieCIsICJuYW1lIjogIkNydWRlIHdvcmRzIGZvciBib2RpZXMgYW5kIHBlb3BsZSIsICJyZSI6ICJcXGIoPzpjb2NrKD86c3xzdWNrZXJ8c3Vja2Vyc3xzdWNraW5nKT98ZGljayg/OnN8aGVhZHxoZWFkcyk/fHByaWNrcz98cHVzcyg/Onl8aWVzKXxjdW50cz98dHdhdHM/fHdhbmsoPzplcnxlcnN8aW5nKT98dGl0cz98dGl0dGllc3xzbHV0cz98d2hvcmVzP3xkb3VjaGUoPzpiYWd8YmFnc3xzKT98Ym9sbG9ja3MpXFxiIn0sIHsiaWQiOiAiZCIsICJuYW1lIjogIkRhbW4iLCAicmUiOiAiXFxiZGFtblthLXpdKnxcXGJkYW1taXRcXGJ8XFxiZFsqXXsyLH1bYS16XSoifSwgeyJpZCI6ICJtIiwgIm5hbWUiOiAiTWlsZGVyIG9uZXMiLCAicmUiOiAiXFxiaGVsbFxcYnxcXGJjcmFwKD86c3xweXxwZWQpP1xcYnxcXGJwaXNzKD86ZWR8ZXN8aW5nfGVyKT9cXGJ8XFxiYmxvb2R5XFxiKD89ICg/OmhlbGx8aWRpb3R8Zm9vbHx3ZWxsfGF3ZnVsKSl8XFxic2NyZXcgKD86eW91fGhpbXxoZXJ8dGhlbXx0aGlzfGl0KVxcYiJ9XSwgImV4YW1wbGUiOiAiMVxuMDA6MDA6NDEsMDAwIC0tPiAwMDowMDo0Myw1MDBcbldobyBsZWZ0IHRoZSBkYW1uIGdhdGUgb3Blbj9cblxuMlxuMDA6MDQ6MTIsMjAwIC0tPiAwMDowNDoxNCw5MDBcbk9oIG15IEdvZCwgdGhlIGdvYXRzLlxuXG4zXG4wMDowNDoxNSwzMDAgLS0+IDAwOjA0OjE3LDAwMFxuV2VsbCwgc2hpdC5cblxuNFxuMDA6MTE6NTIsMDAwIC0tPiAwMDoxMTo1NSwxMDBcbi0gV2hhdCB0aGUgaGVsbCBpcyB0aGF0P1xuLSBUaGF0J3MgbXkgY2FyLlxuXG41XG4wMDoxOTowMyw0MDAgLS0+IDAwOjE5OjA2LDAwMFxuR2V0IHlvdXIgYXNzIG9mZiB0aGUgcm9vZiwgV2FsdGVyLlxuXG42XG4wMDoxOTowNywxMDAgLS0+IDAwOjE5OjA5LDgwMFxuSSdtIHNlcmlvdXMuIFRoYXQncyBhIGdvb2Qgcm9vZi5cblxuN1xuMDA6Mjc6MzAsMDAwIC0tPiAwMDoyNzozMywwMDBcbkRhbW4gaXQsIHRoYXQgd2FzIHRoZSBnb29kIHJvb2YuXG5cbjhcbjAwOjMxOjQ0LDAwMCAtLT4gMDA6MzE6NDYsMDAwXG5Ob2JvZHkgc2F3IGEgdGhpbmcuXG4ifQ==";
  const { kinds, example } = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(DATA), (c) => c.charCodeAt(0))));
  for (const k of kinds) k.find = new RegExp(k.re, "gi");
  const $ = (id) => document.getElementById(id);
  const drop = $("drop"), pick = $("pick"), result = $("result");
  let files = [], shown = false, left = new Set(), open = false;

  // ── reading ──
  function decode(bytes) {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
    if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      return new TextDecoder("windows-1252").decode(bytes);
    }
  }
  const seconds = (t) => {
    const m = /(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/.exec(t);
    return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + +m[4].padEnd(3, "0") / 1000 : null;
  };
  const clean = (t) => t.replace(/\{\\[^}]*\}/g, "").replace(/<[^>]*>/g, "").replace(/\\[Nnh]/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  function cues(text) {
    text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const out = [];
    if (/^\s*Dialogue:/m.test(text)) {
      // .ass: the text is after the ninth comma; [start, end] are the second and third fields.
      for (const line of text.split("\n")) {
        const m = /^\s*Dialogue:\s*(.*)$/.exec(line);
        if (!m) continue;
        const f = m[1].split(",");
        const [from, to] = [seconds(f[1] || ""), seconds(f[2] || "")];
        if (from !== null) out.push({ from, to: to ?? from, text: clean(f.slice(9).join(",")) });
      }
      return out;
    }
    const time = /^\s*((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})\s*(?:-->|,)\s*((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3}).*$/;
    let cue = null;
    const lines = text.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const m = time.exec(lines[i]);
      if (m) {
        // The number above a time is the next one's, not a line of the last one's.
        if (cue && /^\s*\d+\s*$/.test(cue.lines[cue.lines.length - 1] || "")) cue.lines.pop();
        cue = { from: seconds(m[1]), to: seconds(m[2]), lines: [] };
        out.push(cue);
      } else if (cue) cue.lines.push(lines[i]);
    }
    if (out.length) return out.map((c) => ({ from: c.from, to: c.to, text: clean(c.lines.join(" ")) }));
    return clean(text) ? [{ from: null, to: null, text: clean(text) }] : [];
  }
  function find(text) {
    const hits = [];
    for (const k of kinds) {
      k.find.lastIndex = 0;
      for (let m; (m = k.find.exec(text)); ) {
        if (!m[0]) { k.find.lastIndex++; continue; }
        // A leading space or dash can come along with the word before it.
        const lead = m[0].match(/^[\s-]*/)[0].length, from = m.index + lead, to = m.index + m[0].length;
        const word = text.slice(from, to);
        // Dick, the name: a capital in the middle of a sentence.
        if (/^Dick$/.test(word) && /[a-z,’'] $/.test(text.slice(0, from))) continue;
        if (hits.some((h) => from < h.to && to > h.from)) continue;
        hits.push({ from, to, word, kind: k });
      }
    }
    return hits.sort((a, b) => a.from - b.from);
  }
  function read(name, text) {
    const all = cues(text);
    const hits = [];
    for (const c of all) for (const h of find(c.text)) hits.push({ ...h, at: c.from, text: c.text });
    return { name, hits, cues: all.length, length: all.reduce((a, c) => Math.max(a, c.to || 0), 0) };
  }

  // ── showing ──
  const el = (tag, set = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(set)) k === "text" ? (e.textContent = v) : k.startsWith("on") ? e.addEventListener(k.slice(2), v) : v !== false && e.setAttribute(k, v === true ? "" : v);
    e.append(...kids.filter((x) => x !== null && x !== undefined));
    return e;
  };
  const mask = (w, kind) => (shown || kind.plain ? w : w.replace(/[a-z]+/gi, (x, i) => (i === 0 ? x[0] + "*".repeat(Math.max(x.length - 1, 1)) : "*".repeat(x.length))));
  const clock = (s) => (s === null ? "" : [Math.floor(s / 3600), Math.floor(s / 60) % 60, Math.floor(s) % 60].map((x) => String(x).padStart(2, "0")).join(":").replace(/^00:/, ""));
  const many = (n, one) => `${n.toLocaleString("en-US")} ${one}${n === 1 ? "" : "s"}`;
  const counted = (f) => f.hits.filter((h) => !left.has(h.kind.id));
  function rate(n, length) {
    if (!n || length < 60) return "";
    const minutes = length / 60 / n;
    return minutes >= 1.5 ? `about one every ${Math.round(minutes)} minutes` : minutes >= 0.75 ? "about one a minute" : `about ${Math.round(1 / minutes)} a minute`;
  }
  function draw(moved) {
    result.replaceChildren();
    result.hidden = !files.length;
    if (!files.length) return;
    const good = files.filter((f) => f.cues), bad = files.filter((f) => !f.cues);
    if (bad.length) result.append(el("p", { class: "wrong", text: `${bad.map((f) => f.name).join(", ")}: no subtitles in there that can be read as text.` }));
    if (!good.length) return;
    const all = good.flatMap(counted), length = good.reduce((a, f) => a + f.length, 0);
    const card = el("div", { class: "card" });
    card.append(
      el("p", { class: "named", text: good.length === 1 ? good[0].name : `${good.length} files together` }),
      el("div", { class: "sum" }, el("span", { class: "n", text: all.length.toLocaleString("en-US") }), el("span", { class: "what", text: [`swear word${all.length === 1 ? "" : "s"}`, rate(all.length, length)].filter(Boolean).join(", ") })),
    );
    if (good.length === 1 && good[0].length && all.length) {
      const bar = el("div", { class: "line", role: "img", "aria-label": `Where they come, from the start to ${clock(good[0].length)}` });
      for (const h of all) if (h.at !== null) bar.append(el("i", { style: `left:${Math.min(99.6, Math.max(0.4, (100 * h.at) / good[0].length)).toFixed(2)}%` }));
      card.append(bar, el("div", { class: "ends" }, el("span", { text: "Start" }), el("span", { text: clock(good[0].length) })));
    }
    const list = el("ul", { class: "kinds" });
    for (const k of kinds) {
      const mine = good.flatMap((f) => f.hits.filter((h) => h.kind === k));
      if (!mine.length) continue;
      const words = new Map();
      for (const h of mine) words.set(h.word.toLowerCase(), (words.get(h.word.toLowerCase()) || 0) + 1);
      const says = [...words].sort((a, b) => b[1] - a[1]).map(([w, n]) => mask(w, k) + (n > 1 ? ` ×${n}` : "")).join(", ");
      list.append(el("li", { class: left.has(k.id) ? "off" : "" }, el("label", {},
        el("input", { type: "checkbox", id: `kind-${k.id}`, checked: !left.has(k.id), onchange: (e) => { e.target.checked ? left.delete(k.id) : left.add(k.id); draw(`kind-${k.id}`); } }),
        el("span", {}, el("b", { text: k.name }), el("small", { text: says })), el("span", { class: "n", text: mine.length.toLocaleString("en-US") }))));
    }
    if (list.children.length) card.append(list);
    else card.append(el("p", { class: "fine", text: "None that this page knows. Subtitles leave words out, though, so the movie may have some." }));
    const copy = el("button", { class: "btn btn-ghost", type: "button", text: "Copy the result", onclick: async () => {
      const line = `${many(all.length, "swear word")}${rate(all.length, length) ? `, ${rate(all.length, length)}` : ""}. Counted from the subtitles at builtuseful.com/swear-word-counter`;
      try { await navigator.clipboard.writeText(line); copy.textContent = "Copied"; } catch { copy.textContent = line; }
    } });
    card.append(el("div", { class: "row" },
      list.children.length ? el("button", { class: "btn btn-ghost", type: "button", id: "show", "aria-pressed": String(shown), text: shown ? "Hide the words" : "Show the words", onclick: () => { shown = !shown; draw("show"); } }) : null,
      copy));
    result.append(card);

    if (good.length > 1) {
      const table = el("table", { class: "eps" });
      for (const f of good) table.append(el("tr", {}, el("td", { text: f.name }), el("td", { text: counted(f).length.toLocaleString("en-US") })));
      result.append(el("div", { class: "card" }, table));
    } else if (all.length) {
      const every = el("ul", { class: "every", tabindex: "0", "aria-label": "Every line with one, and its time" });
      const lines = new Map();
      for (const h of all) lines.has(h.text + h.at) ? lines.get(h.text + h.at).push(h) : lines.set(h.text + h.at, [h]);
      for (const hits of lines.values()) {
        const says = el("span"); let at = 0;
        // A long plain text has no lines: only what stands around the word.
        const { text } = hits[0], near = text.length > 400;
        for (const h of near ? hits.slice(0, 300) : hits) {
          says.append((near ? "… " + text.slice(Math.max(at, h.from - 40), h.from) : text.slice(at, h.from)), el("mark", { text: mask(h.word, h.kind) }));
          at = h.to;
        }
        says.append(near ? " …" : text.slice(at));
        every.append(el("li", {}, el("span", { class: "t", text: clock(hits[0].at) }), says));
      }
      const more = el("details", { open }, el("summary", { text: "Every one, with its time" }), every);
      more.addEventListener("toggle", () => (open = more.open));
      result.append(el("div", { class: "card" }, more));
    }
    if (moved) $(moved)?.focus({ preventScroll: true });
    else result.scrollIntoView({ block: "nearest" });
  }

  // ── taking files ──
  async function take(list) {
    const names = [...list].filter((f) => f.size < 20e6).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    if (!names.length) return;
    files = await Promise.all(names.map(async (f) => {
      const bytes = new Uint8Array(await f.arrayBuffer());
      // A movie, or a picture subtitle: nothing to read as text.
      const text = /\.(srt|vtt|ass|ssa|sbv|txt)$/i.test(f.name) || !bytes.slice(0, 4000).includes(0) ? decode(bytes) : "";
      return text ? read(f.name, text) : { name: f.name, hits: [], cues: 0, length: 0 };
    }));
    draw();
  }
  pick.addEventListener("change", () => { take(pick.files); pick.value = ""; });
  $("example").addEventListener("click", () => { files = [read("The Good Roof (made up).srt", example)]; draw(); });
  for (const name of ["dragenter", "dragover"]) document.addEventListener(name, (e) => { e.preventDefault(); drop.classList.add("over"); });
  document.addEventListener("dragleave", (e) => { if (!e.relatedTarget) drop.classList.remove("over"); });
  document.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); take(e.dataTransfer.files); });
  if (typeof window !== "undefined") window.swearCounter = { read };
})();
