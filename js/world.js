// Terrain, streets, houses and landmarks, all generated from data.js.
(function () {
  const U = NR.U, M = NR.MAP, S = M.S, W = NR.world = {};
  let dice = U.rng(1929); const rnd = () => dice(); // one stream of chance for the town; other parts may bring their own
  const PV = NR.PV, STREETS = NR.STREETS.map(s => PV.set({ ...s, pts: s.p.map(NR.toWorld) }));
  STREETS.forEach(s => { s.rs = U.resample(s.pts, 6); const e = s.pts[s.pts.length - 1]; s.rs.push({ x: e[0], z: e[1], s: s.rs[s.rs.length - 1].s + 3, h: s.rs[s.rs.length - 1].h }); });
  const SEGS = [];
  STREETS.forEach(s => { for (const g of PV.segs(s)) SEGS.push({ ...g, n: s.then && s.p[g.i - 1][1] >= s.then[1] ? s.then[0] : s.n }); });
  const RIVER = NR.RIVER.map(NR.toWorld);
  W.streets = STREETS;

  // The southern streets (south.js) join at Malmi. The two sets are looked up apart, except in a strip where they meet.
  const SOUTH = NR.south.streets(), SEG2 = [], both = [], JOIN = [NR.toWorld([0, 2425])[1], NR.toWorld([0, 2475])[1]]; SOUTH.forEach(s => { for (const g of PV.segs(s)) SEG2.push({ ...g, n: s.n }); }); both.push(...SEGS, ...SEG2);
  const near = (z) => z < JOIN[0] ? SEGS : z > JOIN[1] ? SEG2 : both;

  // Only the streets that can be the nearest somewhere in a 16 m square, remembered per square: start-up asks a million times
  const lookup = (width, use) => { const M = new Map(), R = 8 * Math.SQRT2 + .01; return (x, z) => { const S = near(z), i = Math.floor(x / 16), j = Math.floor(z / 16), k = ((i + 4096) * 8192 + j + 4096) * 3 + (S === SEGS ? 0 : S === SEG2 ? 1 : 2); let l = M.get(k);
    if (!l) { const cx = i * 16 + 8, cz = j * 16 + 8, all = use ? S.filter(use) : S, D = all.map(g => width(g) - U.segDist(cx, cz, g.a, g.b)); let m = -1e9; for (const d of D) if (d > m) m = d; M.set(k, l = all.filter((g, n) => D[n] >= m - 2 * R)); } return l; }; };
  const nearest = lookup(g => g.w), named = lookup(g => g.w, g => g.n), paved = lookup(g => g.w + (g.st.bridge ? 3 : 0));

  // Signed distance to the nearest street edge, positive inside a street.
  W.streetSD = (x, z) => {
    let m = -1e9; const S = nearest(x, z);
    for (let i = 0; i < S.length; i++) { const g = S[i], d = g.w - U.segDist(x, z, g.a, g.b); if (d > m) m = d; }
    return m;
  };
  W.streetAt = (x, z) => { let m = -2, n = null; for (const g of named(x, z)) { const d = g.w - U.segDist(x, z, g.a, g.b); if (d > m) { m = d; n = g.n; } } return n; };

  // What each street is paved with: paving.js
  const SURFACE = W.SURFACE = PV.SURFACE;
  W.surface = (x, z) => { let m = -1e9, b = 'cobble'; const S = paved(x, z); for (let i = 0; i < S.length; i++) { const g = S[i], d = g.w - U.segDist(x, z, g.a, g.b) + (g.st.bridge ? 3 : 0); if (d > m) { m = d; b = (g.wide ? PV.pick(g, g.w - d) : g.pv).pave; } } return SURFACE[b]; };

  // ---------- heights ----------

  const base = NR.landAt; // measured: see data.js
  const C = 2.5, X0 = (M.x0 - M.OX) * S, Z0 = (M.y0 - M.OY) * S, WX = (M.x1 - M.x0) * S, WZ = (M.y1 - M.y0) * S;
  const NX = Math.floor(WX / C) + 1, NZ = Math.floor(WZ / C) + 1;
  const G = new Float32Array(NX * NZ);
  W.bounds = { X0, Z0, WX, WZ };
  const BR = STREETS.find(s => s.bridge), bA = BR.pts[0], bB = BR.pts[1], bL = Math.hypot(bB[0] - bA[0], bB[1] - bA[1]), bD = [(bB[0] - bA[0]) / bL, (bB[1] - bA[1]) / bL];
  let bY0, bY1;
  const Z1 = Z0 + (NZ - 1) * C, sampleG = (x, z) => {
    if (z > Z1) return NR.south.ground(x, z);
    const fx = U.clamp((x - X0) / C, 0, NX - 1.001), fz = U.clamp((z - Z0) / C, 0, NZ - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * NX + i;
    return U.cell(G[k], G[k + 1], G[k + NX], G[k + NX + 1], u, v);
  };
  W.ground = sampleG;
  W.cut = (x0, z0, x1, z1, top) => { // lower the ground to top(x, z), but never under a street
    for (let j = Math.max(0, Math.ceil((z0 - Z0) / C)); j <= Math.min(NZ - 1, (z1 - Z0) / C); j++) for (let i = Math.max(0, Math.ceil((x0 - X0) / C)); i <= Math.min(NX - 1, (x1 - X0) / C); i++) { const x = X0 + i * C, z = Z0 + j * C; if (W.streetSD(x, z) < .5) G[j * NX + i] = Math.min(G[j * NX + i], top(x, z)); }
  };
  W.height = (x, z) => { // what a wheel stands on
    const t = (x - bA[0]) * bD[0] + (z - bA[1]) * bD[1], l = Math.abs(-(x - bA[0]) * bD[1] + (z - bA[1]) * bD[0]);
    if (t > 0 && t < bL && l < BR.w + 1.5) return U.lerp(bY0, bY1, t / bL) + (l > BR.w + .1 ? .16 * Math.min(1, t / 3, (bL - t) / 3) : 0); if (z > Z1) return NR.south.height(x, z);
    return sampleG(x, z);
  };
  function buildHeights() {
    const acc = new Float32Array(NX * NZ), wt = new Float32Array(NX * NZ);
    for (const s of STREETS) {
      if (s.bridge) continue;
      const way = [0]; s.pts.forEach((p, i, l) => { if (i) way.push(way[i - 1] + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1])); }); let ys = s.rs.map(p => { if (!s.y) return base(p.x, p.z); let i = 1; while (i < way.length - 1 && way[i] < p.s) i++; return U.lerp(s.y[i - 1], s.y[i], U.clamp((p.s - way[i - 1]) / (way[i] - way[i - 1]), 0, 1)); });
      for (let k = 0; k < 9; k++) ys = ys.map((y, i) => (ys[Math.max(0, i - 1)] + 2 * y + ys[Math.min(ys.length - 1, i + 1)]) / 4);
      const best = new Map(), R = 28 + s.w;
      s.rs.forEach((p, i) => {
        const i0 = Math.max(0, Math.ceil((p.x - R - X0) / C)), i1 = Math.min(NX - 1, (p.x + R - X0) / C | 0), j0 = Math.max(0, Math.ceil((p.z - R - Z0) / C)), j1 = Math.min(NZ - 1, (p.z + R - Z0) / C | 0);
        const q = s.rs[Math.min(i + 1, s.rs.length - 1)], dx = q.x - p.x, dz = q.z - p.z, l2 = dx * dx + dz * dz || 1;
        for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) {
          const x = X0 + ii * C, z = Z0 + j * C, t = U.clamp(((x - p.x) * dx + (z - p.z) * dz) / l2, 0, 1), d = Math.hypot(x - p.x - dx * t, z - p.z - dz * t);
          if (d > R) continue; const k = j * NX + ii, b = best.get(k);
          if (!b || d < b[0]) best.set(k, [d, U.lerp(ys[i], ys[Math.min(i + 1, ys.length - 1)], t)]);
        }
      });
      best.forEach((b, k) => { const e = Math.max(0, b[0] - s.w - 1), w = 1 / (e * e * e * .02 + .02) * U.smooth(28, 16, e); acc[k] += w * b[1]; wt[k] += w; });
    }
    const Q = 8, qx = Math.ceil(NX / Q), far = Array.from({ length: qx * Math.ceil(NZ / Q) }, (_, q) => U.polyDist(X0 + (q % qx + .5) * Q * C, Z0 + (Math.floor(q / qx) + .5) * Q * C, RIVER)), scarp = [2636, 2390].map((v, i) => NR.toWorld([v, v])[i]);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, x = X0 + i * C, z = Z0 + j * C, fd = far[(j / Q | 0) * qx + (i / Q | 0)];
      let h = (acc[k] + .08 * base(x, z)) / (wt[k] + .08);
      const wet = U.inside(x, z, RIVER); if (wet || fd < 70) { // banks: a flat, muddy edge, then grass; steep below Ivangorod and at the bridge
        const d = U.polyDist(x, z, RIVER), e = U.smooth(-5, -11, W.streetSD(x, z)), n = Math.sin(x * .043 + z * .021) + Math.sin(z * .067 - x * .017), s = x > scarp[0] && z > scarp[1] ? 1.1 : .62 + .16 * n, y = wet ? U.lerp(.45, -2.7, U.smooth(0, 13 + 3 * n, d)) : Math.min(h, .45 + d * .06 + Math.max(0, d - 2.5) * s);
        h = U.lerp(wet ? U.lerp(Math.min(h, 2.2), -2.5, U.smooth(0, 7, d)) : h, y, e);
      }
      G[k] = NR.squares.raise(x, z, NR.suburb.dig(x, z, h));
    }
    // Streets that meet bring slightly different heights, which made ramps and tilts at the corners. Let the height spread along the
    // paved ground only (so that a road below a slope is not mixed with one above), then ease the change into the ground beside it.
    const mask = new Uint8Array(NX * NZ), on = [], H0 = G.slice(), D = new Float32Array(NX * NZ); for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) if (W.streetSD(X0 + i * C, Z0 + j * C) > -1.5 && !U.inside(X0 + i * C, Z0 + j * C, RIVER)) { mask[j * NX + i] = 1; on.push(j * NX + i); }
    const next = new Float32Array(on.length), SIDE = [1, -1, NX, -NX]; for (let n = 0; n < 34; n++) { on.forEach((k, q) => { let s = 0; for (const o of SIDE) if (mask[k + o]) s += G[k + o] - G[k]; next[q] = G[k] + .22 * s; }); on.forEach((k, q) => { G[k] = next[q]; }); }
    for (const k of on) { const x = X0 + k % NX * C, z = Z0 + Math.floor(k / NX) * C, f = U.smooth(7, 24, Math.min(Math.hypot(x - bA[0], z - bA[1]), Math.hypot(x - bB[0], z - bB[1]))); D[k] = (G[k] - H0[k]) * f; G[k] = H0[k] + D[k]; } // the ends of the bridge stay where they are
    let rim = on; for (let n = 1; n <= 4; n++) { const more = []; for (const k of rim) for (const o of SIDE) { const e = k + o; if (e < 0 || e >= G.length || mask[e]) continue; mask[e] = 2; let s = 0, c = 0; for (const p of SIDE) if (mask[e + p] === 1 || mask[e + p] === 2 && D[e + p]) { s += D[e + p]; c++; } D[e] = c ? s / c * (1 - n / 6) : 0; more.push(e); } rim = more; for (const e of more) G[e] += D[e]; }
    NR.south.shape({ G, NX, NZ, X0, Z0, C, base, wall: W.streetSD }); bY0 = sampleG(...bA); bY1 = sampleG(...bB);
  }

  // ---------- textures ----------
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c, srgb = true, rep = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  // ---------- geometry builder ----------
  const seed = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
  class B {
    constructor() { this.s = []; this.sd = null; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
    quad(a, b, c, d, uv, col) { // flat quads share their corners
      const k = this.p.length / 3; this.sd = seed(a[0] + c[0], a[1] + c[1], a[2] + c[2]); this.tri(a, b, c, [uv[0], uv[1], uv[2]], col); const n = this.n, o = k * 3, x = n[o], y = n[o + 1], z = n[o + 2];
      if (Math.abs((d[0] - a[0]) * x + (d[1] - a[1]) * y + (d[2] - a[2]) * z) > .002 || Math.abs(x) + Math.abs(y) + Math.abs(z) < .5) { this.tri(a, c, d, [uv[0], uv[2], uv[3]], col); this.sd = null; return; } this.s.push(this.sd); this.sd = null;
      this.p.push(d[0], d[1], d[2]); n.push(x, y, z); this.c.push(col[0], col[1], col[2]); this.u.push(uv[3][0], uv[3][1]); this.i.push(k, k + 2, k + 3);
    }

    tri(a, b, c, uv, col) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(x, y, z); this.c.push(col[0], col[1], col[2]); }
      const k = this.p.length / 3 - 3, q0 = this.sd ?? seed(a[0], a[1], a[2]); this.s.push(q0, q0, q0); this.i.push(k, k + 1, k + 2); for (const q of uv) this.u.push(q[0], q[1]);
    }
    mesh(mat, shadow = true) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1));
      if (mat.seeds) g.setAttribute('seed', new THREE.Float32BufferAttribute(this.s, 1)); // one number per wall panel: is somebody at home?
      const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = shadow; return m;
    }
  }
  W.B = B; W.box = (...a) => box(...a); W.frameAt = (...a) => frame(...a);
  const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const frame = (cx, cz, h) => { const c = Math.cos(h), s = Math.sin(h); return (lx, y, lz) => [cx + lx * c - lz * s, y, cz + lx * s + lz * c]; };
  // Walls are wound so that normals point outwards.
  const wall = (b, a, c, y0, y1, uv, col) => b.quad([c[0], y0, c[2]], [a[0], y0, a[2]], [a[0], y1, a[2]], [c[0], y1, c[2]], [[uv[0], uv[2]], [uv[1], uv[2]], [uv[1], uv[3]], [uv[0], uv[3]]], col);
  const foot = (b, k) => { const c = b.c, n = c.length; for (const i of [0, 1, 3]) for (let q = 0; q < 3; q++) c[n - 18 + i * 3 + q] *= k; };
  function box(b, f, x0, x1, z0, z1, y0, y1, col, t = 4, top = true) {
    const P = [f(x0, 0, z0), f(x1, 0, z0), f(x1, 0, z1), f(x0, 0, z1)], L = [x1 - x0, z1 - z0, x1 - x0, z1 - z0];
    for (let i = 0; i < 4; i++) wall(b, P[i], P[(i + 1) % 4], y0, y1, [0, L[i] / t, y0 / t, y1 / t], col);
    if (top) b.quad(f(x0, y1, z1), f(x1, y1, z1), f(x1, y1, z0), f(x0, y1, z0), [[0, 0], [L[0] / t, 0], [L[0] / t, L[1] / t], [0, L[1] / t]], col);
  }
  function drum(b, cx, cz, r0, r1, y0, y1, col, n = 14, t = 4) {
    for (let i = 0; i < n; i++) {
      const a = i / n * 2 * Math.PI, c = (i + 1) / n * 2 * Math.PI, A = [Math.cos(a), Math.sin(a)], D = [Math.cos(c), Math.sin(c)], k = 2 * Math.PI * r0 / t / n;
      b.quad([cx + D[0] * r0, y0, cz + D[1] * r0], [cx + A[0] * r0, y0, cz + A[1] * r0], [cx + A[0] * r1, y1, cz + A[1] * r1], [cx + D[0] * r1, y1, cz + D[1] * r1], [[(i + 1) * k, y0 / t], [i * k, y0 / t], [i * k, y1 / t], [(i + 1) * k, y1 / t]], col);
    }
  }
  const lathe = (b, cx, cz, y, prof, col, n) => { for (let i = 1; i < prof.length; i++) drum(b, cx, cz, prof[i - 1][0], prof[i][0], y + prof[i - 1][1], y + prof[i][1], col, n); };

  const bl = {}; // builders by material
  const houses = []; // oriented boxes, for overlap tests
  // Boxes that may touch a circle, in the order they were added. A grid, since start-up asks this many thousand times.
  const GRID = new Map(), WIDE = []; let seen = 0; houses.near = (x, z, r) => {
    for (; seen < houses.length; seen++) { const o = houses[seen]; if (Math.hypot(o.w, o.d) > 56) { WIDE.push(seen); continue; } const k = Math.floor(o.x / 30) * 8192 + Math.floor(o.z / 30), l = GRID.get(k); l ? l.push(seen) : GRID.set(k, [seen]); }
    const out = WIDE.slice(), R = r + 28.2; for (let i = Math.floor((x - R) / 30); i <= Math.floor((x + R) / 30); i++) for (let j = Math.floor((z - R) / 30); j <= Math.floor((z + R) / 30); j++) { const l = GRID.get(i * 8192 + j); if (l) for (const n of l) out.push(n); }
    return out.sort((a, b) => a - b).map(n => houses[n]); };
  const WALLS = ['#efe6d2', '#f3ecdc', '#e8d6ac', '#e6c98a', '#d9b98e', '#e3c3ad', '#d8d6c4', '#c9cdb8', '#eee4cb', '#dcc7a0', '#cfb9a4'].map(rgb);
  const ROOFS = ['#a05b41', '#935340', '#ab6a4c', '#804a38', '#6b4538', '#5d4b40', '#565453', '#8f5745', '#a4654a'].map(rgb);
  const corners = (o) => { const f = frame(o.x, o.z, o.h), w = o.w / 2, d = o.d / 2; return [f(-w, 0, -d), f(w, 0, -d), f(w, 0, d), f(-w, 0, d)]; };
  const overlap = (a, b) => {
    if (Math.hypot(a.x - b.x, a.z - b.z) > (Math.hypot(a.w, a.d) + Math.hypot(b.w, b.d)) / 2) return false;
    const A = a.c, D = b.c;
    for (const h of [a.h, a.h + Math.PI / 2, b.h, b.h + Math.PI / 2]) {
      const c = Math.cos(h), s = Math.sin(h), pa = A.map(p => p[0] * c + p[2] * s), pb = D.map(p => p[0] * c + p[2] * s);
      if (Math.max(...pa) < Math.min(...pb) + .15 || Math.max(...pb) < Math.min(...pa) + .15) return false;
    }
    return true;
  };
  const claim = (x, z, h, w, d) => { const o = { x, z, h, w, d }; o.c = corners(o); return o; };
  const fits = (o, m = .1) => {
    const f = frame(o.x, o.z, o.h);
    for (const u of [-.5, -.25, 0, .25, .5]) for (const v of [-.5, 0, .5]) { const p = f(u * o.w, 0, v * o.d); if (W.streetSD(p[0], p[2]) > -m + (v === .5 ? .25 : 0)) return false; if (U.inside(p[0], p[2], RIVER)) return false; }
    return !houses.near(o.x, o.z, Math.hypot(o.w, o.d) / 2).some(q => overlap(o, q));
  };

  // A house: local +z faces the street, eaves along x (or gable to the street if o.gable).
  let town; // the invented houses, see town.js
  // Floors follow the street (corners 2 and 3), not the highest corner: where the yard behind is higher, the house stands up to a metre into the slope.
  NR.floorY = (gy) => { const front = Math.max(gy[2], gy[3]), back = Math.max(gy[0], gy[1]); return front + Math.max(0, back - front - 1) + .15; };
  function house(o) { // real buildings and churches
    const f = frame(o.x, o.z, o.h), w = o.w / 2, d = o.d / 2, gy = o.c.map(p => sampleG(p[0], p[2]));
    const y0 = Math.min(...gy) - .6, y1 = NR.floorY(gy), F = 3.15, fl = o.floors, ey = y1 + (o.H || fl * F), col = o.col || WALLS[rnd() * WALLS.length | 0], rc = o.roof || ROOFS[rnd() * ROOFS.length | 0];
    const P = [f(-w, 0, -d), f(w, 0, -d), f(w, 0, d), f(-w, 0, d)], L = [o.w, o.d, o.w, o.d];
    box(bl.plain, f, -w - .06, w + .06, -d - .06, d + .06, y0, y1 + .45, [.42, .4, .37], 4, false);
    for (let i = 0; i < 4; i++) wall(bl.plast, P[i], P[(i + 1) % 4], y1 - .5, ey, [0, L[i] / 4, (y1 - .5) / 4, ey / 4], col), foot(bl.plast, .74);
    box(bl.plain, f, -w - .22, w + .22, -d - .22, d + .22, ey - .28, ey, [.93, .9, .82], 4, false); // cornice
    const g = o.gable, along = g ? d : w, across = g ? w : d, rh = across * (o.steep || .95), ov = .4;
    const R = (a, y, c) => g ? f(c, y, a) : f(a, y, c); // a along ridge, c across
    const e = across + ov, le = along + (o.hip ? ov : .15), hip = o.hip ? Math.min(across, along * .9) : 0, eY = ey - ov * rh / across, ry = ey + rh, t = 2.6, sl = Math.hypot(e, rh);
    const RQ = (a, b, c, dd, uv) => bl.roof.quad(a, b, c, dd, uv, rc);
    const s = g ? -1 : 1;
    for (const k of [1, -1]) {
      const A = R(-le, eY, k * e), Bq = R(le, eY, k * e), Cq = R(le - hip, ry, 0), D = R(-le + hip, ry, 0), uv = [[0, 0], [2 * le / t, 0], [(2 * le - hip) / t, sl / t], [hip / t, sl / t]];
      if (k * s > 0) RQ(A, Bq, Cq, D, uv); else RQ(Bq, A, D, Cq, [uv[1], uv[0], uv[3], uv[2]]);
      const E1 = R(k * le, eY, -k * e), E2 = R(k * le, eY, k * e), T = R(k * (le - hip), ry, 0);
      if (o.hip) bl.roof.tri(...(s > 0 ? [E2, E1, T] : [E1, E2, T]), [[0, 0], [2 * e / t, 0], [e / t, sl / t]], rc);
      else {
        const a1 = R(k * along, ey, -k * across), a2 = R(k * along, ey, k * across), at = R(k * along, ry, 0);
        bl.plain.tri(...(s > 0 ? [a2, a1, at] : [a1, a2, at]), [[0, 0], [1, 0], [.5, 1]], col);
        if (o.step) for (let q = 0; q < 6; q++) { // stepped gable
          const c0 = across * (1 - q / 6), y = ey + rh * q / 6 - .1, fr = g ? f : f, th = .45;
          if (g) box(bl.plain, fr, -c0, c0, Math.min(k * along, k * (along + th)), Math.max(k * along, k * (along + th)), y, y + rh / 6 + .55, [.95, .92, .84]);
          else box(bl.plain, fr, Math.min(k * along, k * (along + th)), Math.max(k * along, k * (along + th)), -c0, c0, y, y + rh / 6 + .55, [.95, .92, .84]);
        }
      }
    }
    const nch = o.big ? 0 : 1 + (rnd() * 2 | 0);
    for (let i = 0; i < nch; i++) { const a = (rnd() - .5) * along * 1.1, q = R(a, 0, across * .25 * (rnd() < .5 ? 1 : -1)); town.chimney(frame(q[0], q[2], o.h), 0, 0, ey + rh * .6, ry + .9); }
    if (!g && !o.big && fl < 3 && rnd() < .5) for (const a of o.w > 13 ? [-w * .45, w * .45] : [0]) { // dormers
      const zf = d * .62, yb = ey + rh * (1 - zf / d) - .2; town.dormer(f, a, .8, zf, d * .1, yb, 1.5, col, rc);
    }
    o.ey = ey; o.ry = ry; o.y1 = y1; o.col = col; o.roof = rc; houses.push(o); return o;
  }

  // ---------- landmarks ----------
  function spire(cx, cz, y, r, col, dark) { // baroque helm: dome, lantern, dome, needle
    lathe(bl.plain, cx, cz, y, [[r * 1.15, 0], [r * 1.2, .5], [r * .95, r * .8], [r * .5, r * 1.25]], dark, 10);
    lathe(bl.plain, cx, cz, y + r * 1.25, [[r * .5, 0], [r * .5, r * 1.1]], col, 10);
    lathe(bl.plain, cx, cz, y + r * 2.35, [[r * .66, 0], [r * .5, r * .5], [r * .2, r * .9], [r * .1, r * 3.6], [0, r * 4]], dark, 8);
  }
  function landmarks() {
    NR.churches({ bl, rgb, frame, box, wall, claim, houses, ground: sampleG, face: town.face });
    NR.castles({ bl, rgb, frame, box, drum, wall, lathe, claim, ground: sampleG, rnd, houses, W }, town);
  }

  // ---------- town ----------
  // Streets with documented businesses get those and no invented ones: each house takes the entries that lie before its far end
  const shopsOn = (s, k) => { const v = Math.abs(s.pts[s.pts.length - 1][1] - s.pts[0][1]) > Math.abs(s.pts[s.pts.length - 1][0] - s.pts[0][0]), side = v ? (k > 0 ? 'W' : 'E') : k > 0 ? 'S' : 'N', at = (p) => v ? p[1] / S + M.OY : p[0] / S + M.OX, e = s.pts[s.pts.length - 1], up = Math.sign(at(e) - at(s.pts[0])), known = NR.BUSINESS.some(b => b[0] === s.n) || s.n === 'Rüütli tänav'; if (!known) return null;
    const list = NR.BUSINESS.filter(b => b[0] === s.n && b[3] === side).sort((a, b) => (a[2] - b[2]) * up), from = Math.min(at(s.pts[0]), at(e)) - 6, to = Math.max(at(s.pts[0]), at(e)) + 6; return (end) => { const o = []; for (const b of list) if (!b.used && b[2] >= from && b[2] <= to && (b[2] - at(end)) * up < 2 && o.length < 3) { b.used = 1; o.push(...b[4]); } return o; }; };
  function placeHouses() {
    for (const s of STREETS) for (const side of s.sides) {
      const k = side === 'R' ? 1 : -1, biz = shopsOn(s, k), L = s.rs[s.rs.length - 1].s, main = s.w > 5; let t = s.from || 1;
      while (t < L - 3) {
        let done = false;
        for (const w of [main ? 11 + rnd() * 8 : 9 + rnd() * 6, 9, 6.5]) {
          if (t + w > L + 2) continue;
          const at = (u) => { const i = U.clamp(Math.floor(u / 6), 0, s.rs.length - 2), a = s.rs[i], b = s.rs[i + 1], q = U.clamp((u - a.s) / (b.s - a.s), 0, 1); return [U.lerp(a.x, b.x, q), U.lerp(a.z, b.z, q)]; };
          const a = at(t), b = at(Math.min(L, t + w)), h = Math.atan2(b[1] - a[1], b[0] - a[0]), d = 8 + rnd() * 3.5, nx = -Math.sin(h) * k, nz = Math.cos(h) * k, off = s.w + d / 2 + .15;
          const o = claim((a[0] + b[0]) / 2 + nx * off, (a[1] + b[1]) / 2 + nz * off, k > 0 ? h + Math.PI : h, w - .1, d);
          if (!fits(o)) continue;
          const out = s.from || s.n === 'Peetri plats' || (a[0] / S + M.OX) < 2372; town.house(Object.assign(o, { zone: out ? 'out' : main ? 'main' : 'lane', biz: biz && biz(b) }));
          t += w; done = true; break;
        }
        if (!done) t += 2;
      }
    }
    NR.yards.reserve();
    for (let i = 0; i < 2600; i++) { // back-yard buildings inside the blocks
      const p = NR.toWorld([2350 + rnd() * 262, 1925 + rnd() * 410]), sd = W.streetSD(...p); if (sd > -13 || sd < -48) continue;
      if ((p[0] - 0) / S + M.OX < 2392 || U.inside(...p, NR.TREEZ[4])) continue;
      let g0 = SEGS[0], m = 1e9; for (const g of SEGS) { const d = U.segDist(...p, g.a, g.b); if (d < m) { m = d; g0 = g; } }
      const o = claim(...p, Math.atan2(g0.b[1] - g0.a[1], g0.b[0] - g0.a[0]) + (rnd() < .4 ? Math.PI / 2 : 0), 7 + rnd() * 7, 5.5 + rnd() * 2.5); if (fits(o, 1)) town.house(Object.assign(o, { zone: 'yard' }));
    }
  }
  function edges() { // garden walls and parapets wherever a street edge has no building
    for (const s of STREETS) {
      if (s.bridge) continue; const pr = U.resample(s.pts, 2.5), east = s.n === 'Ingeri tänav', gap = { '-1': [], 1: [] };
      for (const [i, p] of pr.entries()) for (const k of [-1, 1]) {
        const nx = -Math.sin(p.h) * k, nz = Math.cos(p.h) * k, x = p.x + nx * (s.w + .2), z = p.z + nz * (s.w + .2);
        if (W.streetSD(x, z) > .12 || U.inside(x, z, RIVER) && s.surf !== 'g' || s.n === 'Peetri plats' && NR.squares.inMarket(x + nx * 4, z + nz * 4, 2)) continue;
        const probe = { x: x + nx * .7, z: z + nz * .7, h: p.h, w: .8, d: .8 }; probe.c = corners(probe); if (houses.near(probe.x, probe.z, 1).some(q => !q.res && overlap(probe, q))) continue;
        const wide = claim(x + nx * 1.5, z + nz * 1.5, p.h, .6, 3); if (W.keyList.some(q => !q.spot && overlap(wide, q))) continue;
        const y = sampleG(x, z), f = frame(x + nx * .2, z + nz * .2, p.h), town = s.sides.includes(k > 0 ? 'R' : 'L') && !s.from;
        if (east) { NR.suburb.edge({ box, bl }, x / S + M.OX, k, f, y, i); continue; }
        if (town) gap[k].push({ i, k, f, y, x, z });
        else if (!NR.green.open(x, z)) box(bl.stone, f, -1.3, 1.3, -.22, .22, y - 2, y + .75, [.8, .78, .72], 3);
      }
      for (const k of [-1, 1]) for (let l = gap[k], a = 0, b = 1; a < l.length; b++) if (b === l.length || l[b].i > l[b - 1].i + 1) { NR.yards.wall(l.slice(a, b), s.w > 5); a = b; }
    }
    // Round caps at open street ends get the same low wall
    for (const s of STREETS) for (const e of [0, 1]) { const c = s.pts[e ? s.pts.length - 1 : 0]; for (let a = 0; a < 6.28; a += 2.2 / s.w) { const x = c[0] + Math.cos(a) * (s.w + .2), z = c[1] + Math.sin(a) * (s.w + .2); if (W.streetSD(x, z) > .02 || s.bridge) continue; const o = { x, z, h: 0, w: .6, d: .6 }; o.c = corners(o); if (houses.some(q => overlap(o, q))) continue; const y = sampleG(x, z); if (s.n === 'Ingeri tänav') NR.suburb.edge({ box, bl }, 2850, 1, frame(x, z, a + Math.PI / 2), y, Math.round(a * 9)); else { const f = frame(x, z, a + Math.PI / 2), end = (k) => { let u = 1.2; for (; u > .3; u -= .1) { const p = f(k * u, 0, 0); if (W.streetSD(p[0], p[2]) < .15) break; } return k * u; }; box(bl.stone, f, end(-1), end(1), -.2, .2, y - 1.5, y + 1, [.8, .78, .72], 3); } } }
    const span = W.bridge = NR.bridge({ bl, box, drum, frame, face: town.face, a: bA, b: bB, w: BR.w, y0: bY0, y1: bY1, sd: W.streetSD, ground: sampleG, houses, claim, water: 0 }); town.lanterns.push(...span.lamps);
  }
  // Tree zones: bastions and the Dark Garden
  NR.TREEZ = [[[2622, 2012], [2645, 2000], [2692, 2016], [2655, 2070], [2630, 2076]], [[2355, 1922], [2412, 1926], [2428, 1962], [2400, 1988], [2388, 2048], [2352, 2052]], [[2305, 2100], [2345, 2070], [2385, 2070], [2385, 2136], [2320, 2136]], [[2540, 1905], [2560, 1890], [2590, 1960], [2600, 1998], [2545, 1955]], [[2350, 2262], [2405, 2245], [2430, 2300], [2380, 2318], [2352, 2300]], [[2799, 2355], [2826, 2354], [2828, 2376], [2812, 2372]], [[2776, 2284], [2800, 2274], [2816, 2280], [2802, 2294]], [[2290, 2345], [2420, 2385], [2415, 2460], [2290, 2460]], [[2509, 2204], [2522, 2203], [2543, 2207], [2543, 2212], [2512, 2208], [2513, 2230], [2538, 2227], [2538, 2233], [2516, 2233], [2509, 2228]]].map(z => z.map(NR.toWorld));
  function trees(scene) {
    const spots = [], yardT = []; town.yards(fits, spots, yardT); NR.yards.town(U.rng(1871)); NR.TREEZ.forEach((z, i) => { const xs = z.map(p => p[0]), zs = z.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), n = (x1 - x0) * (z1 - z0) / (i === 0 ? 45 : 110) | 0;
      for (let k = 0; k < n; k++) { const x = U.lerp(x0, x1, rnd()), q = U.lerp(z0, z1, rnd()); if (!U.inside(x, q, z) || NR.squares.inMarket(x, q, 3) || W.streetSD(x, q) > -2.5 || U.inside(x, q, RIVER)) continue; const o = { x, z: q, h: 0, w: 3, d: 3 }; o.c = corners(o); if (houses.near(x, q, 2.2).some(h => !h.res && overlap(o, h))) continue; const u = rnd(); spots.push([x, q, i ? 1 : .9, u < .5 ? 'linden' : u < .9 ? 'maple' : 'birch']); } });
    for (const [x, y, s] of NR.SUBURB.bushes) spots.push([...NR.toWorld([x, y]), s * 2.6, 'lilac']); const flowers = [];  for (const s of spots) if (!s[3]) s.splice(2, 2, .85 + rnd() * .3, rnd() < .7 ? 'apple' : 'lilac'); NR.green.town(spots, yardT, flowers, town.people); NR.tufts(scene, flowers, sampleG, 'flower');
    NR.trees(scene, spots, sampleG);
    const tf = yardT; for (const s of STREETS) if (!s.bridge) { const loose = PV.loose(s); for (const p of s.rs) for (const o of [-1, 1]) for (let k = 0; k < (loose ? 14 : 2); k++) { const d = s.w + (loose ? -.35 + rnd() * rnd() * 7 : -.05 + rnd() * .3), u = rnd() * 6, x = p.x - Math.sin(p.h) * d * o + Math.cos(p.h) * u, z = p.z + Math.cos(p.h) * d * o + Math.sin(p.h) * u; if (W.streetSD(x, z) < .5 && !(houses.near(x, z, 0).some(h => (h.x - x) ** 2 + (h.z - z) ** 2 < 150 && Math.abs((x - h.x) * Math.cos(h.h) + (z - h.z) * Math.sin(h.h)) < h.w / 2 && Math.abs((z - h.z) * Math.cos(h.h) - (x - h.x) * Math.sin(h.h)) < h.d / 2))) tf.push([x, z, loose ? .5 + rnd() * .8 : .22 + rnd() * .3]); } } NR.tufts(scene, tf, sampleG); W.tufts = tf.length;

  }
  function poles(scene, list = STREETS, out = -.3) { // wooden telegraph poles and wires along the main streets
    const g = new B(), wire = []; for (const s of list) { if (!s.n || s.t || s.bridge || s.w > 8) continue; let prev = null; for (const p of U.resample(s.pts, 32)) { const x = p.x + Math.sin(p.h) * (s.w + out), z = p.z - Math.cos(p.h) * (s.w + out); if (W.streetSD(x, z) > .45) { prev = null; continue; } const y = sampleG(x, z); drum(g, x, z, .13, .1, y - .5, y + 7.6, [.35, .27, .2], 6); box(g, frame(x, z, p.h + Math.PI / 2), -.9, .9, -.06, .06, y + 6.9, y + 7.05, [.35, .27, .2]); if (prev) for (const k of [-.8, .8]) for (let i = 0; i < 6; i++) for (const u of [i / 6, (i + 1) / 6]) wire.push(U.lerp(prev[0], x, u) + k * Math.sin(p.h), U.lerp(prev[1], y, u) + 7.1 - 3 * u * (1 - u), U.lerp(prev[2], z, u) - k * Math.cos(p.h)); prev = [x, y, z]; } }
    scene.add(NR.chunk(g.mesh(NR.tex.std('wood')), 190)); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2a2622 })));
  }

  // ---------- ground ----------
  function ground(scene, o = {}) { // o: another area with its own streets, houses, chance and mesh
    const { X0: x0, Z0: z0, WX: wx, WZ: wz } = o.bounds || W.bounds; return paintGround(scene, o, x0, z0, wx, wz, o.streets || STREETS, o.houses || houses, o.rnd || rnd); }
  function paintGround(scene, o, X0, Z0, WX, WZ, STREETS, houses, rnd) {
    // mc: shading painted around mid grey. kc: stone / pavement / gravel. sc: setts / dirt / puddles
    const T = o.streets ? 2048 : 4096, TY = 4096, mc = canvas(T, TY), g = mc.getContext('2d'), kc = canvas(T, TY), k = kc.getContext('2d'), T2 = 2048, sc = canvas(o.streets ? 1024 : T2, T2), e = sc.getContext('2d');
    for (const q of [g, k, e]) { const n = q.canvas.width, m = q.canvas.height; q.setTransform(n / WX, 0, 0, m / WZ, -X0 * n / WX, -Z0 * m / WZ); }
    g.fillStyle = '#808080'; g.fillRect(X0, Z0, WX, WZ); for (const q of [k, e]) { q.fillStyle = '#000'; q.fillRect(X0, Z0, WX, WZ); } e.globalCompositeOperation = 'lighter';
    const path = (q, pts, w, st) => { q.lineCap = q.lineJoin = 'round'; q.lineWidth = w; q.strokeStyle = st; q.beginPath(); pts.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.stroke(); };
    const blob = (q, x, z, r, col, a) => { const n = q.createRadialGradient(x, z, 0, x, z, r); n.addColorStop(0, `rgba(${col},${a})`); n.addColorStop(1, `rgba(${col},0)`); q.fillStyle = n; q.fillRect(x - r, z - r, r * 2, r * 2); };
    for (let i = 0; i < 2600; i++) blob(g, X0 + rnd() * WX, Z0 + rnd() * WZ, 3 + rnd() * 14, rnd() < .5 ? '70,66,52' : '176,168,140', .28);
    if (o.under) o.under({ path, blob, g, k, e });
    const lay = (STREETS, rnd) => {
    for (const s of STREETS) if (s.sides && !s.from) path(e, s.pts, s.w * 2 + 30, 'rgb(0,200,0)'); // trodden yards
    e.globalCompositeOperation = 'source-over'; e.fillStyle = '#000'; e.beginPath(); for (const p of NR.green.lawn) e.lineTo(...NR.toWorld(p)); e.fill(); // grass before Hermann Castle
    e.globalCompositeOperation = 'source-over'; for (const s of STREETS) path(e, s.pts, s.w * 2 + 1.2, '#000');
    const loose = PV.loose; for (const s of STREETS) path(k, s.pts, s.w * 2 + .8, loose(s) ? '#00f' : '#0f0');
    for (const s of STREETS) if (!loose(s) && !s.bridge) { const w = s.w > 5 ? s.w * 2 - 3 : s.w * 2 - 1.4; path(k, s.pts, w, '#f00'); path(g, s.pts, w + .5, 'rgba(60,56,48,.55)'); path(g, s.pts, w, '#808080'); if (s.opt.bare) { const q = U.resample(s.pts, 5).map(p => [p.x - Math.sin(p.h) * s.opt.bare * (s.w - 1.1), p.z + Math.cos(p.h) * s.opt.bare * (s.w - 1.1)]); path(k, q, 2.3, '#f00'); path(g, q, 2.3, '#808080'); } } // bare: the side without a pavement
    e.globalCompositeOperation = 'lighter';
    const off = (s, o, st = 5) => U.resample(s.pts, st).map(q => { const w = o + Math.sin(q.s * .13 + o * 9) * .16; return [q.x - Math.sin(q.h) * w, q.z + Math.cos(q.h) * w]; });
    for (const s of STREETS) {
      const w = s.w > 5 ? s.w - 1.5 : s.w - .7, dirt = { sett: 60, even: 75, cobble: 115, split: 130, worn: 190, macadam: 70, gravel: 60, sand: 30, earth: 60, plank: 0 }[s.pave], L = s.rs[s.rs.length - 1].s; if (s.bridge) continue;
      path(e, s.pts, w * 2, `rgb(0,${dirt * .45 | 0},0)`); for (const o of [-1, 1]) { path(e, off(s, o * (w - .3)), .9, `rgb(0,${dirt},0)`); if (s.w < 9) { path(g, off(s, o * .78), .62, loose(s) ? 'rgba(78,70,58,.50)' : 'rgba(52,47,40,.36)'); if (loose(s)) path(e, off(s, o * .78), .5, 'rgb(0,0,26)'); } }
      if (s.opt.rows) for (const o of [-1, 1]) { if (o === s.opt.bare) continue; path(k, off(s, o * (w - .32)), .5, '#0f0'); path(g, off(s, o * (w - .66)), .3, 'rgba(48,44,36,.45)'); } if (s.opt.gutter) { path(k, off(s, 0), .8, '#0f0'); path(g, off(s, 0), 1.7, 'rgba(48,44,36,.38)'); path(e, off(s, 0), .5, 'rgb(0,50,46)'); }
      if (s.opt.cross) for (const u of [13, L - 13]) { const p = s.rs[U.clamp(Math.round(u / 6), 0, s.rs.length - 1)], n = [-Math.sin(p.h), Math.cos(p.h)], q = [-1, 1].map(o => [p.x + n[0] * o * w, p.z + n[1] * o * w]); k.lineCap = 'butt'; for (const [c, W2, st] of [[g, 1.7, 'rgba(48,44,36,.4)'], [k, 1.15, '#0f0'], [g, 1, 'rgba(160,154,138,.35)']]) { c.lineCap = 'butt'; c.lineWidth = W2; c.strokeStyle = st; c.beginPath(); c.moveTo(...q[0]); c.lineTo(...q[1]); c.stroke(); } }
      if (loose(s)) for (const [o, a] of [[0, .30], [-.62, .22], [.62, .22]]) path(g, off(s, o * s.w), o ? .5 : .9, `rgba(196,184,156,${a})`); // stone dust thrown out of the wheel tracks
      if (s.w < 9 && !loose(s)) path(g, off(s, 0), .7, 'rgba(60,54,44,.18)'); if (s.opt.moss || s.pave === 'worn') for (const o of [-1, 1]) for (const p of off(s, o * (w - .1), 1.6)) if (rnd() < .6) blob(k, p[0], p[1], .3 + rnd() * .5, '0,0,0', .5 + rnd() * .4); // moss and grass along the edge if (loose(s)) for (const o of [0, -1, 1]) { const q = off(s, o * (s.w + .1), 2.2); for (const p of q) if (rnd() < (o ? .8 : .42)) { const R = .35 + rnd() * .55, a = .55 + rnd() * .4; if (o || s.pave === 'gravel' && s.w < 4) blob(k, p[0], p[1], R, '0,0,0', a); } } // grass creeps in from the sides, and down the middle of narrow lanes only
      for (let u = 4; u < L; u += 5 + rnd() * 8) { // repairs, puddles, stains, horse droppings and spilled earth
        const p = s.rs[Math.min(s.rs.length - 1, u / 6 | 0)], a = (rnd() - .5) * 2 * w, x = p.x - Math.sin(p.h) * a + Math.cos(p.h) * rnd() * 5, z = p.z + Math.cos(p.h) * a + Math.sin(p.h) * rnd() * 5, r = rnd();
        if (r < .24 && !loose(s)) { e.save(); e.translate(x, z); e.rotate(p.h + (rnd() - .5) * .2); e.globalCompositeOperation = 'source-over'; const pw = 1 + rnd() * 3.4, ph = .8 + rnd() * 1.6; e.fillStyle = s.pave === 'sett' ? `rgb(0,${60 + rnd() * 120 | 0},0)` : '#f00'; e.fillRect(-pw / 2, -ph / 2, pw, ph); e.restore(); g.save(); g.translate(x, z); g.rotate(p.h); g.fillStyle = rnd() < .5 ? 'rgba(70,66,58,.35)' : 'rgba(170,164,150,.30)'; g.fillRect(-pw / 2, -ph / 2, pw, ph); g.restore(); } else if (r < .36 && s.pave !== 'sett' && s.pave !== 'even') { const R = .5 + rnd() * .9; blob(g, x, z, R * 1.5, '196,186,160', .35); blob(g, x, z, R, '38,34,28', .75); blob(e, x, z, R * .8, '0,200,150', .8); } // potholes
        else if (r < .52) { const n = 2 + rnd() * 4 | 0, R = .6 + rnd() * 1.5, sgn = Math.sign(a) || 1, q = loose(s) ? .78 * sgn : sgn * (w - .5 - rnd() * .9), bx = p.x - Math.sin(p.h) * q, bz = p.z + Math.cos(p.h) * q; for (let i = 0; i < n; i++) { const d = (i - n / 2) * R * .75; blob(e, bx + Math.cos(p.h) * d, bz + Math.sin(p.h) * d, R * (.6 + rnd() * .6), '0,0,255', .75); } }
        else if (r < .8) blob(g, x, z, .5 + rnd() * 2.6, rnd() < .7 ? '46,40,32' : '184,172,146', .25 + rnd() * .25); else blob(e, x, z, .6 + rnd() * 1.6, '0,255,0', .7);
      }
    }
    }; lay(STREETS, rnd); if (!o.streets) { lay(NR.south.border, U.rng(6)); const m = NR.squares.market, q = U.rng(7); for (const [c, s] of [[k, '#f00'], [e, 'rgb(0,60,0)']]) { c.fillStyle = s; c.beginPath(); m.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.closePath(); c.fill(); } for (let i = 0; i < 260; i++) { const x = U.lerp(m[0][0], m[2][0], q()), z = U.lerp(m[0][1], m[4][1], q()); if (U.inside(x, z, m)) blob(e, x, z, 1 + q() * 4, '0,255,0', .7); } } if (o.over) o.over({ path, blob, g, k, e });
    if (!o.streets) for (const s of NR.suburb.streets()) if (s.pts[0][0] < X0 + WX + 40) { path(k, s.pts, s.w * 2, '#00f'); path(e, s.pts, s.w * 1.4, 'rgb(0,40,0)'); } if (!o.streets) { path(k, NR.suburb.path(), 2.6, '#00f'); { const p = NR.toWorld([2700, 2300]), q = NR.toWorld([2776, 2330]); path(e, [p, [q[0], U.lerp(p[1], q[1], .3)]], 34, 'rgb(0,120,0)'); for (let i = 0; i < 60; i++) { const a = (i * .618) % 1, b = (i * .371) % 1; blob(e, U.lerp(p[0], q[0] + 40, a), U.lerp(p[1], q[1], b), 12, '0,255,0', .6); } } } // side streets and the sawmill yard
    for (const h of houses) if (!h.res) { g.save(); g.translate(h.x, h.z); g.rotate(h.h); g.shadowColor = 'rgba(18,16,12,.85)'; g.shadowBlur = 9; g.fillStyle = 'rgba(40,36,30,1)'; g.fillRect(-h.w / 2, -h.d / 2, h.w, h.d); g.restore(); } // occlusion along the house fronts
    const map = tex(mc, false, false), mask = tex(kc, false, false), mask2 = tex(sc, false, false); map.flipY = mask.flipY = mask2.flipY = false; const [tA, tN] = NR.tex.arrays(PV.LAYERS), pave = PV.map({ X0, Z0, WX, WZ }, near, o.streets ? 23 : 24);
    let geo = o.geo; if (!geo) { geo = new THREE.BufferGeometry(); const pos = new Float32Array(NX * NZ * 3), uv = new Float32Array(NX * NZ * 2), idx = new Uint32Array((NX - 1) * (NZ - 1) * 6); let q = 0;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const n = j * NX + i; pos.set([X0 + i * C, G[n], Z0 + j * C], n * 3); uv.set([i * C / WX, j * C / WZ], n * 2); if (i < NX - 1 && j < NZ - 1) { idx.set([n, n + NX, n + 1, n + 1, n + NX, n + NX + 1], q); q += 6; } }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals(); }
    // The ground is one surface: six stone and earth textures mixed by the painted masks. Returns colour, (roughness, shading), relief
    const { vec4, texture } = TSL, layer = (t) => { const n = texture(t); return { sample: (v) => ({ grad: (x, y) => n.sample(v.xy).depth(TSL.int(v.z)).grad(x, y) }) }; }, mat = new THREE.MeshStandardNodeMaterial({ metalness: 0, roughness: 1, envMapIntensity: .8 });
    const { wet: WET, snow: SNW, rain: RN, t: TM } = NR.wx, G3 = NR.glsl(PV.glsl + `float hr(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      vec2 rings(vec2 p){vec2 s=vec2(0.);for(int k=0;k<2;k++){float o=float(k);vec2 q=p*(2.3+o)+o*vec2(.5,.37),i=floor(q);float a=hr(i+o*17.),ph=fract(TM*(1.1+.6*a)+a*7.);vec2 e=fract(q)-.5-(vec2(hr(i+3.1),hr(i+7.7))-.5)*.4;float d=length(e),v=(d-ph*.34)*30.;s+=e/max(d,.01)*sin(v)*exp(0.-v*v*.10)*(1.-ph)*step(d,.42);}return s*.55;} // rings where drops fall
      mat3 gnd(vec2 uvm,vec2 w,float py){
        vec3 m1=texture(tMask,uvm).rgb, m2=texture(tM2,uvm).rgb; vec3 mac=texture(tMap,uvm).rgb*2.;
        vec2 dx=dFdx(w),dy=dFdy(w); float n1=textureGrad(tA,vec3(w/23.,5.),dx/23.,dy/23.).a, n2=textureGrad(tA,vec3(w.yx/7.3,5.),dx.yx/7.3,dy.yx/7.3).a; vec4 PS=textureLod(tP,uvm+(vec2(n1,n2)-.5)*vec2(${(1.5 / WX).toFixed(7)},${(1.5 / WZ).toFixed(7)}),0.); mat3 pv=pave(PS,m1); m1=pv[0]; vec2 kr=pv[1].xy,kb=pv[2].xy; vec3 tn=shade(PS); float an=PS.a*6.28318*step(PS.r,.8),ca=cos(an),sa=sin(an); vec2 wr=vec2(ca*w.x+sa*w.y,ca*w.y-sa*w.x),dxr=vec2(ca*dx.x+sa*dx.y,ca*dx.y-sa*dx.x),dyr=vec2(ca*dy.x+sa*dy.y,ca*dy.y-sa*dy.x); float yard=clamp(m2.g*(.35+1.3*n1),0.,1.), wG=max(0.,1.-m1.r-m1.g-m1.b); vec4 W4=vec4(m1.r,m1.g,m1.b,wG);
        float WT=WET;if(RN>0.){WT=WET*(.88+.24*n1);} vec4 z=vec4(0.),up=vec4(.5,.5,.8,1.),A=z,N=up,a2=z,b2=up,a3=z,b3=up,a4=z,b4=up,a5=z,b5=up; // only the layers that show here
        if(m1.r>.01){A=textureGrad(tA,vec3(wr/kr.y,kr.x),dxr/kr.y,dyr/kr.y);N=textureGrad(tN,vec3(wr/kr.y,kr.x),dxr/kr.y,dyr/kr.y);vec2 nq=N.xy-.5;N.x=ca*nq.x-sa*nq.y+.5;N.y=sa*nq.x+ca*nq.y+.5;A.rgb=A.rgb*tn;}
        if(m1.g>.01){a2=textureGrad(tA,vec3(w/4.,2.),dx/4.,dy/4.);b2=textureGrad(tN,vec3(w/4.,2.),dx/4.,dy/4.);}
        if(m1.b>.01){a3=textureGrad(tA,vec3(w/kb.y,kb.x),dx/kb.y,dy/kb.y);b3=textureGrad(tN,vec3(w/kb.y,kb.x),dx/kb.y,dy/kb.y);a3.rgb=a3.rgb*tn;}
        if(wG>.01){a4=textureGrad(tA,vec3(w/3.1,4.),dx/3.1,dy/3.1);b4=textureGrad(tN,vec3(w/3.1,4.),dx/3.1,dy/3.1);}
        if(m2.g>.02){a5=textureGrad(tA,vec3(w/2.7,5.),dx/2.7,dy/2.7);b5=textureGrad(tN,vec3(w/2.7,5.),dx/2.7,dy/2.7);}
        float ye=smoothstep(.25,.55,yard+(.5-a4.a)*.3)*step(.02,m2.g); vec4 gA=mix(a4,a5,ye),gN2=mix(b4,b5,ye);
        vec4 hb=W4*(.35+vec4(A.a,a2.a,a3.a,gA.a)); float tp=max(max(hb.x,hb.y),max(hb.z,hb.w)); hb=max(hb-tp+.10,vec4(0.)); hb=hb/dot(hb,vec4(1.));
        vec4 al=A*hb.x+a2*hb.y+a3*hb.z+gA*hb.w, nr=N*hb.x+b2*hb.y+b3*hb.z+gN2*hb.w; vec3 c=al.rgb*al.rgb;
        float kd=(1.-wG)*(1.-m1.b)*smoothstep(-.10,.16,m2.g*(.5+1.1*n2)-al.a*.85); kd*=step(.02,m2.g); c=mix(c,a5.rgb*a5.rgb,kd*.92); nr=mix(nr,b5,kd*.75);
        c=c*mac*(.74+.5*n1)*(.84+.32*n2)*vec3(1.+.10*(n2-.45),1.,1.-.12*(n1-.45));
        float pu=m2.b*(.62+.75*n2)+WT*(1.-wG)*(.95*smoothstep(.385,.50,n2*.65+n1*.35)+.10); float damp=max(smoothstep(.06,.5,pu),WT*.92), wet=smoothstep(.0,.10,pu-.30-al.a*.34);
        c*=mix(1.,.52,damp); c=mix(c,vec3(.028,.024,.018),wet*.8); vec2 nx=(nr.xy*2.-1.)*(1.-wet*.985)*(1.-.45*WT);
        if(RN>0.){float dd=length(dx)+length(dy);if(dd<.06&&wet>.02){nx+=rings(w)*wet*RN*(1.-dd/.06);}}
        float sn=0.;if(SNW>0.){float lm=dot(mac,vec3(.333)),road=(1.-wG)*(1.-m1.g),n3=textureGrad(tA,vec3(w/1.9,5.),dx/1.9,dy/1.9).a;sn=clamp(mix(1.25,smoothstep(.50,1.02,lm)*.95+.10,road)+(n2-.5)*.9+(n3-.5)*.55-al.a*.55*road,0.,1.)*SNW;sn=smoothstep(.25,.62,sn);
          c=mix(c*mix(1.,.62,road*SNW),vec3(.60,.64,.70)*(.80+.30*n3)*mix(1.,.72,road*(1.-sn*.6)),sn);nx=mix(nx,vec2(n3-.5,n1-.5)*.5,sn);nr.b=mix(nr.b,.86,sn);wet*=1.-sn;}
        float mu=(1.-smoothstep(.15,1.3,py+n2*1.1-.35))*step(m1.r+m1.g+m1.b,.5); c=mix(c,vec3(.088,.072,.048)*(.55+.9*n1),mu*.9);damp=max(damp,mu*(1.-smoothstep(.0,.5,py))); // mud at the waterline
        return mat3(c,vec3(clamp(mix(mix(nr.b,nr.b*mix(.62,.22,WT),damp*(1.-sn)),.035,wet),.03,1.),mix(nr.a,1.,wet),0.),vec3(nx.x,0.,nx.y));}`, { tMap: texture(map), tMask: texture(mask), tM2: texture(mask2), tP: texture(pave), tA: layer(tA), tN: layer(tN), WET, SNW, RN, TM }).gnd(TSL.uv(), TSL.positionWorld.xz, TSL.positionWorld.y).toVar();
    mat.colorNode = vec4(o.streets ? NR.south.rock(G3.element(0)) : G3.element(0), 1); mat.roughnessNode = G3.element(1).x; mat.aoNode = G3.element(1).y.mul(NR.wx.under(TSL.positionWorld)); mat.wx = null; mat.normalNode = TSL.cameraViewMatrix.mul(vec4(TSL.normalWorldGeometry.add(G3.element(2).mul(1.15)), 0)).xyz.normalize();
    const GROUND = Math.round(190 / C / 4) * 4 * C, fine = { ...geo.attributes }; let town0 = null; const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; for (const g of [geo, o.low]) if (g) { m.geometry = g; const gm = o.streets ? NR.chunk(m, 320, X0, Z0) : NR.chunk(m, GROUND, X0, Z0); if (!town0) town0 = gm; gm.traverse(q => { q.userData.flat = true; if (g !== geo) q.userData.low = q.userData.noMirror = q.userData.noBake = true; }); scene.add(gm); if (g !== geo) { const a = o.whole = new THREE.Mesh(g, mat); a.receiveShadow = true; a.visible = false; a.userData.flat = a.userData.noMirror = a.userData.noBake = true; scene.add(a); } } // low: the same ground with few points, for far away
    if (!o.geo) { // the town's ground: every fourth point beyond 330 m, except along the river, where it shows in the water
      const K4 = 4, I = [], a = (i, j) => Math.min(j, NZ - 1) * NX + Math.min(i, NX - 1); for (let j = 0; j < NZ - 1; j += K4) for (let i = 0; i < NX - 1; i += K4) { const p = a(i, j), q = a(i + K4, j), u = a(i, j + K4), v = a(i + K4, j + K4); I.push(p, u, q, q, u, v); }
      const g = new THREE.BufferGeometry(); for (const k in fine) g.setAttribute(k, fine[k]); g.setIndex(I); const mid = (e) => { e.geometry.computeBoundingBox(); return e.geometry.boundingBox.getCenter(new THREE.Vector3()); }, lm = new THREE.Mesh(g, mat); lm.receiveShadow = true; const lows = NR.chunk(lm, GROUND, X0, Z0), key = (c) => Math.floor((c.x - X0) / GROUND) + ',' + Math.floor((c.z - Z0) / GROUND), by = {}; for (const e of lows.children) by[key(mid(e))] = e;
      for (const e of town0.children) { const c = mid(e), l = by[key(c)]; if (!l || RIVER.some(p => Math.hypot(p[0] - c.x, p[1] - c.z) < GROUND * 1.2)) continue; l.userData.flat = l.userData.low = l.userData.noMirror = l.userData.noBake = true; l.visible = false; scene.add(l); NR.lod(scene, c.x, c.z, 330, 1e9, [e], [l]); } }
  }

  const LAND = { ground: sampleG, bounds: W.bounds, river: RIVER, south: NR.south };
  W.build = (scene, sun) => {
    buildHeights();
    for (const k of ['plain', 'fac', 'roof', 'stone', 'fort', 'plast', 'art', 'wood']) bl[k] = new B();
    town = NR.town({ bl, rgb, frame, box, drum, wall, foot, claim, ground: sampleG, rnd, houses });
    NR.yards.kit({ bl, B, frame, box, drum, claim, fits, houses, ground: sampleG, face: town.face, town });
    NR.green.setup({ B, box, frame, drum, claim, overlap, face: town.face, ground: sampleG, houses, river: RIVER, riverDist: (x, z) => U.polyDist(x, z, RIVER) });
    const pic = tex(NR.keyAtlas(), true, false);
    landmarks(); NR.squares.reserve(claim, houses); NR.keyBuildings({ bl, rgb, frame, claim, corners, fits, house, houses, spire, ground: sampleG, dormer: town.dormer }); NR.squares.build({ bl, B, frame, box, drum, claim, houses, ground: sampleG, town, W }); placeHouses(); NR.streetPlates({ bl, frame, houses, W }); { const keep = dice; dice = U.rng(81); NR.suburb.near({ bl, box, drum, frame, claim, fits, houses, town, ground: sampleG }); dice = U.rng(1884); NR.south.near({ bl, box, drum, lathe, spire, wall, rgb, frame, B, claim, corners, overlap, fits, houses, town, ground: sampleG }); dice = keep; } NR.signs.near({ bl, B, box, drum, frame, claim, overlap, houses, ground: (x, z) => W.ground(x, z), sd: W.streetSD, face: town.face }); edges(); NR.signs.shops(); const LK = { ...LAND, bl, box, frame, B, face: town.face, streetSD: W.streetSD }, sh = NR.riverside({ ...LK, bounds: NR.south.whole }); PV.litter({ B: bl.plain, streets: STREETS, ground: sampleG, sd: W.streetSD, box, frame, tri: (b, p, q, t, c) => town.face(b, [p, q, t], [[0, 0], [1, 0], [0, 1]], c, [0, 1, 0]) }); const n0 = scene.children.length; ground(scene); const n1 = scene.children.length; trees(scene); const n2 = scene.children.length; poles(scene); poles(NR.south.box, SOUTH.filter(s => s.e && s.w > 4.5 && !s.trees), .75);
    const X = NR.tex, face = (t, o = {}) => { const c = t.image; return NR.wx.windows(X.weather(new THREE.MeshStandardNodeMaterial({ map: t, ...X.derive(t, c.width, c.height), vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: .8 }), o), o.panes); };
    const { vec3, mix, smoothstep, vertexColor, positionWorld: P } = TSL, wn = X.wn.wn, one = vec3(1);
    const fac = face(tex(town.atlas(), true, false), { solid: true, panes: true, tint: (b) => b.rgb.mul(mix(one, vertexColor().rgb, smoothstep(.6, .95, b.a))) }); // house colour only where the atlas says "wall"
    // castle rubble: small stones, with old lime render left in patches
    const st3 = X.set('stone'), su = TSL.uv().mul(1.7), lime = smoothstep(.44, .60, wn(P.mul(.17)).mul(.45).add(wn(P.mul(.6).add(9)).mul(.33)).add(wn(P.mul(2.7)).mul(.22))).toVar(), fort = X.weather(new THREE.MeshStandardNodeMaterial({ vertexColors: true, metalness: 0, roughness: 1, envMapIntensity: .75 }), { tint: () => mix(TSL.texture(st3.map, su).rgb.mul(.92), vec3(.60, .565, .49).mul(wn(P.mul(5)).mul(.28).add(.86)), lime.mul(.82)).mul(vertexColor().rgb) });
    fort.roughnessNode = TSL.texture(st3.roughnessMap, su).g; fort.normalNode = mix(TSL.normalMap(TSL.texture(st3.normalMap, su)), TSL.normalViewGeometry, lime.mul(.55).add(.30)).normalize();
    town.mats = {
 plain: X.weather(new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .88, envMapIntensity: .7 })), wood: X.std('wood') };
    NR.south.mats({ face: (c, o) => face(tex(c, true, true), o), fac, plain: town.mats.plain, wood: town.mats.wood }); const n3 = scene.children.length; for (const m of [bl.plain.mesh(town.mats.plain),
 bl.fac.mesh(fac), bl.roof.mesh(X.std('roof')), bl.stone.mesh(X.std('stone')), bl.fort.mesh(fort), bl.plast.mesh(X.std('plaster')), bl.wood.mesh(town.mats.wood),
      bl.art.mesh(town.mats.art = NR.wx.windows(X.weather(new THREE.MeshStandardNodeMaterial({ map: pic, ...X.derive(pic, pic.image.width, pic.image.height), vertexColors: true, alphaTest: .5, roughness: 1, envMapIntensity: .8 }))))]) { if (m.material === town.mats.art) m.castShadow = false; scene.add(NR.chunk(m, 150)); } NR.squares.place(scene, town.mats); NR.yards.place(scene, town.mats); NR.signs.place(scene); NR.green.place(scene, town.mats);
    LAND.town = NR.suburb.far(scene, { B, town, box, drum, lathe, frame, wall, claim, overlap, height: NR.landHeight(LAND), streetSD: W.streetSD, river: RIVER, houses: houses.filter(h => h.x > X0 + WX - 90 && !h.south), bounds: W.bounds, want: (x) => x > NR.toWorld([2826, 0])[0], mats: { plain: town.mats.plain, wood: town.mats.wood, fac, roof: X.std('roof') } }); NR.land(scene, LAND);
    W.solids = [...scene.children.slice(n0, n1), ...scene.children.slice(n3)]; W.treeMeshes = scene.children.slice(n1, n2); W.solidClaims = houses.filter(h => !h.res && !h.small && !h.south); W.southClaims = houses.filter(h => h.south && !h.res && !h.small); // for light.js
    NR.south.build(scene, { B, town, box, drum, lathe, frame, wall, claim, overlap, spire, rgb, streetSD: W.streetSD, river: RIVER, houses, height: LAND.height, ground: sampleG, paint: (o) => ground(NR.south.box, o) });
    NR.crowd(scene, town.people, sampleG); const st = town.stacks.filter((_, i) => i % 5 === 0), at = (x, y, h) => { const p = NR.toWorld([x, y]); return [p[0], sampleG(...p) + h, p[1]]; };
    W.ambient = NR.ambient(scene, st, [at(2529, 2216, 34), at(2569, 2223, 30), at(2491, 2394, 48), at(2743, 2400, 30)], [[2690, 2200], [2660, 2320], [2720, 2060], [2790, 2200], [2640, 2440]].map(p => { const q = NR.toWorld(p); return [q[0], 11, q[1]]; }), town.stacks.filter((_, i) => i % 5 === 2 || i % 5 === 4)); W.life = (g, s) => town.life(g, s, s.def.south ? [...STREETS, ...SOUTH] : STREETS); W.streets = [...STREETS, ...SOUTH]; W.town = town;
    W.houseAt = (x, z) => houses.near(x, z, 0).find(q => !q.res && !q.small && Math.abs((x - q.x) * Math.cos(q.h) + (z - q.z) * Math.sin(q.h)) < q.w / 2 && Math.abs((z - q.z) * Math.cos(q.h) - (x - q.x) * Math.sin(q.h)) < q.d / 2);
    // tops of ground and houses on a coarse grid, to tell quickly whether the river is in view
    const TC = 4, tx = Math.ceil(WX / TC), tz = Math.ceil(WZ / TC), tops = new Float32Array(tx * tz); for (let j = 0; j < tz; j++) for (let i = 0; i < tx; i++) tops[j * tx + i] = sampleG(X0 + (i + .5) * TC, Z0 + (j + .5) * TC); for (const h of W.solidClaims) { const c = Math.cos(h.h), s = Math.sin(h.h), y = h.ey || sampleG(h.x, h.z) + 7; for (let a = -h.w / 2 + 1; a <= h.w / 2; a += 3) for (let b = -h.d / 2 + 1; b <= h.d / 2; b += 3) { const i = (h.x + a * c - b * s - X0) / TC | 0, j = (h.z + a * s + b * c - Z0) / TC | 0; if (i >= 0 && j >= 0 && i < tx && j < tz) tops[j * tx + i] = Math.max(tops[j * tx + i], y); } }
    const cr = (a, b, t) => [U.lerp(bA[0], bB[0], t) + bD[1] * a, U.lerp(bA[1], bB[1], t) - bD[0] * a], piers = W.bridge.piers.map(t => [...cr(BR.w + 2, 0, t), bD[1], -bD[0], 2.3]);
    W.river = NR.river(scene, { ...LK, ...LAND, ...sh, bounds: NR.south.whole, piers, sun, show: [...W.solids, ...W.treeMeshes, NR.south.box], tops: (x, z) => { if (z > Z1) return NR.south.tops(x, z); const i = (x - X0) / TC | 0, j = (z - Z0) / TC | 0; return x < X0 || z < Z0 || i >= tx || j >= tz ? 0 : tops[j * tx + i]; } });
    NR.kreenholm.water(NR.south.box, NR.waterKit); NR.wx.build(scene, { streets: [...STREETS, ...SOUTH], houses, height: W.height, sd: W.streetSD, lanterns: town.lanterns, bounds: NR.south.whole });
  };

  // ---------- rally stage: smoothed line, corridor, notes, bales ----------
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
