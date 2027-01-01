/* What a song needs and a video doesn't: the word without the singer, the word backwards, and the same word found again in the next chorus.
   No page, no browser here: numbers in, numbers out, so it can be tested. */

/** Fast Fourier transform in place, for lengths that are a power of two. */
export function fft(re, im, back) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1, step = (back ? 2 : -2) * Math.PI / len;
    const cos = new Float64Array(half), sin = new Float64Array(half);
    for (let k = 0; k < half; k++) { cos[k] = Math.cos(step * k); sin[k] = Math.sin(step * k); }
    for (let i = 0; i < n; i += len) for (let k = 0; k < half; k++) {
      const a = i + k, b = a + half, x = re[b] * cos[k] - im[b] * sin[k], y = re[b] * sin[k] + im[b] * cos[k];
      re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
    }
  }
  if (back) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

/** The stretch without what is in the middle of the stereo picture, where the singer nearly always stands.
    Bass and the very top stay, so the beat goes on. Both channels keep what is only on their side. */
/* Measured on the 5.1 sound of 12 films, where voice and music lie apart: at 1 the voice goes down by 15 dB and the music by 3, at 2 it's 36 and 5. */
const FIRM = 2;
export function withoutSinger(left, right, rate, low = 140, high = 11000) {
  const N = rate > 60000 ? 8192 : 4096, hop = N / 4, n = left.length;
  const win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const L = new Float32Array(n), R = new Float32Array(n), sum = new Float32Array(n);
  const re = new Float64Array(N), im = new Float64Array(N), soft = (f) => (f < low ? Math.max(0, (f - low * 0.7) / (low * 0.3)) : f > high ? Math.max(0, 1 - (f - high) / (high * 0.2)) : 1);
  for (let at = -N + hop; at < n; at += hop) {
    for (let i = 0; i < N; i++) { const p = at + i, w = win[i]; re[i] = p >= 0 && p < n ? left[p] * w : 0; im[i] = p >= 0 && p < n ? right[p] * w : 0; }
    fft(re, im);
    // Two real signals in one transform: take them apart, take the middle out of both, put them back.
    for (let k = 0; k <= N / 2; k++) {
      const m = (N - k) % N, f = (k * rate) / N, much = soft(f);
      const lr = (re[k] + re[m]) / 2, li = (im[k] - im[m]) / 2, rr = (im[k] + im[m]) / 2, ri = (re[m] - re[k]) / 2;
      const mid = Math.hypot(lr + rr, li + ri), side = Math.hypot(lr - rr, li - ri), c = mid > 1e-12 ? 0.5 * Math.min(1, FIRM * Math.max(0, 1 - side / mid)) * much : 0;
      const cr = c * (lr + rr), ci = c * (li + ri), a = lr - cr, b = li - ci, d = rr - cr, e = ri - ci;
      re[k] = a - e; im[k] = b + d;
      if (m !== k) { re[m] = a + e; im[m] = d - b; }
    }
    fft(re, im, true);
    for (let i = 0; i < N; i++) { const p = at + i; if (p < 0 || p >= n) continue; const w = win[i]; L[p] += re[i] * w; R[p] += im[i] * w; sum[p] += w * w; }
  }
  for (let i = 0; i < n; i++) { const s = Math.max(1e-3, sum[i]); L[i] /= s; R[i] /= s; }
  return [L, R];
}

/** How wide the stereo picture is: 0 is mono. Under 0.03 there's nothing beside the singer to keep. */
export function width(left, right) { let s = 0, m = 0; for (let i = 0; i < left.length; i += 7) { s += Math.abs(left[i] - right[i]); m += Math.abs(left[i] + right[i]); } return m ? s / m : 0; }

/** Where the same bit of sound comes again. `words` is [[from, to], …] in seconds; back comes one list per word: [{at, sure}], `at` the shift in seconds, `sure` up to 1.
    The beat of a song repeats all the time, so it isn't enough that a place sounds much the same. First: where could it be? Then: is it the same voice, piece by piece? */
export function* again(song, rate, words, least = 0.58) {
  const pad = Math.round(0.15 * rate), longest = Math.max(...words.map(([a, b]) => Math.round((b - a) * rate))) + 2 * pad;
  let size = 1; while (size < song.length + longest) size <<= 1;
  // Without the bass and the kick drum, which would drown out everything else.
  const re = new Float64Array(size), im = new Float64Array(size); re.set(song); fft(re, im);
  const from = Math.round((250 / rate) * size); for (let k = 0; k <= from; k++) { re[k] = im[k] = 0; if (k) re[size - k] = im[size - k] = 0; }
  const a2 = re.slice(), b2 = im.slice(); fft(a2, b2, true);
  const clear = new Float32Array(song.length); for (let i = 0; i < clear.length; i++) clear[i] = a2[i];
  const sums = new Float64Array(song.length + 1); for (let i = 0; i < song.length; i++) sums[i + 1] = sums[i] + clear[i] * clear[i];
  for (const [start, end] of words) {
    const a = Math.max(0, Math.round(start * rate) - pad), b = Math.min(song.length, Math.round(end * rate) + pad), len = b - a, own = sums[b] - sums[a];
    if (len < rate * 0.3 || own < 1e-9) { yield []; continue; }
    a2.fill(0); b2.fill(0); for (let i = 0; i < len; i++) a2[i] = clear[a + i];
    fft(a2, b2);
    for (let i = 0; i < size; i++) { const x = re[i] * a2[i] + im[i] * b2[i], y = im[i] * a2[i] - re[i] * b2[i]; a2[i] = x; b2[i] = y; }
    fft(a2, b2, true);
    const score = (i) => a2[i] / Math.sqrt(own * Math.max(own * 0.05, sums[i + len] - sums[i])), maybe = [];
    for (let i = 1; i + len < song.length; i++) { const s = score(i); if (s > 0.25 && Math.abs(i - a) > len * 0.5 && s >= score(i - 1) && s > score(i + 1)) maybe.push({ i, s }); }
    maybe.sort((p, q) => q.s - p.s);
    const tried = [], out = [];
    for (const m of maybe) {
      if (tried.length >= 60) break;
      if (tried.some((i) => Math.abs(i - m.i) < rate * 0.05)) continue;
      tried.push(m.i); const sure = alike(clear, a, m.i, len, rate);
      if (sure >= least && !out.some((o) => Math.abs(o.i - m.i) < len * 0.5)) out.push({ i: m.i, at: (m.i - a) / rate, sure });
    }
    yield out.sort((p, q) => p.at - q.at);
  }
}

/** How much of one stretch is in the other, in little pieces of time and pitch. Where the voice is the same, its pieces fit, whatever the band does around it. */
export function alike(x, a, b, len, rate) {
  const N = 256, hop = 64, lo = Math.ceil((300 * N) / rate), hi = Math.min(N / 2 - 1, Math.floor((2400 * N) / rate)), wide = 4;
  const X = [], Y = []; // (one complex transform holds both stretches)
  for (let t = 0; t + N <= len; t += hop) {
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N); re[i] = x[a + t + i] * w; im[i] = (x[b + t + i] || 0) * w; }
    fft(re, im); const p = [], q = [];
    for (let k = lo; k <= hi; k++) { const m = N - k; p.push((re[k] + re[m]) / 2, (im[k] - im[m]) / 2); q.push((im[k] + im[m]) / 2, (re[m] - re[k]) / 2); }
    X.push(p); Y.push(q);
  }
  let best = 0;
  for (let shift = -0.6; shift <= 0.61; shift += 0.15) {
    let fits = 0, all = 0;
    for (let t = 0; t < X.length; t++) for (let g = 0; g + wide * 2 <= X[t].length; g += wide * 2) {
      let ex = 0, ey = 0, c = 0, d = 0;
      for (let k = g; k < g + wide * 2; k += 2) {
        const w = (2 * Math.PI * (lo + k / 2) * shift) / N, cs = Math.cos(w), sn = Math.sin(w), xr = X[t][k] * cs - X[t][k + 1] * sn, xi = X[t][k] * sn + X[t][k + 1] * cs, yr = Y[t][k], yi = Y[t][k + 1];
        ex += xr * xr + xi * xi; ey += yr * yr + yi * yi; c += xr * yr + xi * yi; d += xr * yi - xi * yr;
      }
      const weight = Math.sqrt(ex); all += weight; if (c > 0 && c * c > 0.72 * ex * ey && ex < ey * 6 && ey < ex * 6) fits += weight;
    }
    best = Math.max(best, all ? fits / all : 0);
  }
  return best;
}
