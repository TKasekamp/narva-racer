// Terrain, streets, houses and landmarks, all generated from data.js.
(function () {
  const U = NR.U, M = NR.MAP, S = M.S, W = NR.world = {};
  const rnd = U.rng(1929);
  const STREETS = NR.STREETS.map(s => ({ ...s, pts: s.p.map(NR.toWorld) }));
  STREETS.forEach(s => { s.rs = U.resample(s.pts, 6); const e = s.pts[s.pts.length - 1]; s.rs.push({ x: e[0], z: e[1], s: s.rs[s.rs.length - 1].s + 3, h: s.rs[s.rs.length - 1].h }); });
  const SEGS = [];
  STREETS.forEach(s => { for (let i = 1; i < s.pts.length; i++) SEGS.push({ a: s.pts[i - 1], b: s.pts[i], w: s.w, st: s }); });
  const RIVER = NR.RIVER.map(NR.toWorld);
  W.streets = STREETS;

  // Signed distance to the nearest street edge, positive inside a street.
  W.streetSD = (x, z) => {
    let m = -1e9;
    for (let i = 0; i < SEGS.length; i++) { const g = SEGS[i], d = g.w - U.segDist(x, z, g.a, g.b); if (d > m) m = d; }
    return m;
  };
  W.streetAt = (x, z) => { let m = -2, n = null; for (const g of SEGS) if (g.st.n) { const d = g.w - U.segDist(x, z, g.a, g.b); if (d > m) { m = d; n = g.st.n; } } return n; };

  // ---------- heights ----------
  const HP = NR.HEIGHTS.map(h => [...NR.toWorld(h), h[2]]);
  const base = (x, z) => { let a = 0, b = 0; for (const p of HP) { const d = (x - p[0]) ** 2 + (z - p[1]) ** 2 + 60, w = 1 / (d * Math.sqrt(d)); a += w * p[2]; b += w; } return a / b; };
  const C = 2.5, X0 = (M.x0 - M.OX) * S, Z0 = (M.y0 - M.OY) * S, WX = (M.x1 - M.x0) * S, WZ = (M.y1 - M.y0) * S;
  const NX = Math.floor(WX / C) + 1, NZ = Math.floor(WZ / C) + 1;
  const G = new Float32Array(NX * NZ);
  W.bounds = { X0, Z0, WX, WZ };
  const BR = STREETS.find(s => s.bridge), bA = BR.pts[0], bB = BR.pts[1], bL = Math.hypot(bB[0] - bA[0], bB[1] - bA[1]), bD = [(bB[0] - bA[0]) / bL, (bB[1] - bA[1]) / bL];
  let bY0, bY1;
  const sampleG = (x, z) => {
    const fx = U.clamp((x - X0) / C, 0, NX - 1.001), fz = U.clamp((z - Z0) / C, 0, NZ - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * NX + i;
    return (G[k] * (1 - u) + G[k + 1] * u) * (1 - v) + (G[k + NX] * (1 - u) + G[k + NX + 1] * u) * v;
  };
  W.ground = sampleG;
  W.height = (x, z) => { // what a wheel stands on
    const t = (x - bA[0]) * bD[0] + (z - bA[1]) * bD[1], l = Math.abs(-(x - bA[0]) * bD[1] + (z - bA[1]) * bD[0]);
    if (t > 0 && t < bL && l < BR.w + 1.5) return U.lerp(bY0, bY1, t / bL);
    return sampleG(x, z);
  };
  function buildHeights() {
    const acc = new Float32Array(NX * NZ), wt = new Float32Array(NX * NZ);
    for (const s of STREETS) {
      if (s.bridge) continue;
      let ys = s.rs.map(p => base(p.x, p.z));
      for (let k = 0; k < 2; k++) ys = ys.map((y, i) => (ys[Math.max(0, i - 1)] + 2 * y + ys[Math.min(ys.length - 1, i + 1)]) / 4);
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
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, x = X0 + i * C, z = Z0 + j * C;
      let h = (acc[k] + .08 * base(x, z)) / (wt[k] + .08);
      if (U.inside(x, z, RIVER)) h = U.lerp(Math.min(h, 2.2), -2.5, U.smooth(0, 7, U.polyDist(x, z, RIVER)));
      G[k] = h;
    }
    bY0 = sampleG(...bA); bY1 = sampleG(...bB);
  }

  // ---------- textures ----------
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c, srgb = true, rep = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const grey = (v) => { v = Math.round(v); return `rgb(${v},${v},${v})`; };
  function noiseTex(n, lo, hi, dots, size) {
    const c = canvas(n, n), g = c.getContext('2d'); g.fillStyle = grey((lo + hi) / 2); g.fillRect(0, 0, n, n);
    for (let i = 0; i < dots; i++) { g.fillStyle = grey(U.lerp(lo, hi, rnd())); g.globalAlpha = .6; const x = rnd() * n, y = rnd() * n, r = size * (.4 + rnd()); for (const ox of [0, -n, n]) for (const oy of [0, -n, n]) { g.beginPath(); g.arc(x + ox, y + oy, r, 0, 7); g.fill(); } }
    return tex(c, false);
  }
  function cobbleTex() {
    const n = 512, c = canvas(n, n), g = c.getContext('2d'); g.fillStyle = grey(62); g.fillRect(0, 0, n, n);
    const k = 16, q = n / k;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
      const x = (i + .5 + (j % 2) * .5) * q + (rnd() - .5) * 6, y = (j + .5) * q + (rnd() - .5) * 6, rx = q * (.4 + rnd() * .09), ry = q * (.37 + rnd() * .1), v = 105 + rnd() * 60, a = rnd() * 3;
      for (const ox of [0, -n]) for (const oy of [0, -n, n]) { g.fillStyle = grey(v); g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, a, 0, 7); g.fill(); g.fillStyle = grey(v + 28); g.beginPath(); g.ellipse(x + ox - 2, y + oy - 3, rx * .6, ry * .55, a, 0, 7); g.fill(); }
    }
    return tex(c, false);
  }
  function slabTex() {
    const n = 256, c = canvas(n, n), g = c.getContext('2d');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { g.fillStyle = grey(128 + rnd() * 34); g.fillRect(i * 86 + (j % 2) * 43, j * 64, 84, 62); g.fillRect(i * 86 + (j % 2) * 43 - 258, j * 64, 84, 62); }
    return tex(c, false);
  }
  const drawWindow = (g, x, y, w, h, o) => {
    g.fillStyle = '#fbf6e8'; g.fillRect(x - 9, y - 9, w + 18, h + 18);
    g.fillStyle = 'rgba(70,55,35,.35)'; g.fillRect(x - 12, y + h + 9, w + 24, 5);
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, o.lit ? '#ffd98a' : '#5c6c74'); gr.addColorStop(1, o.lit ? '#c98f3c' : '#20282d'); g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = '#e9e2cf'; g.fillRect(x + w / 2 - 3, y, 6, h); for (const f of [.36, .68]) g.fillRect(x, y + h * f - 2, w, 4);
    if (o.shut) { g.fillStyle = o.shut; g.fillRect(x - 34, y - 3, 28, h + 6); g.fillRect(x + w + 6, y - 3, 28, h + 6); }
  };
  const plaster = (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { const v = 205 + rnd() * 50 | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 12},.22)`; g.fillRect(rnd() * w, rnd() * h, 10 + rnd() * 60, 6 + rnd() * 40); } };
  function upperTex() { // 4 bays x 2 floors
    const c = canvas(1024, 512), g = c.getContext('2d'); plaster(g, 1024, 512);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) drawWindow(g, i * 256 + 85, j * 256 + 62, 86, 132, { lit: rnd() < .12, shut: null });
    return tex(c);
  }
  function groundTex() { // 8 bays: windows, arched doors and three shopfronts
    const c = canvas(2048, 256), g = c.getContext("2d"); plaster(g, 2048, 256);
    g.fillStyle = "rgba(95,85,72,.55)"; g.fillRect(0, 222, 2048, 34);
    const win = (i, s) => drawWindow(g, i * 256 + 85, 64, 86, 118, { shut: s });
    const door = (i, col) => { const x = i * 256; g.fillStyle = "#ded3ba"; g.fillRect(x + 62, 40, 132, 216); g.fillStyle = "#2c1f16"; g.beginPath(); g.moveTo(x + 80, 256); g.lineTo(x + 80, 110); g.arc(x + 128, 110, 48, Math.PI, 0); g.lineTo(x + 176, 256); g.fill(); g.fillStyle = col; g.fillRect(x + 90, 130, 32, 110); g.fillRect(x + 134, 130, 32, 110); g.fillStyle = "#d7b25a"; g.fillRect(x + 126, 186, 5, 8); };
    const shop = (i, name, col) => { const x = i * 256; g.fillStyle = col; g.fillRect(x + 26, 50, 204, 206); g.fillStyle = "#26302f"; g.fillRect(x + 38, 88, 112, 130); g.fillRect(x + 164, 88, 54, 168); g.fillStyle = "#e8d9b0"; g.fillRect(x + 34, 56, 188, 24); g.fillStyle = "#3a261a"; g.font = "bold 21px Georgia"; g.textAlign = "center"; g.fillText(name, x + 128, 75); };
    win(0, "#4c5d4c"); door(1, "#5b412c"); win(2, "#6a4b36"); shop(3, "KAUBAMAJA", "#54382a"); win(4, null); door(5, "#3f5248"); shop(6, "KOHVIK", "#3c4a3e"); win(7, "#5a5f66");
    return tex(c);
  }
  function roofTex() {
    const n = 256, c = canvas(n, n), g = c.getContext('2d'); g.fillStyle = grey(150); g.fillRect(0, 0, n, n);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = grey(185 + rnd() * 65); g.fillRect(i * 32 + 1, j * 32, 29, 27); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(i * 32, j * 32 + 27, 32, 5); }
    return tex(c);
  }
  function stoneTex() {
    const n = 512, c = canvas(n, n), g = c.getContext('2d'); g.fillStyle = grey(175); g.fillRect(0, 0, n, n);
    for (let j = 0; j < 16; j++) { let x = -rnd() * 40; while (x < n) { const w = 26 + rnd() * 52; g.fillStyle = grey(190 + rnd() * 60); g.fillRect(x, j * 32, w - 2, 30); x += w; } }
    return tex(c);
  }

  // ---------- geometry builder ----------
  class B {
    constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
    quad(a, b, c, d, uv, col) { this.tri(a, b, c, [uv[0], uv[1], uv[2]], col); this.tri(a, c, d, [uv[0], uv[2], uv[3]], col); }
    tri(a, b, c, uv, col) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(x, y, z); this.c.push(col[0], col[1], col[2]); }
      for (const q of uv) this.u.push(q[0], q[1]);
    }
    mesh(mat, shadow = true) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = shadow; return m;
    }
  }
  W.B = B;
  const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const frame = (cx, cz, h) => { const c = Math.cos(h), s = Math.sin(h); return (lx, y, lz) => [cx + lx * c - lz * s, y, cz + lx * s + lz * c]; };
  // Walls are wound so that normals point outwards.
  const wall = (b, a, c, y0, y1, uv, col) => b.quad([c[0], y0, c[2]], [a[0], y0, a[2]], [a[0], y1, a[2]], [c[0], y1, c[2]], [[uv[0], uv[2]], [uv[1], uv[2]], [uv[1], uv[3]], [uv[0], uv[3]]], col);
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
  const WALLS = ['#efe6d2', '#f3ecdc', '#e8d6ac', '#e6c98a', '#d9b98e', '#e3c3ad', '#d8d6c4', '#c9cdb8', '#eee4cb', '#dcc7a0', '#cfb9a4'].map(rgb);
  const ROOFS = ['#b5532f', '#a84a2c', '#c0623a', '#8f3f28', '#6b3a2a', '#5a4538', '#4c4b4c', '#9c4a30', '#b85a34'].map(rgb);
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
    return !houses.some(q => overlap(o, q));
  };

  // A house: local +z faces the street, eaves along x (or gable to the street if o.gable).
  function house(o) {
    const f = frame(o.x, o.z, o.h), w = o.w / 2, d = o.d / 2, gy = o.c.map(p => sampleG(p[0], p[2]));
    const y0 = Math.min(...gy) - .6, y1 = Math.max(...gy) + .15, F = 3.15, fl = o.floors, ey = y1 + fl * F, col = o.col || WALLS[rnd() * WALLS.length | 0], rc = o.roof || ROOFS[rnd() * ROOFS.length | 0];
    const P = [f(-w, 0, -d), f(w, 0, -d), f(w, 0, d), f(-w, 0, d)], L = [o.w, o.d, o.w, o.d];
    box(bl.plain, f, -w - .06, w + .06, -d - .06, d + .06, y0, y1 + .45, [.42, .4, .37], 4, false);
    for (let i = 0; i < 4; i++) {
      const bays = Math.max(1, Math.round(L[i] / 2.9)) / 4, off = (rnd() * 4 | 0) / 4, off2 = (rnd() * 8 | 0) / 8;
      wall(bl.ground, P[i], P[(i + 1) % 4], y1, y1 + F, [off2, off2 + bays / 2, 0, 1], i % 2 && !o.gable ? col.map(v => v * .96) : col);
      if (fl > 1) wall(bl.upper, P[i], P[(i + 1) % 4], y1 + F, ey, [off, off + bays, 0, (fl - 1) / 2], col);
    }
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
    for (let i = 0; i < nch; i++) { const a = (rnd() - .5) * along * 1.1, q = R(a, 0, across * .25 * (rnd() < .5 ? 1 : -1)); box(bl.plain, frame(q[0], q[2], o.h), -.4, .4, -.4, .4, ey + rh * .6, ry + .9, [.55, .36, .28]); }
    if (!g && !o.big && fl < 3 && rnd() < .5) for (const a of o.w > 13 ? [-w * .45, w * .45] : [0]) { // dormers
      const zf = d * .62, yb = ey + rh * (1 - zf / d) - .2; box(bl.upper, f, a - .8, a + .8, d * .1, zf, yb, yb + 1.5, col, 2.9); box(bl.plain, f, a - .95, a + .95, d * .1, zf + .15, yb + 1.5, yb + 1.7, rc);
    }
    if (o.oriel) box(bl.upper, f, w - 2.4, w - .2, d, d + .001, y1 + F, y1 + F, col);
    o.ey = ey; o.ry = ry; o.y1 = y1; houses.push(o); return o;
  }

  // ---------- landmarks ----------
  function spire(cx, cz, y, r, col, dark) { // baroque helm: dome, lantern, dome, needle
    lathe(bl.plain, cx, cz, y, [[r * 1.15, 0], [r * 1.2, .5], [r * .95, r * .8], [r * .5, r * 1.25]], dark, 10);
    lathe(bl.plain, cx, cz, y + r * 1.25, [[r * .5, 0], [r * .5, r * 1.1]], col, 10);
    lathe(bl.plain, cx, cz, y + r * 2.35, [[r * .66, 0], [r * .5, r * .5], [r * .2, r * .9], [r * .1, r * 3.6], [0, r * 4]], dark, 8);
  }
  function landmarks() {
    const px = (x, y) => NR.toWorld([x, y]);
    // Town Hall (raekoda, no. 8 on the plan), facing east over Raekoja plats
    let [x, z] = px(2470.6, 2157);
    const th = claim(x, z, -Math.PI / 2, 27, 15); house(Object.assign(th, { floors: 3, col: rgb('#efe3c2'), roof: rgb('#96402a'), hip: true, big: true, steep: .95 }));
    { const f = frame(x, z, th.h), wht = [.97, .95, .88], dk = rgb('#39433f');
      for (const a of [-12.9, -8.6, -4.3, 4.3, 8.6, 12.9]) box(bl.plain, f, a - .45, a + .45, 7.4, 7.8, th.y1, th.ey - .2, wht);
      box(bl.plain, f, -1.9, 1.9, 7.4, 8.1, th.y1 + 1.2, th.y1 + 5.4, wht); box(bl.plain, f, -1.1, 1.1, 8.1, 8.15, th.y1 + 1.2, th.y1 + 4.3, rgb('#3d2a1c'));
      const base0 = th.ry - 2.5; box(bl.plain, f, -2.3, 2.3, -2.3, 2.3, base0, th.ry + 3, wht); spire(x, z, th.ry + 3, 2.2, wht, dk);
      for (let i = 0; i < 5; i++) box(bl.stone, f, -4.2 + i * .5, 4.2 - i * .5, 7.5, 10 - i * .35, th.y1 - 2, th.y1 - .1 + i * .26, [.75, .73, .68]); }
    // Obelisk on the square, tight to the south side so it stays off the racing line
    { const [ox, oz] = px(2492, 2167.6), y = sampleG(ox, oz), f = frame(ox, oz, 0); box(bl.stone, f, -1.1, 1.1, -1.1, 1.1, y - 1, y + 1.8, [.7, .62, .56]); drum(bl.plain, ox, oz, .85, .4, y + 1.8, y + 9, rgb('#a8705e'), 4); W.obelisk = [ox, oz]; }
    // Cathedral (30) with its tall round white tower beside Suur tänav
    const church = (cx, cy, h, w, d, o) => {
      const [ax, az] = px(cx, cy), q = claim(ax, az, h, w, d); q.c = corners(q); house(Object.assign(q, { floors: 3, big: true, steep: o.steep, col: o.col, roof: o.roof, hip: o.hip }));
      const f = frame(ax, az, h); for (const k of [-1, 1]) for (let i = 0; i < 5; i++) { const a = -w / 2 + (i + .5) * w / 5; box(bl.plain, f, a - w * .1 - .5, a - w * .1 + .5, Math.min(k * d / 2, k * (d / 2 + 1)), Math.max(k * d / 2, k * (d / 2 + 1)), q.y1 - 2, q.ey - 1.5, o.col); }
      return [q, f];
    };
    { const [q, f] = church(2529, 2216.5, .1, 34, 15, { steep: .7, col: rgb('#f1ebdb'), roof: rgb('#5d6664') }); let [tx, , tz] = f(-20.6, 0, 0); const y = sampleG(tx, tz), wh = rgb('#f4efe2');
      lathe(bl.plain, tx, tz, y - 1, [[3.7, 0], [3.3, 30], [3.9, 30.6], [3.9, 31.6], [3, 31.6], [2.9, 38]], wh, 18); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; box(bl.plain, frame(tx + Math.cos(a) * 2.75, tz + Math.sin(a) * 2.75, a), -.3, .3, -.5, .5, y + 32.5, y + 35.6, [.12, .13, .14]); }
      lathe(bl.plain, tx, tz, y + 37, [[3.4, 0], [2.6, 1.6], [1.2, 2.6], [.5, 9], [0, 13]], rgb('#4a5552'), 14); houses.push(claim(tx, tz, 0, 7.2, 7.2));
      lathe(bl.plain, q.x + 5, q.z, q.ry - 2, [[4, 0], [4, 4], [4.3, 4.4], [3.6, 6.6], [2, 8.2], [.5, 9], [.2, 12]], rgb('#dcd8ca'), 14); }
    // St John's (28): steep dark gable and slender tower
    { const [q, f] = church(2569.5, 2223, .08, 30, 13, { steep: 1.7, col: rgb('#e4dcc8'), roof: rgb('#45403c') }); const t = f(-18, 0, 0), y = sampleG(t[0], t[2]), g = frame(t[0], t[2], .08), c = claim(t[0], t[2], .08, 6.2, 6.2);
      box(bl.plain, g, -3.1, 3.1, -3.1, 3.1, y - 1.5, y + 27, rgb('#ded5bf')); for (const s of [-1, 1]) { box(bl.plain, g, -.7, .7, s * 3.12 - .02, s * 3.12 + .02, y + 21, y + 25, [.1, .1, .1]); box(bl.plain, g, s * 3.12 - .02, s * 3.12 + .02, -.7, .7, y + 21, y + 25, [.1, .1, .1]); } spire(t[0], t[2], y + 27, 3, rgb('#4a4440'), rgb('#2f322f')); houses.push(c); }
    // Hermann Castle
    const st = [.86, .84, .78], stone = (pts, h, th, y) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 12), hd = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (let k = 0; k < n; k++) { const t = (k + .5) / n, cx = U.lerp(a[0], b[0], t), cz = U.lerp(a[1], b[1], t), gy = y != null ? y : sampleG(cx, cz), f = frame(cx, cz, hd), hl = l / n / 2 + .1; box(bl.stone, f, -hl, hl, -th / 2, th / 2, Math.min(gy, sampleG(cx, cz)) - 5, gy + h, st, 6); houses.push(claim(cx, cz, hd, hl * 2, th));
        for (let m = -hl + 1; m < hl - .5; m += 2.4) box(bl.stone, f, m, m + 1.2, th / 2 - .5, th / 2, gy + h, gy + h + .9, st, 6); } } };
    { const [ax, az] = px(2502, 2402), y = sampleG(ax, az), f = frame(ax, az, -.18), O = [23, 19], I = [11, 8]; // convent house round a courtyard
      for (const [a, b, c, d] of [[-O[0], O[0], -O[1], -I[1]], [-O[0], O[0], I[1], O[1]], [-O[0], -I[0], -I[1], I[1]], [I[0], O[0], -I[1], I[1]]]) box(bl.stone, f, a, b, c, d, y - 4, y + 15, st, 6);
      const roof = rgb('#a5492c'); for (const k of [-1, 1]) { const z0 = k * O[1] + k * .6, z1 = k * I[1], zm = (z0 + z1) / 2; for (const s of [z0, z1]) { const q = [f(-O[0] - .5, y + 15, s), f(O[0] + .5, y + 15, s), f(O[0] + .5, y + 21, zm), f(-O[0] - .5, y + 21, zm)]; if (s > zm) bl.roof.quad(...q, [[0, 0], [18, 0], [18, 3], [0, 3]], roof); else bl.roof.quad(q[1], q[0], q[3], q[2], [[0, 0], [18, 0], [18, 3], [0, 3]], roof); }
        for (const e of [-1, 1]) { const T = [f(e * O[0], y + 15, z0), f(e * O[0], y + 15, z1), f(e * O[0], y + 21, zm)]; bl.stone.tri(...T, [[0, 0], [2, 0], [1, 1]], st); bl.stone.tri(T[1], T[0], T[2], [[0, 0], [2, 0], [1, 1]], st); } }
      box(bl.stone, f, -28, -16, -25, -13, y - 4, y + 44, [.97, .95, .9], 6); box(bl.stone, f, -28.8, -15.2, -25.8, -12.2, y + 40, y + 45, [.95, .93, .88], 6); // Pikk Hermann
      const tp = f(-22, y + 53, -19), q = [[-29.3, -26.3], [-14.7, -26.3], [-14.7, -11.7], [-29.3, -11.7]].map(p => f(p[0], y + 45, p[1])); for (let i = 0; i < 4; i++) bl.roof.tri(q[(i + 1) % 4], q[i], tp, [[0, 0], [5, 0], [2.5, 4]], rgb('#7e3f2b')); houses.push(claim(ax - 2, az - 2, -.18, 56, 50)); }
    stone([[2472, 2353], [2500, 2345], [2545, 2338], [2588, 2340], [2592, 2372], [2572, 2416], [2540, 2420], [2476, 2442], [2468, 2392], [2472, 2353]].map(p => px(...p)), 7, 2.4);
    // Ivangorod fortress
    const iv = [[2655, 2427], [2680, 2394], [2717, 2404], [2743, 2382], [2800, 2403], [2774, 2442], [2825, 2478], [2812, 2520], [2760, 2502], [2692, 2456], [2655, 2427]].map(p => px(...p));
    stone(iv, 11, 3.4); iv.slice(1).forEach((p, i) => { const y = sampleG(...p); drum(bl.stone, p[0], p[1], i % 3 ? 6.4 : 7.6, i % 3 ? 6 : 7, y - 6, y + 18, st, 16, 6); drum(bl.stone, p[0], p[1], 7.4, 7.4, y + 16.5, y + 19, st, 16, 6); drum(bl.roof, p[0], p[1], 7.9, 0, y + 19, y + 25, rgb('#6e5443'), 16, 3); houses.push(claim(p[0], p[1], 0, 14, 14)); });
    { const [ix, iz] = px(2728, 2425), q = claim(ix, iz, .3, 18, 12); house(Object.assign(q, { floors: 2, big: true, hip: true, steep: .5, col: rgb('#f0ead9'), roof: rgb('#4e5b57') })); lathe(bl.plain, ix, iz, q.ry - 1, [[2.6, 0], [2.6, 5], [3.2, 6], [2.9, 8], [.8, 10], [0, 13]], rgb('#5f7a70'), 12); }
  }

  // ---------- town ----------
  function placeHouses() {
    for (const s of STREETS) for (const side of s.sides) {
      const k = side === 'R' ? 1 : -1, L = s.rs[s.rs.length - 1].s, main = s.w > 5; let t = s.from || 1;
      while (t < L - 3) {
        let done = false;
        for (const w of [main ? 11 + rnd() * 8 : 9 + rnd() * 6, 9, 6.5]) {
          if (t + w > L + 2) continue;
          const at = (u) => { const i = U.clamp(Math.floor(u / 6), 0, s.rs.length - 2), a = s.rs[i], b = s.rs[i + 1], q = U.clamp((u - a.s) / (b.s - a.s), 0, 1); return [U.lerp(a.x, b.x, q), U.lerp(a.z, b.z, q)]; };
          const a = at(t), b = at(Math.min(L, t + w)), h = Math.atan2(b[1] - a[1], b[0] - a[0]), d = 8 + rnd() * 3.5, nx = -Math.sin(h) * k, nz = Math.cos(h) * k, off = s.w + d / 2 + .15;
          const o = claim((a[0] + b[0]) / 2 + nx * off, (a[1] + b[1]) / 2 + nz * off, k > 0 ? h + Math.PI : h, w - .1, d);
          if (!fits(o)) continue;
          const gable = w < 12.5 && rnd() < .28; house(Object.assign(o, { floors: s.from ? 1 + (rnd() * 2 | 0) : main ? 2 + (rnd() < .4 ? 1 : 0) : 1 + (rnd() < .75 ? 1 : 0), gable, step: rnd() < (gable ? .5 : .12), hip: !gable && rnd() < .2, steep: .85 + rnd() * .35 }));
          t += w; done = true; break;
        }
        if (!done) t += 2;
      }
    }
    for (let i = 0; i < 2600; i++) { // back-yard buildings inside the blocks
      const p = NR.toWorld([2350 + rnd() * 262, 1925 + rnd() * 410]), sd = W.streetSD(...p); if (sd > -13 || sd < -48) continue;
      if ((p[0] - 0) / S + M.OX < 2392 || U.inside(...p, NR.TREEZ[4])) continue;
      let g0 = SEGS[0], m = 1e9; for (const g of SEGS) { const d = U.segDist(...p, g.a, g.b); if (d < m) { m = d; g0 = g; } }
      const o = claim(...p, Math.atan2(g0.b[1] - g0.a[1], g0.b[0] - g0.a[0]) + (rnd() < .4 ? Math.PI / 2 : 0), 7 + rnd() * 7, 5.5 + rnd() * 2.5); if (fits(o, 1)) house(Object.assign(o, { floors: 1 + (rnd() < .35 ? 1 : 0), steep: .8 }));
    }
  }
  function edges() { // garden walls and parapets wherever a street edge has no building
    for (const s of STREETS) {
      if (s.bridge) continue; const pr = U.resample(s.pts, 2.5);
      for (const p of pr) for (const k of [-1, 1]) {
        const nx = -Math.sin(p.h) * k, nz = Math.cos(p.h) * k, x = p.x + nx * (s.w + .2), z = p.z + nz * (s.w + .2);
        if (W.streetSD(x, z) > .12 || U.inside(x, z, RIVER) && s.surf !== 'g') continue;
        const probe = { x: x + nx * .7, z: z + nz * .7, h: p.h, w: .8, d: .8 }; probe.c = corners(probe); if (houses.some(q => overlap(probe, q))) continue;
        const y = sampleG(x, z), f = frame(x + nx * .2, z + nz * .2, p.h), town = s.sides.includes(k > 0 ? 'R' : 'L') && !s.from;
        if (town) { box(bl.plain, f, -1.3, 1.3, -.2, .2, y - 1.5, y + 2.1, [.86, .82, .73]); box(bl.plain, f, -1.35, 1.35, -.32, .32, y + 2.1, y + 2.25, [.5, .27, .2]); }
        else box(bl.stone, f, -1.3, 1.3, -.22, .22, y - 2, y + .75, [.8, .78, .72], 3);
      }
    }
    // Round caps at open street ends get the same low wall
    for (const s of STREETS) for (const e of [0, 1]) { const c = s.pts[e ? s.pts.length - 1 : 0]; for (let a = 0; a < 6.28; a += 2.2 / s.w) { const x = c[0] + Math.cos(a) * (s.w + .2), z = c[1] + Math.sin(a) * (s.w + .2); if (W.streetSD(x, z) > .02 || s.bridge) continue; const o = { x, z, h: 0, w: .6, d: .6 }; o.c = corners(o); if (houses.some(q => overlap(o, q))) continue; const y = sampleG(x, z); box(bl.stone, frame(x, z, a + Math.PI / 2), -1.2, 1.2, -.2, .2, y - 1.5, y + 1, [.8, .78, .72], 3); } }
    // Bridge: deck on stone piers with a low riveted truss
    const h = Math.atan2(bD[1], bD[0]), n = 14, ir = [.2, .23, .22];
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, cx = U.lerp(bA[0], bB[0], (t0 + t1) / 2), cz = U.lerp(bA[1], bB[1], (t0 + t1) / 2), y = U.lerp(bY0, bY1, (t0 + t1) / 2), l = bL / n / 2 + .03, f = frame(cx, cz, h), w = BR.w + .1;
      box(bl.plain, f, -l, l, -w - .6, w + .6, y - 1.1, y - .02, [.2, .17, .14], 3); for (let q = 0; q < 24; q++) { const u = -l + 2 * l * q / 24, v = .85 + rnd() * .3; box(bl.plain, f, u + .02, u + 2 * l / 24 - .02, -w, w, y - .1, y + .02, [.36 * v, .3 * v, .23 * v], 3); } // planks
      for (const k of [-1, 1]) { const a = k * (w + .15), z0 = Math.min(a, a + k * .3), z1 = Math.max(a, a + k * .3); box(bl.plain, f, -l, l, z0, z1, y, y + .35, ir); box(bl.plain, f, -l, l, z0, z1, y + 1.75, y + 2.05, ir); box(bl.plain, f, -l, -l + .28, z0, z1, y, y + 2, ir); for (const s of [-1, 1]) for (const z of [z0 + .1, z1 - .1]) { const A = f(-l, y + (s > 0 ? .2 : 1.75), z), D = f(l, y + (s > 0 ? 1.75 : .2), z), up = (q) => [q[0], q[1] + .22, q[2]], uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; bl.plain.quad(A, D, up(D), up(A), uv, ir); bl.plain.quad(D, A, up(A), up(D), uv, ir); } }
      if (i % 4 === 3 && i < n - 1) { const e = frame(U.lerp(bA[0], bB[0], t1), U.lerp(bA[1], bB[1], t1), h); box(bl.stone, e, -2, 2, -w - 1.6, w + 1.6, -4, y - 1, [.8, .77, .7]); }
    }
  }
  // Tree zones: bastions and the Dark Garden
  NR.TREEZ = [[[2622, 2012], [2645, 2000], [2692, 2016], [2655, 2070], [2630, 2076]], [[2355, 1922], [2412, 1926], [2428, 1962], [2400, 1988], [2388, 2048], [2352, 2052]], [[2305, 2100], [2345, 2070], [2385, 2070], [2385, 2136], [2320, 2136]], [[2540, 1905], [2560, 1890], [2590, 1960], [2600, 1998], [2545, 1955]], [[2350, 2262], [2405, 2245], [2430, 2300], [2380, 2318], [2352, 2300]], [[2700, 2362], [2840, 2356], [2830, 2400], [2790, 2392], [2745, 2374], [2712, 2392]], [[2700, 2290], [2740, 2280], [2815, 2275], [2815, 2335], [2700, 2335]], [[2290, 2345], [2420, 2385], [2415, 2460], [2290, 2460]]].map(z => z.map(NR.toWorld));
  function trees(scene) {
    const spots = []; NR.TREEZ.forEach((z, i) => { const xs = z.map(p => p[0]), zs = z.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), n = (x1 - x0) * (z1 - z0) / (i === 0 ? 45 : 110) | 0;
      for (let k = 0; k < n; k++) { const x = U.lerp(x0, x1, rnd()), q = U.lerp(z0, z1, rnd()); if (!U.inside(x, q, z) || W.streetSD(x, q) > -2.5 || U.inside(x, q, RIVER)) continue; const o = { x, z: q, h: 0, w: 3, d: 3 }; o.c = corners(o); if (houses.some(h => overlap(o, h))) continue; spots.push([x, q]); } });
    const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.16, .28, 4, 6), new THREE.MeshLambertMaterial({ color: 0x4c3b2c }), spots.length), lg = new THREE.IcosahedronGeometry(1, 1), pos = lg.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), n = 1 + .2 * Math.sin(x * 7 + y * 5) * Math.cos(z * 6 + y * 3); pos.setXYZ(i, x * n, y * n, z * n); } lg.computeVertexNormals();
    const lv = new THREE.InstancedMesh(lg, new THREE.MeshLambertMaterial({ color: 0xffffff }), spots.length * 3), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let j = 0;
    spots.forEach(([x, z], i) => { const y = sampleG(x, z), s = .8 + rnd() * .7; m.compose(new THREE.Vector3(x, y + 1.8 * s, z), q, new THREE.Vector3(s, s, s)); tr.setMatrixAt(i, m); for (let k = 0; k < 3; k++) { const r = s * (1.7 + rnd() * .9); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6); m.compose(new THREE.Vector3(x + (rnd() - .5) * 2.4 * s, y + (4.4 + k * 1.3) * s, z + (rnd() - .5) * 2.4 * s), q, new THREE.Vector3(r, r * .85, r)); lv.setMatrixAt(j, m); lv.setColorAt(j++, c.setHSL(.2 + rnd() * .07 - (rnd() < .12 ? .08 : 0), .38, .24 + rnd() * .1)); } q.identity(); });
    tr.castShadow = lv.castShadow = true; scene.add(tr, lv);
  }
  function poles(scene) { // wooden telegraph poles and wires along the main streets
    const g = new B(), wire = []; for (const s of STREETS) { if (!s.n || s.bridge || s.w > 8) continue; let prev = null; for (const p of U.resample(s.pts, 32)) { const x = p.x + Math.sin(p.h) * (s.w - .3), z = p.z - Math.cos(p.h) * (s.w - .3); if (W.streetSD(x, z) > .45) { prev = null; continue; } const y = sampleG(x, z); drum(g, x, z, .13, .1, y - .5, y + 7.6, [.35, .27, .2], 6); box(g, frame(x, z, p.h + Math.PI / 2), -.9, .9, -.06, .06, y + 6.9, y + 7.05, [.35, .27, .2]); if (prev) for (const k of [-.8, .8]) for (let i = 0; i < 6; i++) for (const u of [i / 6, (i + 1) / 6]) wire.push(U.lerp(prev[0], x, u) + k * Math.sin(p.h), U.lerp(prev[1], y, u) + 7.1 - 3 * u * (1 - u), U.lerp(prev[2], z, u) - k * Math.cos(p.h)); prev = [x, y, z]; } }
    scene.add(g.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }))); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2a2622 })));
  }

  // ---------- ground ----------
  function ground(scene) {
    const T = 4096, mc = canvas(T, T), g = mc.getContext('2d'), kc = canvas(T, T), k = kc.getContext('2d');
    for (const q of [g, k]) q.setTransform(T / WX, 0, 0, T / WZ, -X0 * T / WX, -Z0 * T / WZ);
    g.fillStyle = '#76794a'; g.fillRect(X0, Z0, WX, WZ); k.fillStyle = '#000'; k.fillRect(X0, Z0, WX, WZ);
    for (let i = 0; i < 5000; i++) { g.fillStyle = ['#6a7040', '#828052', '#8b8259', '#626a3c'][rnd() * 4 | 0]; g.globalAlpha = .3; g.beginPath(); g.arc(X0 + rnd() * WX, Z0 + rnd() * WZ, 2 + rnd() * 9, 0, 7); g.fill(); } g.globalAlpha = 1;
    const path = (q, pts, w, st) => { q.lineCap = q.lineJoin = 'round'; q.lineWidth = w; q.strokeStyle = st; q.beginPath(); pts.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.stroke(); };
    const town = STREETS.filter(s => s.sides && !s.from); for (const s of town) path(g, s.pts, s.w * 2 + 30, '#8c8064'); // yards
    for (const s of STREETS) { path(g, s.pts, s.w * 2 + .8, s.surf === 'g' ? '#a08f6f' : '#a8a294'); path(k, s.pts, s.w * 2 + .8, s.surf === 'g' ? '#00f' : '#0f0'); }
    for (const s of STREETS) if (s.surf !== 'g') { const w = s.w > 5 ? s.w * 2 - 3 : s.w * 2 - 1.4; path(g, s.pts, w + .3, '#6d675c'); path(g, s.pts, w, '#8d8576'); path(k, s.pts, w, '#f00'); }
    for (const s of STREETS) for (const o of [-.85, .85]) { const p = U.resample(s.pts, 5).map(q => [q.x - Math.sin(q.h) * o, q.z + Math.cos(q.h) * o]); g.globalAlpha = .16; path(g, p, .55, '#2f2a22'); g.globalAlpha = 1; }
    for (let i = 0; i < 700; i++) { const s = STREETS[rnd() * STREETS.length | 0], p = s.rs[rnd() * s.rs.length | 0]; g.globalAlpha = .09; g.fillStyle = rnd() < .5 ? '#2b2620' : '#c9b993'; g.beginPath(); g.ellipse(p.x + (rnd() - .5) * s.w * 1.6, p.z + (rnd() - .5) * s.w * 1.6, 1 + rnd() * 3, .6 + rnd() * 1.6, rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
    const map = tex(mc, true, false), mask = tex(kc, false, false); map.flipY = mask.flipY = false;
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(NX * NZ * 3), uv = new Float32Array(NX * NZ * 2), idx = new Uint32Array((NX - 1) * (NZ - 1) * 6); let q = 0;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const n = j * NX + i; pos.set([X0 + i * C, G[n], Z0 + j * C], n * 3); uv.set([i * C / WX, j * C / WZ], n * 2); if (i < NX - 1 && j < NZ - 1) { idx.set([n, n + NX, n + 1, n + 1, n + NX, n + NX + 1], q); q += 6; } }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ map }), un = { tMask: { value: mask }, tCob: { value: cobbleTex() }, tSlab: { value: slabTex() }, tGrav: { value: noiseTex(256, 90, 175, 2600, 3) }, tGrass: { value: noiseTex(256, 85, 170, 1800, 5) } };
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, un);
      s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
      s.fragmentShader = 'varying vec3 vW;uniform sampler2D tMask,tCob,tSlab,tGrav,tGrass;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        vec3 mk=texture2D(tMask,vMapUv).rgb; vec3 dt=texture2D(tGrass,vW.xz/3.).rgb;
        dt=mix(dt,texture2D(tGrav,vW.xz/2.2).rgb,mk.b); dt=mix(dt,texture2D(tSlab,vW.xz/3.).rgb*.95,mk.g); dt=mix(dt,texture2D(tCob,vW.xz/2.6).rgb,mk.r);
        diffuseColor.rgb*=dt*1.95;`);
    };
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; scene.add(m);
    const far = new THREE.Mesh(new THREE.RingGeometry(300, 5000, 48, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x70734a })); far.position.set(X0 + WX / 2, -3.2, Z0 + WZ / 2); scene.add(far);
    const wm = new THREE.MeshPhongMaterial({ color: 0x37504e, specular: 0xbfa98a, shininess: 70 }), nc = canvas(256, 256), ng = nc.getContext('2d'), im = ng.createImageData(256, 256);
    const wv = []; for (let i = 0; i < 26; i++) wv.push([Math.round((rnd() - .5) * 26), Math.round((rnd() - .3) * 22), rnd() * 6.28]);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { let nx = 0, ny = 0; for (const [a, b, p] of wv) { const c = Math.cos((a * x + b * y) / 256 * 6.2832 + p) / Math.max(3, Math.hypot(a, b)); nx += a * c; ny += b * c; } const o = (y * 256 + x) * 4; im.data[o] = 128 + 9 * nx; im.data[o + 1] = 128 + 9 * ny; im.data[o + 2] = 240; im.data[o + 3] = 255; } ng.putImageData(im, 0, 0);
    wm.normalMap = tex(nc, false); wm.normalMap.repeat.set(38, 38); wm.normalScale.set(.4, .4); W.water = wm.normalMap; const wt = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), wm); wt.position.set(X0 + WX / 2, 0, Z0 + WZ / 2); scene.add(wt);
  }

  W.build = (scene) => {
    buildHeights();
    for (const k of ['plain', 'ground', 'upper', 'roof', 'stone']) bl[k] = new B();
    landmarks(); placeHouses(); edges(); ground(scene); trees(scene); poles(scene);
    const mat = (map) => new THREE.MeshLambertMaterial({ map, vertexColors: true });
    scene.add(bl.plain.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), bl.ground.mesh(mat(groundTex())), bl.upper.mesh(mat(upperTex())), bl.roof.mesh(mat(roofTex())), bl.stone.mesh(mat(stoneTex())));
    W.houseCount = houses.length;
  };

  // ---------- rally stage: smoothed line, corridor, notes, bales ----------
  const R = 14;
  W.stage = (def) => {
    const raw = def.route.map(NR.toWorld), segs = raw.slice(1).map((b, i) => [raw[i], b]);
    let pts = U.resample(raw, 2).map(p => [p.x, p.z]);
    for (let k = 0; k < 22; k++) pts = pts.map((p, i) => i && i < pts.length - 1 ? [(pts[i - 1][0] + 2 * p[0] + pts[i + 1][0]) / 4, (pts[i - 1][1] + 2 * p[1] + pts[i + 1][1]) / 4] : p);
    const line = U.resample(pts, 2), n = line.length, len = line[n - 1].s;
    line.forEach((p, i) => { const a = line[Math.max(0, i - 2)], b = line[Math.min(n - 1, i + 2)]; p.h = Math.atan2(b.z - a.z, b.x - a.x); });
    line.forEach((p, i) => { const a = line[Math.max(0, i - 2)], b = line[Math.min(n - 1, i + 2)]; p.k = U.wrap(b.h - a.h) / Math.max(1, b.s - a.s); });
    const routeDist = (x, z) => { let m = 1e9; for (const g of segs) { const d = U.segDist(x, z, g[0], g[1]); if (d < m) m = d; } return m; };
    const sd = (x, z) => Math.min(W.streetSD(x, z), R - routeDist(x, z));
    const start = 18, finish = len - 62, notes = [];
    for (let i = 0; i < n;) { // pace notes from curvature
      if (Math.abs(line[i].k) < .011) { i++; continue; }
      const sg = Math.sign(line[i].k); let j = i, ang = 0, mk = 0; while (j < n && line[j].k * sg > .006) { ang += Math.abs(line[j].k) * 2; mk = Math.max(mk, Math.abs(line[j].k)); j++; }
      const deg = ang * 57.3; if (deg > 9 && line[i].s > start && line[i].s < finish) notes.push({ s: line[i].s, e: line[Math.min(j, n - 1)].s, dir: sg > 0 ? 'R' : 'L', deg, sev: deg > 125 ? 0 : deg > 78 ? 2 : deg > 58 ? 3 : deg > 36 ? 4 : deg > 20 ? 5 : 6 });
      i = Math.max(j, i + 1);
    }
    notes.forEach((q, i) => { const g = (i < notes.length - 1 ? notes[i + 1].s : finish) - q.e; q.gap = g < 25 ? 0 : Math.round(g / 10) * 10; });
    const b = [], X = raw.map(p => p[0]), Z = raw.map(p => p[1]);
    for (let x = Math.min(...X) - 16; x < Math.max(...X) + 16; x += .7) for (let z = Math.min(...Z) - 16; z < Math.max(...Z) + 16; z += .7) { const d = routeDist(x, z); if (Math.abs(d - R - .5) < .36 && W.streetSD(x, z) > .3 && !b.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 1.9)) { const e = .3; b.push([x, z, Math.atan2(routeDist(x, z + e) - routeDist(x, z - e), routeDist(x + e, z) - routeDist(x - e, z))]); } }
    return { def, line, len, start, finish, notes, sd, bales: b, at: (s) => line[U.clamp(Math.round(s / 2), 0, n - 1)], splits: [1, 2, 3].map(q => start + (finish - start) * q / 4) };
  };
})();
