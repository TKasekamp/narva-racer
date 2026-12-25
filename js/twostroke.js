// Engine sound of the DKW: a two-stroke twin, computed like the V8 in audio.js. Two firings to every turn of the crank, a short hard
// crack as the exhaust port opens, a thin silencer, and at light throttle a few weak charges. At low revs the silencer smears the pulses into a purr: single pops were tiring to hear.
(function () {
  const BANDS = [750, 1200, 1800, 2600, 3500, 4400], TAU = 2 * Math.PI;
  function engine(rpm, load, k, seed) { // one seamless loop
    const { sr, reso, norm } = k, rev = Math.round(sr * 60 / rpm), n = Math.max(24, Math.round(rpm / 60 * 1.1)), len = rev * n, r = NR.U.rng(seed), add = (a, i, v) => { a[((i % len) + len) % len] += v; }, calm = NR.U.clamp((2600 - rpm) / 1400, 0, 1), src = new Float32Array(len), mech = new Float32Array(len), noise = new Float32Array(len), d = new Float32Array(len); for (let i = 0; i < len; i++) noise[i] = r() * 2 - 1;
    let rich = 0; for (let c = 0; c < n; c++) for (const cyl of [0, 1]) {
      const lit = load || r() < .93 + rich * .07, a = (lit ? 1 : .6) * (cyl ? .96 : 1) * (.94 + r() * .12) * (load ? 1 : 1 + rich * .35); rich = lit ? 0 : Math.min(1, rich + .5); // a missed charge makes the next one stronger
      const t0 = Math.round((c + cyl / 2) * rev + (r() - .5) * rev * (load ? .006 : .02)), w = sr * (load ? .00032 : .00050) * (1 + calm * 1.6), L = Math.round(w * 11); for (let i = 0; i < L; i++) { const x = i / w; add(src, t0 + i, a * x * Math.exp(1 - x) * (1 + noise[(t0 + i + len) % len] * .4)); }
      const s = Math.round((c + cyl / 2 + .42) * rev); for (let i = 0; i < 70; i++) add(mech, s + i, noise[(s + i * 3 + len) % len] * Math.exp(-i / 11) * (.6 + r() * .4)); // piston slap and ports
    }
    let mean = 0; for (const x of src) mean += x / len;
    const pipe = new Float32Array(Math.round(sr * .0098)), f = [reso(138, .984, sr), reso(330, .976, sr), reso(760, .955, sr), reso(1650, .92, sr), reso(3100, .87, sr)], m = [reso(2700, .9, sr), reso(5200, .84, sr)]; let pi = 0, lp = 0, px = 0, out = 0; const kL = 1 - Math.exp(-TAU * (load ? 6800 : 3000) / sr);
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < len; i++) {
      const back = pipe[pi]; lp += (back - lp) * .45; const x = src[i] - mean - lp * .58; pipe[pi] = x; pi = (pi + 1) % pipe.length; const h = x - px; px = x;
      const y = f[0](x) * .40 + f[1](x) * .85 + f[2](x) * (load ? 1.6 : 1.1) + f[3](x) * (load ? 1.5 : .8) + f[4](h) * (load ? 3 : 1.4) + h * .7; out += (y - out) * kL; if (pass === 2) d[i] = out + (m[0](mech[i]) + m[1](mech[i]) * .6) * .5 + noise[i] * .015;
    }
    if (calm) { const wet = new Float32Array(len); for (const [ms, g] of [[13.7, .80], [19.3, .76], [27.1, .72], [36.7, .68]]) { const z = new Float32Array(Math.round(sr * ms / 1000)); let p = 0, q = 0; for (let pass = 0; pass < 4; pass++) for (let i = 0; i < len; i++) { q += (z[p] - q) * .35; const x = d[i] + q * g; z[p] = x; p = (p + 1) % z.length; if (pass === 3) wet[i] += q; } } norm(wet, .3); norm(d, .3); for (let i = 0; i < len; i++) d[i] = d[i] * (1 - calm * .72) + wet[i] * calm * .9; }
    return norm(d, .3);
  }
  NR.twostroke = (n, car, on, t, set) => {
    if (!n.two) { if (!on) return; // built the first time it is needed, a fraction of a second
      const k = n.kit, o = n.two = {}; o.out = k.G(0, n.cabin); o.out.connect(n.send); o.tone = k.F('lowpass', 4000, .4, k.F('highpass', 70, .6, o.out)); o.eb = BANDS.map((b, i) => [0, 1].map(l => { const g = k.G(0, o.tone); return { g, s: k.loop(k.buf(engine(b, l, k, 140 + i * 2 + l)), g, .02) }; }));
      o.air = k.G(0, n.cabin); o.airF = k.F('bandpass', 500, 1.4, o.air); k.loop(n.white, o.airF); }
    const o = n.two, r0 = NR.U.clamp(car.rpm, 550, 4900), rpm = r0 + Math.max(0, 1700 - r0) * .4, ld = NR.U.clamp(car.load || 0, 0, 1), rn = (rpm - 750) / 3600; let i = 0; while (i < BANDS.length - 2 && rpm > BANDS[i + 1]) i++; const f = NR.U.clamp((rpm - BANDS[i]) / (BANDS[i + 1] - BANDS[i]), 0, 1);
    o.eb.forEach((b, j) => { const w = j === i ? Math.cos(f * Math.PI / 2) : j === i + 1 ? Math.sin(f * Math.PI / 2) : 0; b.forEach((q, l) => { set(q.g.gain, w * Math.sqrt(l ? ld : 1 - ld), .03); set(q.s.playbackRate, rpm / BANDS[j], .02); }); });
    set(o.out.gain, on ? .20 + .10 * NR.U.clamp(rn * 2.5, 0, 1) + .26 * ld + .12 * rn : 0, .05); set(o.tone.frequency, 2600 + 2500 * rn + 4500 * ld, .05); set(o.air.gain, on ? ld * (.06 + .14 * rn) : 0, .05); set(o.airF.frequency, 330 + rpm * .17, .05);
  };
})();
