// All sound is computed, no recordings. The engines are a simulated side-valve V8 and, for the roadster, a straight six: single exhaust pulses sent through
// a pipe and silencer, rendered at six speeds with and without load, then blended by revs and throttle.
// The co-driver uses the browser's speech voice.
(function () {
  const U = NR.U; let ctx, N = null; const A = NR.audio = { muted: false, voice: true, falls: 0, river: 0, train: 0, trainV: 0, inside: false, rain: 0, snow: 0 };
  const ENGINES = { // speeds rendered, firing order over the two banks, length of the pipe in seconds, its tones
    v8: { bands: [650, 1100, 1700, 2500, 3500, 4600], bank: [0, 1, 0, 1, 1, 0, 1, 0], pipe: .0172, tones: [92, 178, 410, 980, 2100], odd: 1, low: 600, span: 3900 },
    six: { bands: [850, 1500, 2400, 3400, 4600, 6000], bank: [0, 0, 0, 0, 0, 0], pipe: .0112, tones: [128, 262, 590, 1320, 2700], odd: .55, low: 800, span: 5200, gain: .55 } };
  const TAU = 2 * Math.PI;
  // Two-pole resonator
  const reso = (f, r, sr) => { const w = TAU * f / sr, a = 2 * r * Math.cos(w), b = -r * r, g = (1 - r * r) * Math.sin(w) + 1e-4; let p = 0, q = 0; return (x) => { const y = g * x + a * p + b * q; q = p; p = y; return y; }; };
  const norm = (d, v) => { let s = 0; for (const x of d) s += x * x; const k = v / Math.sqrt(s / d.length + 1e-12); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k * 1.2) / 1.2; return d; };

  function engine(E, rpm, load, sr, seed) { // one seamless loop of whole engine cycles
    const cyc = Math.round(sr * 120 / rpm), n = Math.max(6, Math.round(rpm / 60 * .8)), len = cyc * n, d = new Float32Array(len), r = U.rng(seed), noise = new Float32Array(len); for (let i = 0; i < len; i++) noise[i] = r() * 2 - 1;
    const bank = E.bank, Z = bank.length, cyl = bank.map(() => 1 + (r() * .32 - .16) * E.odd), src = new Float32Array(len), mech = new Float32Array(len), add = (a, i, v) => { a[((i % len) + len) % len] += v; };
    for (let c = 0; c < n; c++) for (let k = 0; k < Z; k++) { // each firing: a pressure pulse, rough with turbulence
      const miss = !load && r() < .16 ? 1.9 : 1, a = cyl[k] * (.9 + r() * .2) * miss * (bank[k] ? .74 : 1), t0 = Math.round((c + k / Z) * cyc + (bank[k] ? sr * .0032 : 0) + (r() - .5) * cyc * .004), w = cyc * (load ? .012 : .022), L = Math.round(w * 9);
      for (let i = 0; i < L; i++) { const x = i / w, e = x * Math.exp(1 - x); add(src, t0 + i, a * e * (1 + noise[(t0 + i + len) % len] * (load ? .55 : .25))); }
      for (const o of [.03, .07]) { const s = Math.round((c + (k + o * 8) / Z) * cyc), v = .5 + r() * .5; for (let i = 0; i < 90; i++) add(mech, s + i, v * noise[(s + i * 3 + len) % len] * Math.exp(-i / 16)); } // tappets
    }
    let mean = 0; for (const x of src) mean += x / len;
    const pipe = new Float32Array(Math.round(sr * E.pipe)), f = [.985, .982, .965, .92, .86].map((q, i) => reso(E.tones[i], q, sr)), m = [reso(2300, .90, sr), reso(4100, .86, sr)]; let pi = 0, lp = 0, l2 = 0, px = 0; const kL = 1 - Math.exp(-TAU * (load ? 5200 : 2000) / sr);
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < len; i++) { // extra passes settle the filters so the loop has no seam
      const back = pipe[pi]; lp += (back - lp) * .35; const x = src[i] - mean - lp * .52; pipe[pi] = x; pi = (pi + 1) % pipe.length;
      const hs = x - px; px = x; const y = x * .10 + f[0](x) * .42 + f[1](x) * .75 + (f[2](x) * (load ? 1.5 : .9) + f[3](x) * (load ? 2.0 : .8)) + f[4](hs) * (load ? 5 : 2) + hs * (load ? 1.6 : .7); l2 += (y - l2) * kL; if (pass === 2) d[i] = l2 + (m[0](mech[i]) * .5 + m[1](mech[i]) * .35) * 1.3 + noise[i] * .020 * (load ? 1 + rpm / 2500 : .5);
    } return norm(d, .3);
  }
  // Tyres on the road at 10 m/s; replayed faster or slower with the car
  function road(kind, sr, seed) {
    const len = sr * 3 | 0, d = new Float32Array(len), r = U.rng(seed), s = { sett: [.115, .012, .30, 105, 260], cobble: [.16, .035, .85, 74, 190], gravel: [.018, .012, .55, 210, 900], plank: [.27, .004, .20, 66, 145] }[kind], sp = s[0] / 10 * sr, src = new Float32Array(len), hi = new Float32Array(len);
    for (const off of [0, .31, .55, .83]) for (let t = off * sp; t < len; t += sp * (1 + (r() - .5) * 2 * s[1] / s[0])) { const a = 1 - s[2] * r(), i0 = t | 0, L = sr * .004 | 0; for (let i = 0; i < L; i++) src[(i0 + i) % len] += a * Math.sin(Math.PI * i / L) * (r() * .5 + .75); }
    const grit = kind === 'gravel' ? 900 : 120; for (let k = 0; k < grit * 3; k++) { const i0 = r() * len | 0, a = Math.pow(r(), 3), l = 6 + r() * 30; for (let i = 0; i < l * 5; i++) hi[(i0 + i) % len] += a * (r() * 2 - 1) * Math.exp(-i / l); }
    const f = [reso(s[3], .985, sr), reso(s[4], .97, sr), reso(s[4] * 2.7, .93, sr)], h = [reso(2700, .82, sr), reso(5200, .8, sr)], roar = reso(kind === 'gravel' ? 520 : 240, .9, sr), nz = new Float32Array(len); for (let i = 0; i < len; i++) nz[i] = r() * 2 - 1; let hp = 0;
    for (let p = 0; p < 2; p++) for (let i = 0; i < len; i++) { const x = src[i]; hp += (x - hp) * .002; const y = x - hp; const v = f[0](y) * .55 + f[1](y) * .9 + f[2](y) * 1.1 + roar(nz[i]) * .16 + (h[0](hi[i]) + h[1](hi[i]) * .6) * (kind === 'gravel' ? 1.5 : .45); if (p) d[i] = v; }
    return norm(d, .22);
  }

  // ---------- people: single voices, clapping, whistles ----------
  // A voice is made the way a throat makes it: puffs of air from the vocal cords, with small irregularities, sent through five resonances
  // that glide from sound to sound. [first to fifth resonance in Hz of a man who shouts, how much voice, how much breath, loudness]
  const SOUND = { a: [760, 1240, 2550, 3450, 4400, 1, .04, 1], e: [520, 1850, 2550, 3500, 4400, 1, .04, .9], i: [330, 2230, 2950, 3600, 4500, 1, .04, .75], o: [540, 900, 2450, 3400, 4300, 1, .04, .95], u: [370, 740, 2350, 3350, 4300, 1, .05, .8], l: [380, 1150, 2650, 3500, 4400, 1, .02, .5], g: [280, 1350, 2150, 3400, 4300, .7, .02, .10], r: [480, 1300, 1900, 3300, 4300, 1, .03, .7], h: [0, 0, 0, 0, 0, 0, .9, .28] }; // h takes the resonances of the sound after it
  const CALLS = [ // who shouts what: [size of the throat, pitch, sounds with their length]
    [1, 235, 'h.07 e.13 i.13'], [1.16, 390, 'h.06 e.12 i.14'], [1, 205, 'h.07 u.12 r.10 a.46'], [1.04, 250, 'h.06 u.11 r.09 a.55'], [1.30, 470, 'h.06 u.10 r.09 a.50'], [1.02, 215, 'e.10 l.07 a.17 g.06 u.22'], [1.17, 365, 'e.10 l.07 a.18 g.05 u.24'],
    [1.30, 510, 'h.05 e.10 i.18'], [1, 190, 'o.11 h.07 o.32'], [1.15, 345, 'i.05 a.36'], [.97, 225, 'i.05 a.30'], [1.27, 455, 'o.08 i.22']];
  function call([size, pitch, text], sr, seed) {
    const r = U.rng(seed), seq = text.split(' ').map(w => [SOUND[w[0]], +w.slice(1), w[0]]), dur = seq.reduce((a, s) => a + s[1], 0), n = (dur + .16) * sr | 0, d = new Float32Array(n), at = []; let q = 0; for (const [i, s] of seq.entries()) { const f = s[2] === 'h' ? [...(seq[i + 1] || s)[0].slice(0, 5), ...s[0].slice(5)] : s[0]; at.push([q, f, s[2]]); q += s[1]; }
    const cur = [...at[0][1]], A5 = [0, 0, 0, 0, 0], B = [0, 0, 0, 0, 0], C = [0, 0, 0, 0, 0], y1 = [0, 0, 0, 0, 0], y2 = [0, 0, 0, 0, 0], BW = [95, 110, 170, 260, 380]; let ph = 0, k = 0, shim = 1, jit = 1, wob = 0, wt = 0, last = 0, amp = 0, lp = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; while (k < at.length - 1 && t >= at[k + 1][0]) k++;
      if (i % 24 === 0) { const g = 1 - Math.exp(-24 / sr / (at[k][2] === 'g' || at[k][2] === 'h' ? .010 : .022)); for (let j = 0; j < 8; j++) cur[j] += (at[k][1][j] - cur[j]) * g; if (i % 1200 === 0) wt = (r() - .5) * .05; wob += (wt - wob) * .05;
        for (let j = 0; j < 5; j++) { const e = Math.exp(-Math.PI * BW[j] * (cur[5] < .4 ? 1.8 : 1) / sr); C[j] = -e * e; B[j] = 2 * e * Math.cos(TAU * Math.min(sr * .45, cur[j] * size) / sr); A5[j] = 1 - B[j] - C[j]; } }
      const u = t / dur, f0 = pitch * (.86 + .34 * U.smooth(0, .38, u) - .36 * U.smooth(.5, 1.1, u)) * (1 + wob) * jit; ph += f0 / sr; if (ph >= 1) { ph -= 1; jit = 1 + (r() - .5) * .022; shim = 1 + (r() - .5) * .12; }
      const o = ph / .52, flow = o < 1 ? (2 * o - 3 * o * o) * shim : 0, nz = r() * 2 - 1, trill = at[k][2] === 'r' ? .30 + .70 * Math.pow(Math.abs(Math.cos(Math.PI * 27 * (t - at[k][0]))), .7) : 1;
      let x = flow * cur[5] + nz * cur[6] * (o < 1 ? .55 : .22); lp += (x - lp) * .72; x = lp; for (let j = 0; j < 5; j++) { const y = A5[j] * x + B[j] * y1[j] + C[j] * y2[j]; y2[j] = y1[j]; y1[j] = y; x = y; }
      const env = Math.min(1, t / .025) * (1 - U.smooth(dur - .07, dur + .13, t)); amp += (cur[7] * trill - amp) * .012; const out = (x - last * .92) * env * amp; last = x; d[i] = out; }
    return norm(d, .2);
  }
  // One person clapping for three seconds: each clap a short burst that rings in the hollow of the hands, never quite in time
  function clap(sr, seed) {
    const r = U.rng(seed), n = sr * 3 | 0, d = new Float32Array(n), f = 850 + r() * 900, rate = 3.1 + r() * 1.5, a = reso(f, .955, sr), b = reso(f * (1.9 + r() * .5), .93, sr), c = reso(5200, .7, sr); let t = r() * .2, i0 = 0;
    while (t < 2.9) { const i1 = t * sr | 0, v = .7 + r() * .3, m = sr * (.0022 + r() * .0016), off = sr * (.004 + r() * .005) | 0; for (let i = 0; i < sr * .05 && i1 + i < n; i++) { const e = Math.exp(-i / m) + (i > off ? .5 * Math.exp(-(i - off) / m) : 0) + .035 * Math.exp(-i / (sr * .013)); d[i1 + i] += (r() * 2 - 1) * e * v; } t += (1 + (r() - .5) * .16) / rate; }
    for (let i = 0; i < n; i++) { const x = d[i]; d[i] = a(x) * 1.0 + b(x) * .9 + c(x) * .5 + x * .18; } let top = 0; for (const x of d) top = Math.max(top, Math.abs(x)); for (let i = 0; i < n; i++) d[i] *= .8 / top; return d;
  }
  // A whistle through the fingers: up, and down again
  function whistle(sr, seed) { const r = U.rng(seed), n = sr * .75 | 0, d = new Float32Array(n), k = .92 + r() * .2; let p = 0; for (let i = 0; i < n; i++) { const t = i / sr, gap = t > .27 && t < .34, u = t < .3 ? t / .3 : (t - .3) / .42, f = k * (t < .3 ? U.lerp(1500, 2900, U.smooth(0, 1, u)) : u < .35 ? U.lerp(1700, 2550, U.smooth(0, .35, u)) : U.lerp(2550, 1350, U.smooth(.35, 1, u))); p += f / sr; const e = Math.min(1, t / .03) * (gap ? .05 : 1) * U.smooth(.74, .62, t); d[i] = e * (Math.sin(TAU * p) + .06 * Math.sin(2 * TAU * p) + (r() * 2 - 1) * .05); } for (let i = 1; i < n; i++) d[i] = d[i - 1] * .25 + d[i] * .75; return norm(d, .2); }
  const FOLK = [...CALLS.map((c, i) => ['call', (sr) => call(c, sr, 300 + i)]), ...Array.from({ length: 7 }, (_, i) => ['clap', (sr) => clap(sr, 500 + i)]), ['pipe', (sr) => whistle(sr, 9)], ['pipe', (sr) => whistle(sr, 10)]];

  // ---------- sounds of the town, each from its own place ----------
  // A bell: partials a little out of tune with each other, the high ones gone first
  function bell(sr, f) { const n = sr * 6 | 0, d = new Float32Array(n), r = U.rng(f | 0); for (const [k, g, l] of [[.5, .5, 5], [1, 1, 3.4], [1.19, .75, 2.6], [1.5, .4, 2], [2, .85, 1.9], [2.52, .3, 1.1], [3.01, .32, .8], [4.17, .22, .45], [5.43, .14, .28]]) for (const e of [1, 1.0016 + r() * .002]) { const w = TAU * f * k * e / sr, a = r() * 6; for (let i = 0; i < n; i++) d[i] += g * Math.sin(w * i + a) * Math.exp(-i / sr / l * 2.2) * Math.min(1, i / 60); } for (let i = 0; i < n; i++) d[i] *= U.smooth(n, n * .8, i); return norm(d, .2); }
  // The smith: one full blow on hot iron, then two light ones on the anvil, four times
  function anvil(sr) { const n = sr * 4.4 | 0, d = new Float32Array(n), r = U.rng(61), hit = (t, v, dull) => { const i0 = t * sr | 0; for (const [f, g, l] of [[1370, .5, .20], [2890, 1, .28], [4310, .7, .20], [6120, .4, .12], [210, dull * 2.5, .03]]) { const w = TAU * f * (1 + (r() - .5) * .006) / sr; for (let i = 0; i < sr * .9 && i0 + i < n; i++) d[i0 + i] += v * g * (f > 300 ? 1 - dull * .8 : 1) * Math.sin(w * i) * Math.exp(-i / sr / l); } }; for (let k = 0; k < 4; k++) { const t = .05 + k * 1.02 + r() * .05; hit(t, 1, 1); hit(t + .42, .5, .15); hit(t + .60, .3, .1); } return norm(d, .14); }
  // Hens: short clucks, and now and then a long drawn one
  function hen(sr, seed) { const r = U.rng(seed), n = sr * 2.6 | 0, d = new Float32Array(n); let t = .05; while (t < 2.1) { const long = r() < .16, L = long ? .34 : .055 + r() * .03, f0 = 430 + r() * 130, a = reso(1050 + r() * 250, .95, sr), b = reso(2500 + r() * 300, .93, sr), i0 = t * sr | 0; let p = 0; for (let i = 0; i < L * sr * 1.3 && i0 + i < n; i++) { const u = i / sr / L; p += f0 * (long ? 1 + .55 * U.smooth(0, .8, u) : 1.25 - .5 * u) * (1 + (r() - .5) * .10) / sr; const x = ((p % 1) < .3 ? 1 : -.4) * Math.min(1, u * 9) * U.smooth(1.25, .5, u) + (r() - .5) * .25 * U.smooth(1.2, .2, u); d[i0 + i] += (a(x) + b(x) * .7) * (.5 + r() * .02) * (long ? 1.2 : 1); } t += L + .10 + r() * r() * .75; } return norm(d, .12); }
  // Market: crates set down, a tin lid, a barrow over the stones. No voices
  function trade(sr, seed) { const r = U.rng(seed), n = sr * 3 | 0, d = new Float32Array(n); for (let k = 0; k < 6; k++) { const i0 = r() * (n - sr * .5) | 0, tin = r() < .25, v = .4 + r() * .6, a = reso(tin ? 1900 + r() * 900 : 170 + r() * 160, tin ? .9985 : .985, sr), b = reso(tin ? 3700 : 520 + r() * 300, tin ? .997 : .96, sr); for (let i = 0; i < sr * .45; i++) { const x = (r() * 2 - 1) * Math.exp(-i / (sr * .004)); d[i0 + i] += v * (a(x) + b(x) * .6) * (tin ? .3 : 1); } } return norm(d, .12); }
  FOLK.push(['bellS', (sr) => bell(sr, 292)], ['bellL', (sr) => bell(sr, 196)], ['anvil', anvil], ...[1, 2, 3].map(i => ['hen', (sr) => hen(sr, 70 + i)]), ...[1, 2].map(i => ['trade', (sr) => trade(sr, 80 + i)]));
  // [sound, x, y on the plan, how far it carries in m, loudness, strokes, seconds between strokes, seconds of rest]. The churches are where the plan has them; the smithy stands on Sepa (Smith) street; hens and the rest are guesses
  const PLACES = [['bellL', 2529, 2216, 420, .34, 6, 2.3, 55], ['bellS', 2569, 2223, 420, .30, 5, 1.7, 80], ['bellS', 2568, 2681, 420, .30, 5, 1.9, 60], ['bellL', 2312, 2657, 420, .32, 6, 2.4, 70], ['anvil', 2541, 2030, 130, .42, 1, 0, 5], ['trade', 2350, 2372, 130, .55, 1, 0, 1], ['trade', 2385, 2372, 110, .5, 1, 0, 2], ['hen', 2372, 2374, 80, .4, 1, 0, 4],
    ...[[2524, 2660], [2436, 2690], [2360, 2700], [2310, 2690], [2516, 2745], [2545, 2790], [2440, 2600], [2410, 2540], [2700, 2356], [2780, 2352], [2424, 2790]].map(([x, y]) => ['hen', x, y, 75, .45, 1, 0, 3 + (x % 5)])].map((p, i) => ({ k: p[0], at: NR.toWorld([p[1], p[2]]), far: p[3], g: p[4], n: p[5], gap: p[6], rest: p[7], next: 2 + (i * 7 % 11), left: p[5] }));

  // Build the whole sound chain in a context. Also used off-line by NR.audio.render() for checking.
  function build(c) {
    const sr = c.sampleRate, n = { c }, G = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, F = (type, f, q, to) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
    const buf = (d) => { const b = c.createBuffer(1, d.length, sr); b.copyToChannel(d, 0); return b; }, loop = (b, to, at = 0) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(to); s.start(at); return s; };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 6; lim.attack.value = .004; lim.release.value = .18; n.master = G(A.muted ? 0 : .62, c.destination); n.gate = G(1, n.master); lim.connect(n.gate); // the gate shuts everything, echoes included, when the game is paused
    n.bus = G(1, lim); const sh = F('highshelf', 900, .7, n.bus), mid = F('peaking', 620, .6, sh); sh.gain.value = 11; mid.gain.value = 7; n.cabin = F('lowpass', 16000, .5, mid);
    // Sound thrown back by the house fronts
    const L = sr * 1.1 | 0, ir = c.createBuffer(2, L, sr), r = U.rng(9); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < L; i++) { const t = i / sr, e = Math.exp(-t * 6.5) * (t < .018 ? 0 : 1); lp += ((r() * 2 - 1) - lp) * U.lerp(.6, .12, Math.min(1, t * 1.6)); d[i] = lp * e * .5; } for (const t of [.021, .034, .047, .071, .096]) d[(t + k * .004) * sr | 0] += .55 - t * 3; }
    const cv = c.createConvolver(); cv.buffer = ir; n.wet = G(.25, lim); cv.connect(n.wet); n.send = G(1, cv);
    const white = new Float32Array(sr * 2 | 0); for (let i = 0; i < white.length; i++) white[i] = r() * 2 - 1; n.white = buf(white);
    // Engine
    n.kit = { G, F, buf, loop, sr, reso, norm }; n.eng = G(0, n.cabin); n.eng.connect(n.send); const hp = F('highpass', 48, .6, n.eng); n.tone = F('lowpass', 3000, .4, hp); n.eb = {}; // rendered when the car is first used
    n.addEngine = (id) => n.eb[id] = ENGINES[id].bands.map((b, i) => [0, 1].map(k => { const g = G(0, n.tone); return { g, s: loop(buf(engine(ENGINES[id], b, k, sr, 40 + i * 2 + k)), g, c.currentTime + .02) }; }));
    n.air = G(0, n.cabin); n.airF = F('bandpass', 420, 1.1, n.air); loop(n.white, n.airF); // carburettor intake
    n.whine = G(0, n.cabin); n.w1 = c.createOscillator(); n.w2 = c.createOscillator(); n.w1.type = n.w2.type = 'triangle'; const wg = G(.4, n.whine); n.w1.connect(n.whine); n.w2.connect(wg); n.w1.start(); n.w2.start(); // straight-cut gears and axle
    // Road, sliding, wind, people
    n.road = {}; ['sett', 'cobble', 'gravel', 'plank'].forEach((k, i) => { const g = G(0, n.cabin), s = loop(buf(road(k, sr, 70 + i)), g); g.connect(G(.25, n.send)); n.road[k] = { g, s }; });
    n.scr = G(0, n.cabin); n.scr.connect(n.send); n.s1 = F('bandpass', 760, 4.5, n.scr); n.s2 = F('bandpass', 1350, 7, G(.5, n.scr)); n.s0 = F('bandpass', 300, 1, G(.8, n.scr)); const wob = G(1, n.s1); wob.connect(n.s2); wob.connect(n.s0); loop(n.white, wob); const lf = c.createOscillator(), lg = G(.35, wob.gain); lf.frequency.value = 23; lf.connect(lg); lf.start();
    n.dig = G(0, n.cabin); n.digF = F('bandpass', 900, .8, n.dig); loop(n.white, n.digF);
    n.wind = G(0, n.bus); n.windF = F('bandpass', 380, .6, n.wind); loop(n.white, n.windF);
    n.folk = G(0, n.bus); n.folk.connect(G(.55, n.send)); n.made = {}; n.buf = buf; // spectators and the sounds of the town
    // Rain: a hiss with single drops in it, and water thrown up by the tyres
    { const l = sr * 3 | 0, d = new Float32Array(l), a = reso(3100, .72, sr), b = reso(1250, .9, sr); let y = 0; for (let i = 0; i < l; i++) { const q = r() * 2 - 1; y += (q - y) * .25; d[i] = (q - y) * .10 + a(q) * .05; } for (let k = 0; k < 900; k++) { const i0 = r() * l | 0, v = r() ** 3 * .8, f = 900 + r() * 2600, m = 90 + r() * 160; for (let i = 0; i < m * 5; i++) d[(i0 + i) % l] += v * Math.sin(TAU * f * i / sr * (1 + i / m * .08)) * Math.exp(-i / m) * .5; } for (let i = 0; i < l; i++) d[i] += b(d[i]) * .25; n.rain = G(0, n.bus); loop(buf(norm(d, .2)), n.rain); }
    n.splash = G(0, n.cabin); n.spF = F('bandpass', 2600, .45, n.splash); loop(n.white, n.spF, .7); n.drum = G(0, n.bus); loop(n.white, F('bandpass', 520, .7, n.drum), .9); // spray under the car; rain on the roof
    n.crisp = G(0, n.cabin); loop(n.white, F('bandpass', 1500, 1.4, n.crisp), .4); // snow packed under the wheels
    n.lap = G(0, n.bus); { const l = sr * 5 | 0, d = new Float32Array(l), a = reso(420, .96, sr), b = reso(900, .95, sr); let y = 0; for (let i = 0; i < l; i++) { const t = i / l * TAU, e = .35 + .4 * Math.max(0, Math.sin(t * 4 + Math.sin(t) * 1.3)) + .35 * Math.max(0, Math.sin(t * 7 + 2)); y += ((r() * 2 - 1) - y) * .2; d[i] = (a(y) + b(y) * .7) * e * e; } loop(buf(norm(d, .16)), n.lap); } // small waves against stones
    // The waterfall, and the beat of a steam engine: four puffs to a turn of the wheels
    n.fall = G(0, n.bus); loop(n.white, F('lowpass', 750, .4, n.fall)); loop(n.white, F('bandpass', 2600, .5, G(.22, n.fall)), .3);
    { const l = sr * 1.2 | 0, d = new Float32Array(l), a = reso(210, .93, sr), b = reso(640, .88, sr); let y = 0; for (let i = 0; i < l; i++) { const q = i / l * 4, f = q % 1, e = Math.min(1, f * 14) * Math.exp(-f * 5.5) * (q < 1 ? 1.15 : .95), x = (r() * 2 - 1) * e; y += (x - y) * .3; d[i] = a(x) * .8 + b(x) * .9 + y * .6; } n.chuff = G(0, n.bus); n.chuff.connect(n.send); n.chS = loop(buf(norm(d, .25)), n.chuff); }
    return n;
  }
  function drive(n, car, on, t) {
    if (t === n.heard) return; n.heard = t; // once per moment, or changes pile up while the audio clock stands still
    const set = (p, v, k = .04) => p.setTargetAtTime(v, t, k), v = car.speed, id0 = NR.CAR.engine || 'v8', E = ENGINES[id0], BANDS = E.bands, rpm = U.clamp(car.rpm, 450, E.low + E.span + 500), ld = U.clamp(car.load || 0, 0, 1), rn = (rpm - E.low) / E.span; if (!n.eb[id0]) n.addEngine(id0); for (const k in n.eb) if (k !== id0) n.eb[k].forEach(b => b.forEach(q => set(q.g.gain, 0)));
    let i = 0; while (i < BANDS.length - 2 && rpm > BANDS[i + 1]) i++; const f = U.clamp((rpm - BANDS[i]) / (BANDS[i + 1] - BANDS[i]), 0, 1);
    n.eb[id0].forEach((b, j) => { const w = j === i ? Math.cos(f * Math.PI / 2) : j === i + 1 ? Math.sin(f * Math.PI / 2) : 0; b.forEach((q, k) => { set(q.g.gain, w * Math.sqrt(k ? ld : 1 - ld), .03); set(q.s.playbackRate, rpm / BANDS[j], .02); }); });
    set(n.eng.gain, on && !car.quiet ? (.40 + .26 * ld + .12 * rn) * (E.gain || 1) : 0, .05); set(n.tone.frequency, 1700 + 3000 * rn + 5000 * ld, .05); set(n.air.gain, on ? ld * (.05 + .16 * rn) : 0, .05); set(n.airF.frequency, 260 + rpm * .14, .05);
    const wh = Math.abs(car.wheels ? (car.wheels[2].w + car.wheels[3].w) / 2 : v / NR.CAR.R); set(n.w1.frequency, 20 + wh * 9 * NR.CAR.final / TAU * 1, .02); set(n.w2.frequency, 20 + rpm / 60 * 17, .02); set(n.whine.gain, on ? (car.gear < NR.CAR.gears.length ? .020 : .007) * Math.min(1, wh / 20) * (.5 + ld * .5) : 0);
    const SF = car.surf ? car.surf.id : 'cobble', [id, loud, fast] = NR.PV.SOUND[SF] || [SF, 1, 1], soft = car.surf ? car.surf.soft : 0, lv = on && !car.air ? Math.min(1, Math.pow(v / 24, 1.15)) : 0; for (const k in n.road) { set(n.road[k].g.gain, k === id ? lv * loud * (k === 'sett' ? .75 : 1) * (1 + (car.jolt || 0) * .25) : 0, .07); set(n.road[k].s.playbackRate, U.clamp(v / 10 * (k === id ? fast : 1), .2, 3), .05); }
    const sl = on ? car.slip : 0; set(n.scr.gain, sl * (1 - soft) * .55, .04); set(n.s1.frequency, 620 + v * 9 + sl * 120, .08); set(n.dig.gain, sl * soft * .4, .04); set(n.digF.frequency, 600 + v * 22, .1);
    set(n.wind.gain, on ? Math.min(.35, v * v * .00030) : 0, .1); set(n.windF.frequency, 240 + v * 16, .1); set(n.folk.gain, on ? (A.inside ? .9 : 1.7) : 0, .1); set(n.gate.gain, on ? (performance.now() < A.talk ? .38 : 1) : 0, .05);
    set(n.lap.gain, on ? A.river * .5 : 0, .3); set(n.fall.gain, on ? A.falls * .62 : 0, .2); set(n.chuff.gain, on && A.trainV > .3 ? A.train * .8 : 0, .1); set(n.chS.playbackRate, U.clamp(A.trainV / 3.77 * 1.2, .15, 4), .1);
    const go = on && !car.air ? Math.min(1, Math.pow(v / 22, 1.4)) : 0; set(n.rain.gain, on ? A.rain * (A.inside ? .16 : .30) : 0, .2); set(n.drum.gain, on && A.inside ? A.rain * .10 : 0, .2); set(n.splash.gain, go * A.rain * .20, .06); set(n.spF.frequency, 1500 + v * 85, .1); set(n.crisp.gain, go * A.snow * .20, .06); // snow swallows sound: duller road, hardly any echo
    if (A.snow) { for (const k in n.road) set(n.road[k].g.gain, k === id ? lv * .28 : 0, .07); set(n.scr.gain, sl * .10, .04); set(n.dig.gain, sl * .30, .04); }
    set(n.cabin.frequency, A.inside ? 2600 : A.snow ? 5200 : 16000, .1); set(n.wet.gain, A.snow ? .05 : car.surf && car.surf.id === 'plank' ? .06 : .24, .3);
  }
  const burst = (n, t, { f = 300, q = .8, type = 'lowpass', g = .5, l = .25, r = 1 }) => { const c = n.c, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = n.white; s.playbackRate.value = r; b.type = type; b.frequency.value = f; b.Q.value = q; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + l); s.connect(b); b.connect(a); a.connect(n.bus); a.connect(n.send); s.start(t, Math.random()); s.stop(t + l); };
  const ring = (n, t, f, g, l) => { const c = n.c, o = c.createOscillator(), a = c.createGain(); o.frequency.setValueAtTime(f * 1.25, t); o.frequency.exponentialRampToValueAtTime(f, t + .04); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + l); o.connect(a); a.connect(n.bus); a.connect(n.send); o.start(t); o.stop(t + l); };
  // Body panels, bumper and frame each ring at their own pitch
  const crash = (n, t, v) => { burst(n, t, { f: 260 + v * 900, g: .5 + v, l: .16 + v * .16 }); ring(n, t, 68, .5 * v + .15, .22); for (const [f, l] of [[212, .22], [347, .3], [561, .2], [913, .34], [1487, .16]]) ring(n, t + Math.random() * .012, f * (.94 + Math.random() * .12), .10 * v, l * (.6 + v)); if (v > .45) for (let i = 0; i < 5; i++) burst(n, t + .05 + Math.random() * .35, { f: 2500 + Math.random() * 3000, q: 9, type: 'bandpass', g: .22 * v, l: .05 }); };
  const bump = (n, t, v) => { ring(n, t, 52, .55 * v, .16); burst(n, t, { f: 170 + v * 160, g: .55 * v, l: .15 }); burst(n, t + .02, { f: 1700, q: 5, type: 'bandpass', g: .10 * v, l: .07 }); };
  const shift = (n, t) => { burst(n, t + .02, { f: 520, q: 3, type: 'bandpass', g: .30, l: .05 }); burst(n, t + .15, { f: 900, q: 4, type: 'bandpass', g: .34, l: .06 }); ring(n, t + .15, 118, .14, .07); };

  // The people's sounds are worked out one by one after the game has started, so that loading does not wait for them
  const make = (n, i) => { const [k, f] = FOLK[i]; (n.made[k] = n.made[k] || []).push(n.buf(f(n.c.sampleRate))); };
  // Play one of them from a place: g loudness, pan -1 left to 1 right; swell: seconds until the car is nearest
  const play = (n, b, t, { g = 1, pan = 0, rate = 1, swell = 0, long = 9 } = {}) => { const c = n.c, s = c.createBufferSource(), a = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate; const e = Math.min(long, b.duration / rate); p.pan.setValueAtTime(U.clamp(pan, -.9, .9), t); a.gain.setValueAtTime(swell ? g * .35 : g, t); if (swell) a.gain.linearRampToValueAtTime(g, t + Math.min(swell, e * .6)); a.gain.setValueAtTime(g, t + e * .7); a.gain.linearRampToValueAtTime(0, t + e); s.connect(a); a.connect(p); p.connect(n.folk); s.start(t); s.stop(t + e); };
  // Everybody within earshot reacts once as the car comes past: most clap, some shout, a few whistle. people: [x, z, ...]
  const busy = { clap: 0, call: 0, pipe: 0 }, MAX = { clap: 11, call: 3, pipe: 1 }; let done = new WeakSet();
  const react = (n, t, kind, o) => { const l = n.made[kind]; if (!l || busy[kind] >= MAX[kind]) return; busy[kind]++; const b = l[Math.random() * l.length | 0]; play(n, b, t, o); setTimeout(() => busy[kind]--, Math.min(o.long || 9, b.duration) * 1000 + (kind === 'call' ? 500 : 0)); };
  A.reset = () => { done = new WeakSet(); };
  A.pass = (people, car, ear) => { if (!ctx) return; const t = ctx.currentTime, v = Math.max(4, car.speed); for (const p of people) { const dx = p[0] - car.x, dz = p[1] - car.z, d2 = dx * dx + dz * dz; if (d2 > 900 || done.has(p)) continue; const d = Math.sqrt(d2), ahead = dx * Math.cos(car.h) + dz * Math.sin(car.h); if (ahead < 0 && d > 8 || d > 8 + v * .8) continue; done.add(p); const q = Math.random(), side = Math.sqrt(Math.max(0, d2 - ahead * ahead)), g = 6 / (6 + side), o = { pan: (dx * -Math.sin(ear) + dz * Math.cos(ear)) / (d + 3), swell: Math.max(.05, ahead / v) }, when = t + .03 + Math.random() * .35;
      if (q < .62) react(N, when, 'clap', { ...o, g: g * .26, rate: .93 + Math.random() * .16, long: 1.2 + Math.random() * 1.8 }); else if (q < .80) react(N, when, 'call', { ...o, swell: 0, g: g * .42, rate: .95 + Math.random() * .10 }); else if (q < .825) react(N, when, 'pipe', { ...o, swell: 0, g: g * .16, rate: .95 + Math.random() * .12 }); } };
  // Town sounds: called with every frame, looks round five times a second
  let clock = 0, wait = 0; A.places = PLACES; A.town = (dt, x, z, ear) => { clock += dt; wait -= dt; if (wait > 0) return; wait = .2; const R = A.bank = A.bank || NR.RIVER.map(NR.toWorld), w = U.inside(x, z, R) ? 0 : U.polyDist(x, z, R); A.river = U.smooth(70, 8, w);
    for (const p of PLACES) { if (clock < p.next) continue; const dx = p.at[0] - x, dz = p.at[1] - z, d = Math.hypot(dx, dz); if (d > p.far) { p.next = clock + 1; continue; } if (--p.left <= 0) { p.left = p.n; p.next = clock + p.rest * (.7 + Math.random() * .8) + 2; } else p.next = clock + p.gap; const l = ctx && N.made[p.k]; if (!l || NR.wx.id === 'night' && !p.k.startsWith('bell')) continue; // at night only the bells
      play(N, l[Math.random() * l.length | 0], ctx.currentTime + .02, { g: p.g * Math.min(1, 14 / (14 + d * .6)) * U.smooth(p.far, p.far * .7, d), pan: (dx * -Math.sin(ear) + dz * Math.cos(ear)) / (d + 6), rate: p.k.startsWith('bell') ? 1 : .94 + Math.random() * .12 }); } };
  A.cheer = (g = 1) => { if (!ctx || !N.made.call) return; const t = ctx.currentTime; cheer(N, t, g); }; // at the finish
  const cheer = (n, t, g, rnd = Math.random) => { const C = n.made.call, L = n.made.clap || []; for (const i of [2, 3, 4, 2, 9, 3, 6, 4, 5]) if (C[i]) play(n, C[i], t + .1 + rnd() * .8, { g: g * (.16 + rnd() * .14), pan: rnd() * 1.6 - .8, rate: .92 + rnd() * .16 }); for (let i = 0; i < 12 && L.length; i++) play(n, L[i % L.length], t + rnd() * .7, { g: g * (.10 + rnd() * .12), pan: rnd() * 1.6 - .8, rate: .9 + rnd() * .2, long: 2 + rnd() }); };
  A.sample = (kind, i = 0, sr = 44100) => FOLK.filter(f => f[0] === kind)[i][1](sr); // for checking

  A.prepare = () => { const AC = window.AudioContext || window.webkitAudioContext; if (ctx || !AC) return; ctx = new AC(); N = build(ctx); let i = 0; const next = () => { make(N, i); if (++i < FOLK.length) setTimeout(next, 60); }; setTimeout(next, 1200); }; // silent until the first key or click
  A.start = () => { A.prepare(); if (ctx) ctx.resume(); };
  A.update = (car, on) => { if (!ctx) return; drive(N, car, on, ctx.currentTime); if (car.shifted) { car.shifted = 0; if (on) shift(N, ctx.currentTime); } };
  A.hold = () => { if (ctx) N.gate.gain.setTargetAtTime(0, ctx.currentTime, .05); if (window.speechSynthesis) speechSynthesis.cancel(); }; // at once, without waiting for a frame; the next running frame opens it again
  A.beep = (f, l = .15) => { if (!ctx) return; const t = ctx.currentTime; for (const [k, g] of [[1, .25], [2.01, .06], [3.02, .03]]) { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = f * k; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .005); a.gain.exponentialRampToValueAtTime(.001, t + l); o.connect(a); a.connect(N.master); o.start(t); o.stop(t + l); } };
  A.crash = (v) => { if (ctx) crash(N, ctx.currentTime, v); }; A.bump = (v) => { if (ctx) bump(N, ctx.currentTime, v); };
  A.whistle = (g) => { if (!ctx || g < .02) return; const t = ctx.currentTime; for (const [a, l] of [[0, .9], [1.15, .35]]) for (const [f, v] of [[587, 1], [740, .8], [880, .6]]) { const o = ctx.createOscillator(), q = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * .94, t + a); o.frequency.linearRampToValueAtTime(f, t + a + .12); q.gain.setValueAtTime(0, t + a); q.gain.linearRampToValueAtTime(.10 * v * g, t + a + .09); q.gain.setValueAtTime(.10 * v * g, t + a + l); q.gain.linearRampToValueAtTime(0, t + a + l + .15); o.connect(q); q.connect(N.bus); q.connect(N.send); o.start(t + a); o.stop(t + a + l + .2); } };
  A.toll = (f, g = 1) => { if (!ctx) return; const t = ctx.currentTime; for (const [k, v, l] of [[.5, .5, 7], [1, .8, 5], [1.19, .55, 3.6], [1.5, .3, 2.6], [2, .6, 2.2], [2.74, .25, 1.2], [4.1, .12, .6]]) { const o = ctx.createOscillator(), q = ctx.createGain(); o.frequency.value = f * k; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(.07 * v * g, t + .012); q.gain.exponentialRampToValueAtTime(.0001, t + l); o.connect(q); q.connect(N.bus); q.connect(N.send); o.start(t); o.stop(t + l); } }; // a church bell, for the tour
  A.mute = () => { A.muted = !A.muted; if (N) N.master.gain.value = A.muted ? 0 : .62; return A.muted; };
  // The co-driver speaks with the browser's own voices. Estonian is only read by an Estonian voice; without one the notes on screen have to do.
  const estonian = () => { if (!window.speechSynthesis) return null; const l = speechSynthesis.getVoices().filter(v => /^et\b/i.test(v.lang)); return l.find(v => v.localService) || l[0]; }; estonian(); // the first question makes the browser look for its voices
  A.canSay = () => !!window.speechSynthesis && (NR.lang !== 'et' || !!estonian());
  // Speech is already as loud as a browser allows, so in Estonian the game steps back while the co-driver speaks
  let talker = null; A.talk = 0;
  A.say = (t) => { if (!A.voice || A.muted || !A.canSay()) return; if (speechSynthesis.pending) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; if (NR.lang === 'et') { const v = estonian(); u.voice = v; u.lang = v.lang; talker = u; u.onstart = () => { if (talker === u) A.talk = performance.now() + 7000; }; u.onend = u.onerror = () => { if (talker === u) A.talk = 0; }; } u.rate = NR.lang === 'et' ? 1.05 : 1.35; speechSynthesis.speak(u); };
  // Off-line rendering of a constant driving state, to measure level and spectrum without listening
  A.render = async (car, sec = 1.5, ev) => { const c = new OfflineAudioContext(1, 44100 * sec, 44100), n = build(c); drive(n, car, true, 0); if (ev === 'cheer') { FOLK.forEach((_, i) => make(n, i)); cheer(n, .1, 1, U.rng(4)); } else if (ev === 'pause') drive(n, car, false, .8); else if (ev) ({ crash, bump, shift })[ev](n, .8, 1); return (await c.startRendering()).getChannelData(0); };
})();
