/* Subtitles only for the foreign parts: finds those lines in a normal subtitle file and saves just them. Everything happens in the browser. */
import { parse, find, srt, named, clean, scenes, SAMPLE } from "./core.mjs"; import { decode } from "./letters.mjs";
const $ = (id) => document.getElementById(id);
const el = (tag, set = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(set)) k === "text" ? (e.textContent = v) : e.setAttribute(k, v); e.append(...kids.filter(Boolean)); return e; };
const clock = (t) => { t = Math.floor(t); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`; };
const lines = (n) => `${n.toLocaleString("en-US")} line${n === 1 ? "" : "s"}`, shown = (t) => t.replace(/<[^>]*>/g, "").replace(/\{[^}]*\}/g, "");
let cues = [], found = null, ticked = new Set(), name = "", boxes = [], groups = [];

function open(text, file) {
  cues = parse(text); name = file; $("saved").textContent = "";
  if (!cues.length) { $("result").hidden = true; $("say").textContent = "There are no subtitles in that file. It has to be an .srt, .vtt or .ass file."; return; }
  found = find(cues); ticked = new Set(found.marked); $("say").textContent = "Drop another one, or go on below.";
  const { marked, only, italic } = found, note = only.size ? (shown(cues[[...only][0]].text).match(/[[(][^\])]*[\])]/) || ["[speaking Spanish]"])[0].replace(/\s+/g, " ") : "", bare = only.size > 0 && !marked.size;
  $("title").textContent = marked.size ? `Found ${lines(marked.size)} in another language` : bare ? `It says “${note}”, but not what they say` : italic.size ? "No notes, but some lines in italics" : "Nothing in this file says which lines are foreign";
  $("more").textContent = marked.size ? `${marked.size === 1 ? "It’s" : "They’re"} ticked below. Have a look, and save.` : bare ? "" : italic.size ? "Italics are often the foreign lines. They can also be a letter, a phone or a song, so look through them." : "Open the scene below and tick its lines. The time helps: where in the movie do they start talking?";
  $("without").hidden = !only.size;
  $("without").firstElementChild.textContent = bare ? "So the translation isn’t in this file." : `In ${only.size === 1 ? "one more place" : `${only.size} more places`} it only says something like “${note}”, not what they say.`;
  $("italics").hidden = !italic.size; $("italics").textContent = `Lines in italics (${italic.size})`; $("marked").hidden = !marked.size; $("marked").textContent = `Marked ones (${marked.size})`;
  list(); $("find").value = ""; $("just").checked = false; filter(); count(); $("result").hidden = false;
  $("title").focus({ preventScroll: true }); $("result").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
function list() {
  boxes = []; groups = scenes(cues).map((scene) => {
    const all = el("button", { type: "button", class: "f-all" }), rows = scene.map((i) => {
      const box = el("input", { type: "checkbox" }); box.checked = ticked.has(i); boxes[i] = box;
      box.addEventListener("change", () => { box.checked ? ticked.add(i) : ticked.delete(i); count(); });
      return el("label", { class: "f-line" }, box, el("time", { text: clock(cues[i].from) }), el("span", { text: shown(cues[i].text) }));
    });
    const g = { scene, all, rows, box: el("section", { class: "f-scene" }, el("div", { class: "f-head" }, el("b", { text: `${clock(cues[scene[0]].from)} to ${clock(cues[scene[scene.length - 1]].to)}` }), all), ...rows) };
    all.addEventListener("click", () => { const on = !scene.every((i) => ticked.has(i)); tick(scene, on); }); return g;
  });
  $("list").replaceChildren(...groups.map((g) => g.box));
}
function tick(which, on) { for (const i of which) { on ? ticked.add(i) : ticked.delete(i); boxes[i].checked = on; } count(); }
function count() {
  $("number").textContent = ticked.size ? `${lines(ticked.size)} ticked` : "Nothing ticked yet"; $("save").disabled = !ticked.size; $("file").textContent = ticked.size ? named(name) : "";
  for (const g of groups) { const all = g.scene.every((i) => ticked.has(i)); g.all.textContent = all ? "None" : "All of these"; g.all.setAttribute("aria-label", `${all ? "Untick" : "Tick"} the ${lines(g.scene.length)} from ${clock(cues[g.scene[0]].from)}`); }
  for (const [id, set] of [["marked", found.marked], ["italics", found.italic]]) $(id).setAttribute("aria-pressed", String(!!set.size && [...set].every((i) => ticked.has(i))));
}
function filter() {
  const q = $("find").value.trim().toLowerCase(), just = $("just").checked; let n = 0;
  for (const g of groups) { let any = false; g.scene.forEach((i, k) => { const on = (!q || shown(cues[i].text).toLowerCase().includes(q) || clock(cues[i].from).startsWith(q)) && (!just || ticked.has(i)); g.rows[k].hidden = !on; any ||= on; n += on; }); g.box.hidden = !any; }
  $("none").hidden = !!n;
}
for (const id of ["marked", "italics"]) $(id).addEventListener("click", (e) => { const set = id === "marked" ? found.marked : found.italic; tick(set, e.currentTarget.getAttribute("aria-pressed") !== "true"); if ($("just").checked) filter(); });
$("find").addEventListener("input", filter); $("just").addEventListener("change", filter);
$("save").addEventListener("click", () => {
  const text = srt([...ticked].sort((a, b) => a - b).map((i) => cues[i])), url = URL.createObjectURL(new Blob([text], { type: "application/x-subrip" })), a = el("a", { href: url, download: named(name) });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  $("saved").textContent = `Saved as ${named(name)}. Put it next to the movie, and give it the movie’s name in front of “.${named(name).split(".").slice(-3).join(".")}”.`;
});
async function take(files) {
  const f = [...files].find((x) => /\.(srt|vtt|ass|ssa|txt)$/i.test(x.name));
  if (!f) { $("say").textContent = /\.(sub|idx|sup)$/i.test(files[0]?.name || "") ? "Those are picture subtitles, they can’t be read as text. Look for an .srt of the same movie." : "That isn’t a subtitle file. It should end in .srt, .vtt or .ass."; $("result").hidden = true; return; }
  if (f.size > 2e7) { $("say").textContent = "That file is too big for subtitles."; $("result").hidden = true; return; }
  open(decode(new Uint8Array(await f.arrayBuffer())).text, f.name);
}
$("pick").addEventListener("change", (e) => { const f = [...e.target.files]; e.target.value = ""; if (f.length) take(f); });
$("try").addEventListener("click", () => open(SAMPLE, "The Last Ferry (2024).en.srt"));
let deep = 0; const has = (e) => [...(e.dataTransfer?.types || [])].includes("Files");
addEventListener("dragenter", (e) => { if (has(e)) { e.preventDefault(); deep++; $("drop").classList.add("over"); } });
addEventListener("dragover", (e) => { if (has(e)) e.preventDefault(); });
addEventListener("dragleave", (e) => { if (has(e) && --deep <= 0) { deep = 0; $("drop").classList.remove("over"); } });
addEventListener("drop", (e) => { if (!has(e)) return; e.preventDefault(); deep = 0; $("drop").classList.remove("over"); take(e.dataTransfer.files); });
