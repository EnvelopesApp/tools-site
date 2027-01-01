/* The movie permission slip: what you type on the left is the letter on the right. Everything stays in this browser;
   the link for another teacher carries it behind the #, which browsers don't send to any website. */
const $ = (id) => document.getElementById(id);
const el = (tag, set = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(set)) k === "text" ? (e.textContent = v) : v !== false && e.setAttribute(k, v === true ? "" : v);
  e.append(...kids.filter((x) => x !== null && x !== undefined && x !== ""));
  return e;
};
const FIELDS = ["school", "class", "teacher", "title", "year", "rating", "for", "show", "back", "why", "what", "other", "what-es", "other-es"];
const TICKS = ["part", "mute", "grade", "two"];

/* Both languages say the same. {…} is what was typed. */
export const SAY = {
  en: {
    head: "Movie permission slip", hello: "Dear families,", lang: "en-US",
    plan: (m, d) => `On ${d}, we are going to watch ${m}.`,
    part: (m, d) => `On ${d}, we are going to watch parts of ${m}.`,
    rated: (r, why) => `It’s rated ${r}${why ? ` for ${why}` : ""}.`, none: "It has no rating.",
    mean: {
      G: "", PG: "PG means that some material may not be suitable for children.", "PG-13": "PG-13 means that some material may not be suitable for children under 13.",
      R: "R means that anyone under 17 needs a parent or adult guardian with them in a movie theater.", "TV-G": "", "TV-PG": "TV-PG means that some material may not be suitable for younger children.",
      "TV-14": "TV-14 means that some material may not be suitable for children under 14.", "TV-MA": "TV-MA means that it’s made for adults and may not be suitable for anyone under 17.", none: "",
    },
    why: { learn: (w) => (w ? `It goes with what we’re learning about ${w}.` : "It goes with what we’re learning."), treat: (w) => (w ? `It’s a treat for ${w}.` : "It’s a treat for the class."), own: (w) => w },
    mute: "The strongest swear words will be bleeped or muted.",
    other: (o) => `If you’d rather your child didn’t watch it, that’s fine. They’ll ${o || "do something else in the meantime"}.`, grade: "It won’t affect their grade.",
    back: (d) => `Please sign below and send the bottom part back by ${d}.`,
    thanks: "Thank you,", cut: "Cut here", child: "Child’s name", yes: (m, part) => `Yes, my child may watch ${part ? "the chosen parts of " : ""}${m}.`, no: "No, please give my child something else to do.",
    sign: "Parent’s or guardian’s signature", date: "Date",
  },
  es: {
    head: "Permiso para ver una película", hello: "Estimadas familias:", lang: "es-US",
    plan: (m, d) => `El ${d}, vamos a ver ${m}.`,
    part: (m, d) => `El ${d}, vamos a ver fragmentos de ${m}.`,
    rated: (r, why) => `Su clasificación es ${r}${why ? ` (motivo: “${why}”)` : ""}.`, none: "No tiene clasificación por edad.",
    mean: {
      G: "", PG: "PG significa que una parte del contenido puede no ser apropiada para niños.", "PG-13": "PG-13 significa que una parte del contenido puede no ser apropiada para menores de 13 años.",
      R: "R significa que, en el cine, los menores de 17 años deben ir acompañados de uno de sus padres o de su tutor.", "TV-G": "", "TV-PG": "TV-PG significa que una parte del contenido puede no ser apropiada para niños pequeños.",
      "TV-14": "TV-14 significa que una parte del contenido puede no ser apropiada para menores de 14 años.", "TV-MA": "TV-MA significa que está hecha para adultos y puede no ser apropiada para menores de 17 años.", none: "",
    },
    why: { learn: (w) => (w ? `Tiene que ver con lo que estamos aprendiendo sobre ${w}.` : "Tiene que ver con lo que estamos aprendiendo."), treat: (w) => (w ? `Es un premio por ${w}.` : "Es un premio para la clase."), own: (w) => w },
    mute: "Las groserías más fuertes se taparán con un pitido o se silenciarán.",
    other: (o) => `Si prefiere que su hijo o hija no la vea, no hay problema. ${o ? `La otra actividad será ${o}.` : "Habrá otra actividad."}`, grade: "Esto no afectará su calificación.",
    back: (d) => `Por favor, firme abajo y devuelva la parte de abajo a más tardar el ${d}.`,
    thanks: "Gracias,", cut: "Corte aquí", child: "Nombre del niño o la niña", yes: (m, part) => `Sí, mi hijo o hija puede ver ${part ? "los fragmentos elegidos de " : ""}${m}.`, no: "No, prefiero que mi hijo o hija haga otra actividad.",
    sign: "Firma del padre, la madre o el tutor", date: "Fecha",
  },
};

const day = (v, lang) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v); return m ? new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString(lang, { weekday: "long", month: "long", day: "numeric" }).replace(/^(\S+), (\d)/, "$1 $2") : ""; }; // (“viernes 5 de febrero”, no comma there)
/* What isn't typed is a line to fill in by hand. */
const GAP = "_".repeat(16), LONG = "_".repeat(28);
const dot = (v) => v.trim().replace(/[.\s]+$/, "");
/* The whole letter as plain pieces: for the sheet and for the text to copy. */
export function letter(all, lang) {
  // Spanish has its own words, and says it in general rather than with English ones.
  const v = lang === "es" ? { ...all, what: all["what-es"] || "", other: all["other-es"] || "" } : all;
  const t = SAY[lang], name = v.title.trim(), m = name ? { movie: name, year: /^\d{4}$/.test(v.year.trim()) ? v.year.trim() : "" } : null;
  const shown = m ? `\u0001${m.movie}\u0002${m.year ? ` (${m.year})` : ""}` : LONG, short = m ? `\u0001${m.movie}\u0002` : LONG;
  const say = [(v.part ? t.part : t.plan)(shown, day(v.show, t.lang) || GAP)];
  say.push(v.rating === "none" ? t.none : t.rated(v.rating || "_____", dot(v.for)));
  if (t.mean[v.rating]) say.push(t.mean[v.rating]);
  const why = (t.why[v.why] || t.why.own)(dot(v.what)); if (why) say.push(/[.!?]$/.test(why) ? why : `${why}.`);
  if (v.mute) say.push(t.mute);
  const then = [t.other(dot(v.other))]; if (v.grade) then.push(t.grade);
  return { t, lang, school: [v.school.trim(), v.class.trim()].filter(Boolean).join(", "), teacher: v.teacher.trim() || LONG, body: [say.join(" "), then.join(" "), t.back(day(v.back, t.lang) || GAP)], yes: t.yes(short, v.part) };
}
const plain = (s) => s.replace(/[\u0001\u0002]/g, "");
/* \u0001…\u0002 is the movie's name, in italics. */
const rich = (s) => s.split(/(\u0001[^\u0002]*\u0002)/).filter(Boolean).map((p) => (p[0] === "\u0001" ? el("i", { text: plain(p) }) : p));

function sheet(v, lang) {
  const l = letter(v, lang), { t } = l, line = (label, cls = "") => el("p", { class: `p-line ${cls}` }, el("span", { text: label }), el("u"));
  return el("article", { class: "slip", lang },
    l.school ? el("p", { class: "p-school", text: l.school }) : null, el("h2", { text: t.head }), el("p", { text: t.hello }),
    ...l.body.map((b) => el("p", {}, ...rich(b))), el("p", { class: "p-thanks" }, t.thanks, el("br"), l.teacher),
    el("p", { class: "p-cut" }, el("span", { text: `✂ ${t.cut}` })),
    line(t.child), el("p", { class: "p-box" }, el("b"), el("span", {}, ...rich(l.yes))), el("p", { class: "p-box" }, el("b"), el("span", { text: t.no })),
    el("div", { class: "p-two" }, line(t.sign, "p-long"), line(t.date)));
}
function asText(v, lang) {
  const l = letter(v, lang), { t } = l;
  return [l.school, t.head, "", t.hello, "", ...l.body.flatMap((b) => [plain(b), ""]), t.thanks, l.teacher, "", "– – –", "", `${t.child}: ____________________`, "", `[  ] ${plain(l.yes)}`, `[  ] ${t.no}`, "", `${t.sign}: ____________________`, `${t.date}: __________`].filter((x, i) => x || i > 0).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

// ── the page ──
const read = () => { const v = {}; for (const f of FIELDS) v[f] = $(`f-${f}`).value; for (const f of TICKS) v[f] = $(`f-${f}`).checked; v.lang = document.querySelector('input[name="lang"]:checked').value; return v; };
const KEEP = "slip"; // (Only the school's and the teacher's name are kept for the next time, in this browser.)
function put(v) {
  for (const f of FIELDS) if (typeof v[f] === "string") { const box = $(`f-${f}`); if (box.tagName !== "SELECT" || [...box.options].some((o) => o.value === v[f])) box.value = v[f].slice(0, 300); }
  for (const f of TICKS) if (typeof v[f] === "boolean") $(`f-${f}`).checked = v[f];
  if (["en", "es", "both"].includes(v.lang)) document.querySelector(`input[name="lang"][value="${v.lang}"]`).checked = true;
}
const langs = (v) => (v.lang === "both" ? ["en", "es"] : [v.lang]);
function draw() {
  const v = read();
  $("what-label").textContent = { learn: "What are you learning about?", treat: "A treat for what?", own: "In your own words" }[v.why];
  $("f-what").placeholder = { learn: "the space race", treat: "finishing our book reports", own: "We read the book, and now we want to see the movie." }[v.why];
  const both = v.lang === "both", pages = $("sheets"); $("in-spanish").hidden = v.lang === "en"; $("l-what").hidden = $("l-other").hidden = v.lang === "es";
  // Two on a page: both languages side by side, or the same one twice, to cut in half.
  const on = v.two ? (both ? [["en", "es"]] : [[v.lang, v.lang]]) : langs(v).map((l) => [l]);
  pages.replaceChildren(...on.map((list) => el("div", { class: `sheet${list.length > 1 ? " two" : ""}` }, ...list.map((l, i) => { const s = sheet(v, l); if (i && list[0] === l) s.setAttribute("aria-hidden", "true"); return s; }))));
  note("");
}
let fade = 0;
function note(text) { $("note").textContent = text; clearTimeout(fade); if (text) fade = setTimeout(() => { $("note").textContent = ""; }, 7000); }
async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); note(done); }
  catch { const box = el("textarea", { readonly: true }); box.value = text; document.body.append(box); box.select(); const ok = document.execCommand("copy"); box.remove(); note(ok ? done : "Your browser wouldn’t let this page copy. Please select the text and copy it yourself."); }
}
function link() {
  const v = read(), few = {}; for (const f of FIELDS) if (v[f].trim() && f !== "teacher") few[f] = v[f].trim(); for (const f of TICKS) few[f] = v[f]; few.lang = v.lang;
  const bytes = new TextEncoder().encode(JSON.stringify(few)); let s = ""; for (const b of bytes) s += String.fromCharCode(b);
  return `${location.origin}${location.pathname}#slip=${btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}
function fromLink() {
  const m = /^#slip=([\w-]+)$/.exec(location.hash); if (!m) return false;
  try { const s = atob(m[1].replace(/-/g, "+").replace(/_/g, "/")); put(JSON.parse(new TextDecoder().decode(Uint8Array.from(s, (c) => c.charCodeAt(0))))); return true; } catch { return false; }
}
if (typeof document !== "undefined" && $("slip-form")) {
  try { const old = JSON.parse(localStorage.getItem(KEEP) || "null"); if (old) put({ ...read(), school: old.school || "", teacher: old.teacher || "" }); } catch { /* nothing kept */ }
  fromLink(); draw();
  const keep = (e) => { if (e.target.id === "f-school" || e.target.id === "f-teacher") try { localStorage.setItem(KEEP, JSON.stringify({ school: $("f-school").value, teacher: $("f-teacher").value })); } catch { /* not kept, then */ } };
  $("slip-form").addEventListener("input", (e) => { keep(e); draw(); }); $("slip-form").addEventListener("change", draw);
  $("slip-form").addEventListener("submit", (e) => { e.preventDefault(); print(); });
  addEventListener("hashchange", () => { if (fromLink()) draw(); });
  $("as-text").addEventListener("click", () => { const v = read(); copy(langs(v).map((l) => asText(v, l)).join("\n\n\n"), "Copied. Paste it into an email or your class app."); });
  $("as-link").addEventListener("click", () => copy(link(), "Link copied. It opens this slip with all its details, without your name."));
  // Starting points: what most slips are for.
  const START = { lesson: { rating: "PG-13", why: "learn", part: false }, clip: { rating: "PG-13", why: "learn", part: true, mute: false }, treat: { rating: "PG", why: "treat", part: false, mute: false } };
  for (const b of document.querySelectorAll("[data-start]")) b.addEventListener("click", () => { put(START[b.dataset.start]); draw(); $("f-title").focus(); });
  const empty = { ...read() };
  $("clear").addEventListener("click", () => { $("slip-form").reset(); history.replaceState(null, "", location.pathname + location.search); put({ school: empty.school, teacher: empty.teacher }); draw(); $("f-title").focus(); });
}
