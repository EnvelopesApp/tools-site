/* Lines subtitles up with the sound of a movie. No browser needed: plain numbers in, plain numbers out.
   Idea (known from ffsubsync and others): where somebody talks, there should be a subtitle. Slide one over the other until they fit best. */

export const HOP = 0.02; // seconds for each step

/* ── the sound: how much it is like talking, 50 times a second ── */
export class Listener {
  /* Takes mono samples at any rate, in order, from any place in the movie. */
  constructor(rate, seconds) {
    this.step = Math.max(1, Math.round(rate / 8000)); this.rate = rate / this.step;
    this.hop = Math.round(this.rate * HOP); this.size = 256; this.n = Math.ceil(seconds / HOP) + 2;
    this.bands = [[200, 500], [500, 1000], [1000, 2000], [2000, 3400]].map((b) => b.map((f) => Math.round((f / this.rate) * this.size)));
    this.level = this.bands.map(() => new Float32Array(this.n).fill(NaN));
    this.window = Float32Array.from({ length: this.size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / this.size));
    this.fft = new FFT(this.size); this.re = new Float64Array(this.size); this.im = new Float64Array(this.size);
    this.seek(0);
  }
  /* A new place: what was left over belongs to the old one. */
  seek(seconds) { this.rest = new Float32Array(0); this.sum = 0; this.many = 0; this.at = Math.round(seconds / HOP); }
  add(samples) {
    // (A block of sound seldom divides evenly: what's left goes with the next one. Dropped, it adds up to a second in five minutes.)
    const s = this.step, all = new Float32Array(this.rest.length + Math.floor((this.many + samples.length) / s));
    all.set(this.rest);
    let o = this.rest.length, { sum, many } = this;
    for (let i = 0; i < samples.length; i++) { sum += samples[i]; if (++many === s) { all[o++] = sum / s; sum = 0; many = 0; } }
    this.sum = sum; this.many = many;
    let p = 0;
    for (; p + this.size <= all.length; p += this.hop, this.at++) {
      if (this.at < 0 || this.at >= this.n) continue;
      for (let i = 0; i < this.size; i++) { this.re[i] = all[p + i] * this.window[i]; this.im[i] = 0; }
      this.fft.run(this.re, this.im);
      this.bands.forEach(([a, b], k) => { let e = 1e-9; for (let i = a; i < b; i++) e += this.re[i] * this.re[i] + this.im[i] * this.im[i]; this.level[k][this.at] = Math.log10(e); });
    }
    this.rest = all.slice(p);
  }
  /* One number for each step: above 0 where it sounds like talking, 0 where nothing was heard yet. */
  talk() {
    const out = new Float32Array(this.n);
    for (const level of this.level) {
      const slow = smooth(level, Math.round(8 / HOP)), quick = smooth(level, Math.round(0.24 / HOP));
      // Loud against the seconds around it, and restless (talk goes up and down about four times a second; music and wind don't).
      const rough = new Float32Array(this.n);
      for (let i = 0; i < this.n; i++) rough[i] = Number.isNaN(level[i]) ? NaN : Math.abs((level[i] || 0) - quick[i]);
      const lively = smooth(rough, Math.round(0.6 / HOP)), calm = smooth(rough, Math.round(20 / HOP));
      for (let i = 0; i < this.n; i++) if (!Number.isNaN(level[i])) out[i] += squash((quick[i] - slow[i]) * 1.6) + 0.5 * squash((lively[i] - calm[i]) * 6);
    }
    return out;
  }
}
const squash = (v) => (Number.isFinite(v) ? Math.tanh(v) : 0);
/* The mean of the [width] steps around each one; holes (NaN) are left out. */
function smooth(a, width) {
  const n = a.length, out = new Float32Array(n), half = width >> 1;
  let sum = 0, count = 0;
  const put = (i, d) => { if (i >= 0 && i < n && !Number.isNaN(a[i])) { sum += d * a[i]; count += d; } };
  for (let i = 0; i < half; i++) put(i, 1);
  for (let i = 0; i < n; i++) { put(i + half, 1); out[i] = count ? sum / count : 0; put(i - half, -1); }
  return out;
}

/* ── the subtitles: 1 where one is up ── */
const SOUND = /^[\s\-–]*(?:[[(][^\])]*[\])][\s\-–]*|[♪♫#][^]*)+$/; // (“[door slams]” and songs say nothing about where people talk.)
export const spoken = (cues) => cues.filter((c) => c.to > c.from && !SOUND.test(c.text || "x"));
const LONG = 7; // (A line that stays up longer than this isn't being spoken all that time.)
function bar(cues, n, ratio) {
  const out = new Float32Array(n);
  for (const c of cues) { const a = Math.max(0, Math.round((c.from * ratio) / STEP)), b = Math.min(n, Math.round((Math.min(c.to, c.from + LONG) * ratio) / STEP)); for (let i = a; i < b; i++) out[i] = 1; }
  const slow = smooth(out, Math.round(30 / STEP));
  for (let i = 0; i < n; i++) out[i] -= slow[i];
  return out;
}

/* Another subtitle file that already fits can stand in for the sound: above 0 where it has a line, below 0 where it hasn't. */
export function fromLines(cues, seconds) {
  const out = new Float32Array(Math.ceil(seconds / HOP) + 2);
  for (const c of spoken(cues)) out.fill(1, Math.max(0, Math.round(c.from / HOP)), Math.round(Math.min(c.to, c.from + LONG) / HOP));
  const slow = smooth(out, Math.round(30 / HOP));
  for (let i = 0; i < out.length; i++) out[i] -= slow[i];
  return out;
}

/* Speeds that really happen: film at 23.976, 24 and 25 pictures a second, one taken for the other. */
export const SPEEDS = [1, 1001 / 1000, 1000 / 1001, 25 / 24, 24 / 25, 25 / (24000 / 1001), 24000 / 1001 / 25];

/* The search goes in steps of a tenth of a second. That's enough to find the place; the fine part comes after. */
const STEP = 0.1, FIVE = Math.round(STEP / HOP);
function coarse(talk) { const out = new Float32Array(Math.ceil(talk.length / FIVE)); for (let i = 0; i < talk.length; i++) out[Math.floor(i / FIVE)] += talk[i] / FIVE; return out; }
/* How well each shift fits: { shift, score, sure }. [sure] is how far the best one stands out from everything else. */
function slide(talk, cues, ratio, most) {
  const n = talk.length; let size = 1; while (size < 2 * n) size *= 2;
  const fft = FFT.of(size), ar = new Float64Array(size), ai = new Float64Array(size);
  const subs = bar(cues, n, ratio);
  // Two real rows in one go: one as the real part, one as the imaginary one.
  for (let i = 0; i < n; i++) { ar[i] = talk[i]; ai[i] = subs[i]; }
  fft.run(ar, ai);
  const cr = new Float64Array(size), ci = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    const j = (size - i) % size, xr = (ar[i] + ar[j]) / 2, xi = (ai[i] - ai[j]) / 2, yr = (ai[i] + ai[j]) / 2, yi = -(ar[i] - ar[j]) / 2;
    cr[i] = xr * yr + xi * yi; ci[i] = -(xi * yr - xr * yi); // (turned over, so that the same transform brings it back)
  }
  fft.run(cr, ci);
  const reach = Math.min(n - 1, Math.round(most / STEP)), at = (k) => cr[(k + size) % size];
  let best = -reach, sum = 0, sq = 0;
  for (let k = -reach; k <= reach; k++) { const v = at(k); if (v > at(best)) best = k; sum += v; sq += v * v; }
  const count = 2 * reach + 1, mean = sum / count, dev = Math.sqrt(Math.max(0, sq / count - mean * mean)) || 1;
  let second = -Infinity; const apart = Math.round(3 / STEP);
  for (let k = -reach; k <= reach; k++) if (Math.abs(k - best) > apart && at(k) > second) second = at(k);
  return { shift: best * STEP, score: at(best), sure: (at(best) - second) / dev };
}

/* Another cut of the movie (a scene more or less, an ad break) needs more than one shift. So: which shifts fit some stretch of it well,
   and which of those fits each line, when changing from one to the next costs something? */
const EARLY = 0.09; // (People put a subtitle up a moment before the talking starts. Left in, or every answer would be that much off.)
export function solve(talk, cues, { most = 180, speeds = SPEEDS, early = EARLY } = {}) {
  const use = spoken(cues).sort((a, b) => a.from - b.from), few = coarse(talk);
  if (use.length < 5) return null;
  const tries = speeds.map((ratio) => ({ ratio, ...slide(few, use, ratio, most) })).sort((a, b) => b.score - a.score), { ratio } = tries[0];
  const sum = new Float64Array(talk.length + 1); for (let i = 0; i < talk.length; i++) sum[i + 1] = sum[i] + talk[i];
  const edge = (t) => Math.max(0, Math.min(talk.length, Math.round(t / HOP)));
  const fit = (c, shift) => sum[edge(Math.min(c.to, c.from + LONG) * ratio + shift)] - sum[edge(c.from * ratio + shift)];
  const fine = (mine, near, wide) => { let best = near, high = -Infinity; for (let d = -wide; d <= wide + 1e-6; d += HOP) { let v = 0; for (const c of mine) v += fit(c, near + d); if (v > high) { high = v; best = near + d; } } return best; };
  // The shifts worth a look: the best for all of it, and for each stretch of about a hundred lines.
  const found = [{ shift: tries[0].shift, by: Infinity }], chunk = Math.max(50, Math.min(110, Math.ceil(use.length / 6)));
  for (let i = 0; i < use.length; i += Math.ceil(chunk / 2)) {
    const some = use.slice(i, i + chunk); if (some.length < 40) break;
    // (Only the sound around it, so that it's quick.)
    const first = Math.max(0, Math.floor((some[0].from * ratio - most - 30) / STEP)), last = Math.ceil((some[some.length - 1].to * ratio + most + 30) / STEP), off = (first * STEP) / ratio;
    const s = slide(few.subarray(first, last), some.map((c) => ({ from: c.from - off, to: c.to - off })), ratio, most);
    if (s.sure > 1.5) found.push({ shift: s.shift, by: s.sure });
  }
  const shifts = []; for (const f of found.sort((a, b) => b.by - a.by)) if (!shifts.some((s) => Math.abs(s - f.shift) < 0.45)) shifts.push(f.shift);
  // The cheapest way through all lines.
  const all = use.map((c) => shifts.map((s) => fit(c, s))), good = all.filter((r) => r[0] > 0), typical = good.reduce((t, r) => t + r[0], 0) / Math.max(1, good.length);
  const cost = 14 * typical, score = shifts.map(() => 0), back = [];
  for (const row of all) {
    let top = 0; score.forEach((v, k) => { if (v > score[top]) top = k; });
    const was = score.slice(), from = was.map((v, k) => (v >= was[top] - cost ? k : top));
    back.push(from); row.forEach((v, k) => { score[k] = (from[k] === k ? was[k] : was[top] - cost) + v; });
  }
  let k = score.indexOf(Math.max(...score)); const path = new Array(use.length);
  for (let i = use.length - 1; i >= 0; i--) { path[i] = k; k = back[i][k]; }
  const parts = [];
  path.forEach((p, i) => { if (!parts.length || parts[parts.length - 1].k !== p) parts.push({ k: p, at: i }); });
  const out = parts.map((p, i) => {
    const mine = use.slice(p.at, parts[i + 1]?.at);
    return { from: p.at ? (use[p.at - 1].to + use[p.at].from) / 2 : 0, shift: fine(mine, shifts[p.k], 0.5), mine };
  });
  // How sure? Against the same lines, put in two hundred wrong places.
  const total = (off) => out.reduce((t, p) => t + p.mine.reduce((u, c) => u + fit(c, p.shift + off), 0), 0), wrong = [];
  for (let i = 0; i < 100; i++) wrong.push(total(6 + i * 1.37), total(-6 - i * 1.37));
  const mean = wrong.reduce((a, b) => a + b, 0) / wrong.length, dev = Math.sqrt(wrong.reduce((a, b) => a + (b - mean) ** 2, 0) / wrong.length) || 1;
  return { ratio, sure: (total(0) - mean) / dev, next: tries[1] ? tries[1].score / tries[0].score : 0, parts: out.map((p) => ({ from: p.from, shift: p.shift + early, lines: p.mine.length })), lines: use.length };
}
/* The new time of an old one. */
export function move(t, { ratio, parts }, start = t) { let p = parts[0]; for (const q of parts) if (start >= q.from) p = q; return t * ratio + p.shift; }

/* ── a plain fast Fourier transform ── */
class FFT {
  static made = new Map();
  static of(n) { if (!FFT.made.has(n)) FFT.made.set(n, new FFT(n)); return FFT.made.get(n); }
  constructor(n) {
    this.n = n; const bits = Math.log2(n);
    this.cos = Float64Array.from({ length: n / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / n)); this.sin = Float64Array.from({ length: n / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / n));
    this.swap = new Uint32Array(n); for (let i = 0; i < n; i++) { let r = 0; for (let b = 0, v = i; b < bits; b++, v >>= 1) r = (r << 1) | (v & 1); this.swap[i] = r; }
  }
  run(re, im) {
    const { n, cos, sin, swap } = this;
    for (let i = 0; i < n; i++) { const j = swap[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let half = 1; half < n; half *= 2) {
      const step = n / (2 * half);
      for (let i = 0; i < n; i += 2 * half) for (let j = i, k = 0; j < i + half; j++, k += step) {
        const l = j + half, tr = re[l] * cos[k] + im[l] * sin[k], ti = -re[l] * sin[k] + im[l] * cos[k];
        re[l] = re[j] - tr; im[l] = im[j] - ti; re[j] += tr; im[j] += ti;
      }
    }
  }
}
