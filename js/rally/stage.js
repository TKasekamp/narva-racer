// A rally stage: the smoothed driving line, how far the car may stray, pace notes and where the bales stand.
(function () {
  const U = NR.U, W = NR.world;
  const R0 = 14;
  W.stage = (def) => {
    const R = def.reach || R0; // how far from the route the bales stand
    const raw = def.route.map(NR.toWorld), segs = raw.slice(1).map((b, i) => [raw[i], b]);
    let pts = U.resample(raw, 2).map(p => [p.x, p.z]);
    for (let k = 0; k < 22; k++) pts = pts.map((p, i) => i && i < pts.length - 1 ? [(pts[i - 1][0] + 2 * p[0] + pts[i + 1][0]) / 4, (pts[i - 1][1] + 2 * p[1] + pts[i + 1][1]) / 4] : p);
    const line = U.resample(pts, 2), n = line.length, len = line[n - 1].s;
    line.forEach((p, i) => { const a = line[Math.max(0, i - 2)], b = line[Math.min(n - 1, i + 2)]; p.h = Math.atan2(b.z - a.z, b.x - a.x); });
    line.forEach((p, i) => { const a = line[Math.max(0, i - 2)], b = line[Math.min(n - 1, i + 2)]; p.k = U.wrap(b.h - a.h) / Math.max(1, b.s - a.s); });
    const routeDist = (x, z) => { let m = 1e9; for (const g of segs) { const d = U.segDist(x, z, g[0], g[1]); if (d < m) m = d; } return m; };
    const shut = (def.shut || []).map(([a, b, r]) => [NR.toWorld(a), NR.toWorld(b), r]), posts = [], off = (x, z, m) => { for (const [a, b] of shut) m = Math.min(m, U.segDist(x, z, a, b) - .5); for (const q of posts) m = Math.min(m, Math.hypot(x - q[0], z - q[1]) - q[2]); return m; }, sd = (x, z) => off(x, z, Math.min(W.streetSD(x, z), R - routeDist(x, z))); // posts: things on the squares that stop a car
    const sdCar = (x, z) => off(x, z, Math.min(W.streetSD(x, z), R + 1.1 - routeDist(x, z))); // the car may push the bales back a little
    const start = 18, finish = len - 62, notes = [];
    for (let i = 0; i < n;) { // pace notes from curvature
      if (Math.abs(line[i].k) < .011) { i++; continue; }
      const sg = Math.sign(line[i].k); let j = i, ang = 0, mk = 0; while (j < n && line[j].k * sg > .006) { ang += Math.abs(line[j].k) * 2; mk = Math.max(mk, Math.abs(line[j].k)); j++; }
      const deg = ang * 57.3; if (deg > 9 && line[i].s > start && line[i].s < finish) notes.push({ s: line[i].s, e: line[Math.min(j, n - 1)].s, dir: sg > 0 ? 'R' : 'L', deg, sev: deg > 125 ? 0 : deg > 78 ? 2 : deg > 58 ? 3 : deg > 36 ? 4 : deg > 20 ? 5 : 6 });
      i = Math.max(j, i + 1);
    }
    notes.forEach((q, i) => { const g = (i < notes.length - 1 ? notes[i + 1].s : finish) - q.e; q.gap = g < 25 ? 0 : Math.round(g / 10) * 10; });
    // squares of 14 m that the ring of bales cannot touch are skipped
    const T14 = new Map(), skip = (x, z) => { const i = Math.floor(x / 14), j = Math.floor(z / 14), k = i * 65536 + j; let v = T14.get(k); if (v === undefined) { const d = routeDist(i * 14 + 7, j * 14 + 7); T14.set(k, v = d > R + 11 || d < R - 11); } return v; };
    const b = [], X = raw.map(p => p[0]), Z = raw.map(p => p[1]);
    for (let x = Math.min(...X) - R - 2; x < Math.max(...X) + R + 2; x += .7) for (let z = Math.min(...Z) - R - 2; z < Math.max(...Z) + R + 2; z += .7) { if (skip(x, z)) continue; const d = routeDist(x, z); if (Math.abs(d - R - .5) < .36 && W.streetSD(x, z) > .3 && !b.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 1.9)) { const e = .3; b.push([x, z, Math.atan2(routeDist(x, z + e) - routeDist(x, z - e), routeDist(x + e, z) - routeDist(x - e, z))]); } }
    if (shut.length) { const keep = b.filter(q => shut.every(([a, c, r]) => U.segDist(q[0], q[1], a, c) > r)); b.length = 0; b.push(...keep); for (const [a, c] of shut) { const l = Math.hypot(c[0] - a[0], c[1] - a[1]), k = Math.round(l / 1.4), h = Math.atan2(c[1] - a[1], c[0] - a[0]) + Math.PI / 2; for (let i = 0; i <= k; i++) b.push([U.lerp(a[0], c[0], i / k), U.lerp(a[1], c[1], i / k), h]); } }
    return { def, line, len, start, finish, notes, sd, sdCar, posts, bales: b, at: (s) => line[U.clamp(Math.round(s / 2), 0, n - 1)], splits: [1, 2, 3].map(q => start + (finish - start) * q / 4) };
  };
})();
