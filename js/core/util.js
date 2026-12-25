(function () {
  const U = NR.U = {};
  U.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.cell = (a, b, c, d, u, v) => u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); // height inside a ground square, on the same two triangles that are drawn
  U.smooth = (a, b, v) => { const t = U.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  U.rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  U.wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  U.fmt = (t) => { if (t == null) return NR.lang === 'et' ? '–:––,––' : '–:––.––'; const m = Math.floor(t / 60), s = t - m * 60; const r = m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); return NR.lang === 'et' ? r.replace('.', ',') : r; };
  U.segDist = (x, z, a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
    const t = l ? U.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l, 0, 1) : 0;
    const u = x - a[0] - dx * t, v = z - a[1] - dz * t; return Math.sqrt(u * u + v * v); // much faster than Math.hypot
  };
  U.polyDist = (x, z, p) => { let m = 1e9; for (let i = 1; i < p.length; i++) m = Math.min(m, U.segDist(x, z, p[i - 1], p[i])); return m; };
  U.inside = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  // Evenly spaced points along a polyline: [{x,z,s,h}], h = heading (0 = east, + = clockwise seen from above).
  U.resample = (p, step) => {
    const out = []; let s = 0, next = 0;
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = Math.atan2(b[1] - a[1], b[0] - a[0]);
      while (next <= s + l) { const t = (next - s) / l; out.push({ x: U.lerp(a[0], b[0], t), z: U.lerp(a[1], b[1], t), s: next, h }); next += step; }
      s += l;
    }
    return out;
  };
})();
