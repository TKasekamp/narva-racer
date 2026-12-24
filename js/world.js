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

  // What each street is paved with. The plan does not say, so this is a guess: setts on the main streets, fieldstones elsewhere.
  const SETTS = ['Suur tänav', 'Rüütli tänav', 'Raekoja plats', 'Viru tänav', 'Kooli plats'], ROADS = ['Ingeri tänav', 'Peetri plats'];
  STREETS.forEach(s => { s.pave = s.bridge ? 'plank' : s.surf === 'g' ? 'gravel' : ROADS.includes(s.n) ? 'macadam' : SETTS.includes(s.n) ? 'sett' : s.w < 3.9 ? 'worn' : 'cobble'; });
  // grip and roughness (amplitude in metres, wavelength in metres) under a tyre
  const SURFACE = W.SURFACE = { sett: { mu: .84, amp: .0035, len: .5, soft: 0 }, cobble: { mu: .79, amp: .007, len: .45, soft: 0 }, worn: { mu: .74, amp: .010, len: .6, soft: .2 }, macadam: { mu: .72, amp: .005, len: 1.1, soft: .5 }, gravel: { mu: .64, amp: .011, len: 1.6, soft: 1 }, plank: { mu: .70, amp: .005, len: .25, soft: 0 } };
  Object.entries(SURFACE).forEach(([k, v]) => { v.id = k; });
  W.surface = (x, z) => { let m = -1e9, b = 'cobble'; for (let i = 0; i < SEGS.length; i++) { const g = SEGS[i], d = g.w - U.segDist(x, z, g.a, g.b) + (g.st.bridge ? 3 : 0); if (d > m) { m = d; b = g.st.pave; } } return SURFACE[b]; };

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
  const drawWindow = (g, x, y, w, h, o) => { // casement set back in its reveal
    g.fillStyle = '#d9d1bd'; g.fillRect(x - 10, y - 10, w + 20, h + 20); g.fillStyle = '#8f8674'; g.fillRect(x - 5, y - 5, w + 10, h + 10); g.fillStyle = '#3c372f'; g.fillRect(x - 5, y - 5, w + 10, 9); g.fillStyle = 'rgba(40,34,26,.55)'; g.fillRect(x - 5, y - 5, 5, h + 10);
    g.fillStyle = '#c9c0aa'; g.fillRect(x - 15, y + h + 9, w + 30, 9); g.fillStyle = 'rgba(40,32,22,.5)'; g.fillRect(x - 13, y + h + 18, w + 26, 7); g.fillStyle = 'rgba(70,58,42,.20)'; for (const q of [x - 13, x + w + 6]) g.fillRect(q, y + h + 25, 6 + rnd() * 5, 18 + rnd() * 26);
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, o.lit ? '#d9a552' : '#46586a'); gr.addColorStop(.5, o.lit ? '#b87b30' : '#1e2933'); gr.addColorStop(1, o.lit ? '#7c4c1c' : '#141c24'); g.fillStyle = gr; g.fillRect(x, y, w, h);
    if (!o.lit && rnd() < .55) { g.fillStyle = 'rgba(120,122,136,.42)'; const q = w * (.16 + rnd() * .1); g.fillRect(x, y, q, h * .96); g.fillRect(x + w - q, y, q, h * .96); if (rnd() < .5) g.fillRect(x, y, w, h * .3); }
    g.fillStyle = '#cdc5b1'; g.fillRect(x + w / 2 - 4, y, 8, h); for (const f of [.36, .68]) g.fillRect(x, y + h * f - 2, w, 5); g.fillRect(x, y, 4, h); g.fillRect(x + w - 4, y, 4, h); g.fillRect(x, y + h - 6, w, 6); g.fillStyle = 'rgba(30,26,20,.45)'; g.fillRect(x + w / 2 + 4, y, 3, h); for (const f of [.36, .68]) g.fillRect(x, y + h * f + 3, w, 2);
    if (o.shut) for (const q of [x - 40, x + w + 8]) { g.fillStyle = o.shut; g.fillRect(q, y - 4, 31, h + 8); g.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < 9; i++) g.fillRect(q + 4, y + 4 + i * h / 9, 23, 3); g.fillRect(q + 31, y - 2, 4, h + 8); }
  };
  const plaster = (g, w, h) => { // lime wash: soft blotches, damp, hairline cracks
    g.fillStyle = '#e9e7e0'; g.fillRect(0, 0, w, h); for (let i = 0; i < w * h / 700; i++) { const v = 170 + rnd() * 80 | 0, x = rnd() * w, y = rnd() * h, r = 8 + rnd() * 50, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${v},${v - 5},${v - 14},.17)`); q.addColorStop(1, `rgba(${v},${v - 5},${v - 14},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < w * h / 26; i++) { const v = rnd() < .5 ? 90 : 255; g.fillStyle = `rgba(${v},${v},${v - 8},.07)`; g.fillRect(rnd() * w, rnd() * h, 1.6, 1.6); }
    g.lineWidth = 1; for (let i = 0; i < w / 90; i++) { let x = rnd() * w, y = rnd() * h; g.strokeStyle = 'rgba(70,60,48,.35)'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += (rnd() - .5) * 16, y += rnd() * 16); g.stroke(); }
  };
  function upperTex() { // 4 bays x 2 floors
    const c = canvas(2048, 1024), g = c.getContext('2d'); plaster(g, 2048, 1024); g.scale(2, 2);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) drawWindow(g, i * 256 + 85, j * 256 + 62, 86, 132, { lit: false, shut: null });
    return tex(c);
  }
  function groundTex() { // 8 bays: windows, arched doors and three shopfronts
    const c = canvas(4096, 512), g = c.getContext("2d"); plaster(g, 4096, 512); g.scale(2, 2);
    g.fillStyle = "rgba(95,85,72,.55)"; g.fillRect(0, 222, 2048, 34);
    const win = (i, s) => drawWindow(g, i * 256 + 85, 64, 86, 118, { shut: s });
    const door = (i, col) => { const x = i * 256; g.fillStyle = "#cdc4ae"; g.fillRect(x + 62, 40, 132, 216); g.fillStyle = "rgba(50,42,30,.45)"; g.fillRect(x + 62, 40, 132, 4); g.fillRect(x + 190, 40, 4, 216); g.fillRect(x + 72, 58, 3, 198); const arch = (r, y0) => { g.beginPath(); g.moveTo(x + 128 - r, 256); g.lineTo(x + 128 - r, 110); g.arc(x + 128, 110, r, Math.PI, 0); g.lineTo(x + 128 + r, 256); g.fill(); }; g.fillStyle = "#6d6453"; arch(52); g.fillStyle = "#1a130d"; arch(48);
      g.fillStyle = "#1c2630"; g.beginPath(); g.arc(x + 128, 108, 38, Math.PI, 0); g.fill(); g.strokeStyle = "#8b7c62"; g.lineWidth = 3; for (const a of [.25, .5, .75]) { g.beginPath(); g.moveTo(x + 128, 108); g.lineTo(x + 128 - Math.cos(a * Math.PI) * 38, 108 - Math.sin(a * Math.PI) * 38); g.stroke(); }
      for (const q of [85, 130]) { g.fillStyle = col; g.fillRect(x + q, 114, 41, 136); for (const [yy, hh] of [[122, 50], [180, 62]]) { g.fillStyle = "rgba(0,0,0,.42)"; g.fillRect(x + q + 6, yy, 29, hh); g.fillStyle = col; g.fillRect(x + q + 9, yy + 4, 25, hh - 5); g.fillStyle = "rgba(255,240,210,.12)"; g.fillRect(x + q + 9, yy + hh - 3, 25, 2); } for (let n = 0; n < 40; n++) { g.fillStyle = `rgba(20,14,8,${rnd() * .22})`; g.fillRect(x + q + rnd() * 40, 114 + rnd() * 90, 1, 10 + rnd() * 40); } } g.fillStyle = "#a08443"; g.fillRect(x + 132, 176, 4, 9); g.fillStyle = "#8d877a"; g.fillRect(x + 70, 249, 116, 7); };

    const shop = (i, name, col) => { const x = i * 256; g.fillStyle = col; g.fillRect(x + 26, 50, 204, 206); g.fillStyle = "#1c2733"; g.fillRect(x + 38, 88, 112, 130); g.fillRect(x + 164, 88, 54, 168); for (const [px, pw, ph] of [[38, 112, 130], [170, 42, 96]]) { const q = g.createLinearGradient(0, 88, 0, 88 + ph); q.addColorStop(0, '#3a4a5b'); q.addColorStop(.45, '#1d2833'); q.addColorStop(1, '#131a22'); g.fillStyle = q; g.fillRect(x + px, 88, pw, ph); } for (let n = 0; n < 9; n++) { g.fillStyle = `hsl(${rnd() * 60 + 15},${20 + rnd() * 20}%,${16 + rnd() * 14}%)`; const w = 7 + rnd() * 8, h = 10 + rnd() * 34; g.fillRect(x + 42 + n * 11.5, 216 - h, w, h); } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 26, 80, 204, 6); g.fillRect(x + 92, 88, 4, 130); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 38, 226, 112, 22); g.fillStyle = col; g.fillRect(x + 168, 188, 46, 60); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 174, 196, 34, 44);
 g.fillStyle = "#e8d9b0"; g.fillRect(x + 34, 56, 188, 24); g.fillStyle = "#3a261a"; g.font = "bold 21px Georgia"; g.textAlign = "center"; g.fillText(name, x + 128, 75); };
    win(0, "#4c5d4c"); door(1, "#5b412c"); win(2, "#6a4b36"); shop(3, "KAUBAMAJA", "#54382a"); win(4, null); door(5, "#3f5248"); shop(6, "KOHVIK", "#3c4a3e"); win(7, "#5d5f60");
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
    return !houses.some(q => overlap(o, q));
  };

  // A house: local +z faces the street, eaves along x (or gable to the street if o.gable).
  function house(o) {
    const f = frame(o.x, o.z, o.h), w = o.w / 2, d = o.d / 2, gy = o.c.map(p => sampleG(p[0], p[2]));
    const y0 = Math.min(...gy) - .6, y1 = Math.max(...gy) + .15, F = 3.15, fl = o.floors, ey = y1 + (o.H || fl * F), col = o.col || WALLS[rnd() * WALLS.length | 0], rc = o.roof || ROOFS[rnd() * ROOFS.length | 0];
    const P = [f(-w, 0, -d), f(w, 0, -d), f(w, 0, d), f(-w, 0, d)], L = [o.w, o.d, o.w, o.d];
    box(bl.plain, f, -w - .06, w + .06, -d - .06, d + .06, y0, y1 + .45, [.42, .4, .37], 4, false);
    if (o.real) for (let i = 0; i < 4; i++) wall(bl.plast, P[i], P[(i + 1) % 4], y1 - .5, ey, [0, L[i] / 4, (y1 - .5) / 4, ey / 4], col), foot(bl.plast, .74);
    else for (let i = 0; i < 4; i++) {
      const bays = Math.max(1, Math.round(L[i] / 2.9)) / 4, off = (rnd() * 4 | 0) / 4, off2 = (rnd() * 8 | 0) / 8;
      wall(bl.ground, P[i], P[(i + 1) % 4], y1, y1 + F, [off2, off2 + bays / 2, 0, 1], i % 2 && !o.gable ? col.map(v => v * .96) : col); foot(bl.ground, .68);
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
    o.ey = ey; o.ry = ry; o.y1 = y1; o.col = col; o.roof = rc; houses.push(o); return o;
  }

  // ---------- landmarks ----------
  function spire(cx, cz, y, r, col, dark) { // baroque helm: dome, lantern, dome, needle
    lathe(bl.plain, cx, cz, y, [[r * 1.15, 0], [r * 1.2, .5], [r * .95, r * .8], [r * .5, r * 1.25]], dark, 10);
    lathe(bl.plain, cx, cz, y + r * 1.25, [[r * .5, 0], [r * .5, r * 1.1]], col, 10);
    lathe(bl.plain, cx, cz, y + r * 2.35, [[r * .66, 0], [r * .5, r * .5], [r * .2, r * .9], [r * .1, r * 3.6], [0, r * 4]], dark, 8);
  }
  function landmarks() {
    const px = (x, y) => NR.toWorld([x, y]);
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
        const probe = { x: x + nx * .7, z: z + nz * .7, h: p.h, w: .8, d: .8 }; probe.c = corners(probe); if (houses.some(q => !q.res && overlap(probe, q))) continue;
        const wide = claim(x + nx * 1.5, z + nz * 1.5, p.h, .6, 3); if (W.keyList.some(q => overlap(wide, q))) continue;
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
      box(bl.plain, f, -l, l, -w - .6, w + .6, y - 1.1, y - .02, [.2, .17, .14], 3); for (let q = 0; q < 24; q++) { const u = -l + 2 * l * q / 24, v = .85 + rnd() * .3; box(bl.wood, f, u + .02, u + 2 * l / 24 - .02, -w, w, y - .1, y + .02 + rnd() * .012, [.42 * v, .37 * v, .31 * v], 1.4); } // planks
      for (const k of [-1, 1]) { const a = k * (w + .15), z0 = Math.min(a, a + k * .3), z1 = Math.max(a, a + k * .3); box(bl.plain, f, -l, l, z0, z1, y, y + .35, ir); box(bl.plain, f, -l, l, z0, z1, y + 1.75, y + 2.05, ir); box(bl.plain, f, -l, -l + .28, z0, z1, y, y + 2, ir); for (const s of [-1, 1]) for (const z of [z0 + .1, z1 - .1]) { const A = f(-l, y + (s > 0 ? .2 : 1.75), z), D = f(l, y + (s > 0 ? 1.75 : .2), z), up = (q) => [q[0], q[1] + .22, q[2]], uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; bl.plain.quad(A, D, up(D), up(A), uv, ir); bl.plain.quad(D, A, up(A), up(D), uv, ir); } }
      if (i % 4 === 3 && i < n - 1) { const e = frame(U.lerp(bA[0], bB[0], t1), U.lerp(bA[1], bB[1], t1), h); box(bl.stone, e, -2, 2, -w - 1.6, w + 1.6, -4, y - 1, [.8, .77, .7]); }
    }
  }
  // Tree zones: bastions and the Dark Garden
  NR.TREEZ = [[[2622, 2012], [2645, 2000], [2692, 2016], [2655, 2070], [2630, 2076]], [[2355, 1922], [2412, 1926], [2428, 1962], [2400, 1988], [2388, 2048], [2352, 2052]], [[2305, 2100], [2345, 2070], [2385, 2070], [2385, 2136], [2320, 2136]], [[2540, 1905], [2560, 1890], [2590, 1960], [2600, 1998], [2545, 1955]], [[2350, 2262], [2405, 2245], [2430, 2300], [2380, 2318], [2352, 2300]], [[2700, 2362], [2840, 2356], [2830, 2400], [2790, 2392], [2745, 2374], [2712, 2392]], [[2700, 2290], [2740, 2280], [2815, 2275], [2815, 2335], [2700, 2335]], [[2290, 2345], [2420, 2385], [2415, 2460], [2290, 2460]], [[2509, 2204], [2522, 2203], [2543, 2207], [2543, 2212], [2512, 2208], [2513, 2230], [2538, 2227], [2538, 2233], [2516, 2233], [2509, 2228]]].map(z => z.map(NR.toWorld));
  function trees(scene) {
    const spots = []; NR.TREEZ.forEach((z, i) => { const xs = z.map(p => p[0]), zs = z.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), n = (x1 - x0) * (z1 - z0) / (i === 0 ? 45 : 110) | 0;
      for (let k = 0; k < n; k++) { const x = U.lerp(x0, x1, rnd()), q = U.lerp(z0, z1, rnd()); if (!U.inside(x, q, z) || W.streetSD(x, q) > -2.5 || U.inside(x, q, RIVER)) continue; const o = { x, z: q, h: 0, w: 3, d: 3 }; o.c = corners(o); if (houses.some(h => !h.res && overlap(o, h))) continue; spots.push([x, q]); } });
    NR.trees(scene, spots, sampleG);
    const tf = []; for (const s of STREETS) if (!s.bridge) { const loose = s.pave === 'gravel' || s.pave === 'macadam'; for (const p of s.rs) for (const o of [-1, 1]) for (let k = 0; k < (loose ? 14 : 2); k++) { const d = s.w + (loose ? -.35 + rnd() * rnd() * 7 : -.05 + rnd() * .3), u = rnd() * 6, x = p.x - Math.sin(p.h) * d * o + Math.cos(p.h) * u, z = p.z + Math.cos(p.h) * d * o + Math.sin(p.h) * u; if (W.streetSD(x, z) < .5 && !(houses.some(h => (h.x - x) ** 2 + (h.z - z) ** 2 < 150 && Math.abs((x - h.x) * Math.cos(h.h) + (z - h.z) * Math.sin(h.h)) < h.w / 2 && Math.abs((z - h.z) * Math.cos(h.h) - (x - h.x) * Math.sin(h.h)) < h.d / 2))) tf.push([x, z, loose ? .5 + rnd() * .8 : .22 + rnd() * .3]); } } NR.tufts(scene, tf, sampleG); W.tufts = tf.length;

  }
  function poles(scene) { // wooden telegraph poles and wires along the main streets
    const g = new B(), wire = []; for (const s of STREETS) { if (!s.n || s.bridge || s.w > 8) continue; let prev = null; for (const p of U.resample(s.pts, 32)) { const x = p.x + Math.sin(p.h) * (s.w - .3), z = p.z - Math.cos(p.h) * (s.w - .3); if (W.streetSD(x, z) > .45) { prev = null; continue; } const y = sampleG(x, z); drum(g, x, z, .13, .1, y - .5, y + 7.6, [.35, .27, .2], 6); box(g, frame(x, z, p.h + Math.PI / 2), -.9, .9, -.06, .06, y + 6.9, y + 7.05, [.35, .27, .2]); if (prev) for (const k of [-.8, .8]) for (let i = 0; i < 6; i++) for (const u of [i / 6, (i + 1) / 6]) wire.push(U.lerp(prev[0], x, u) + k * Math.sin(p.h), U.lerp(prev[1], y, u) + 7.1 - 3 * u * (1 - u), U.lerp(prev[2], z, u) - k * Math.cos(p.h)); prev = [x, y, z]; } }
    scene.add(g.mesh(NR.tex.std('wood'))); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2a2622 })));
  }

  // ---------- ground ----------
  function ground(scene) {
    // mc: shading painted around mid grey. kc: stone / pavement / gravel. sc: setts / dirt / puddles
    const T = 4096, mc = canvas(T, T), g = mc.getContext('2d'), kc = canvas(T, T), k = kc.getContext('2d'), T2 = 2048, sc = canvas(T2, T2), e = sc.getContext('2d');
    for (const [q, n] of [[g, T], [k, T], [e, T2]]) q.setTransform(n / WX, 0, 0, n / WZ, -X0 * n / WX, -Z0 * n / WZ);
    g.fillStyle = '#808080'; g.fillRect(X0, Z0, WX, WZ); for (const q of [k, e]) { q.fillStyle = '#000'; q.fillRect(X0, Z0, WX, WZ); } e.globalCompositeOperation = 'lighter';
    const path = (q, pts, w, st) => { q.lineCap = q.lineJoin = 'round'; q.lineWidth = w; q.strokeStyle = st; q.beginPath(); pts.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.stroke(); };
    const blob = (q, x, z, r, col, a) => { const n = q.createRadialGradient(x, z, 0, x, z, r); n.addColorStop(0, `rgba(${col},${a})`); n.addColorStop(1, `rgba(${col},0)`); q.fillStyle = n; q.fillRect(x - r, z - r, r * 2, r * 2); };
    for (let i = 0; i < 2600; i++) blob(g, X0 + rnd() * WX, Z0 + rnd() * WZ, 3 + rnd() * 14, rnd() < .5 ? '70,66,52' : '176,168,140', .28);
    for (const s of STREETS) if (s.sides && !s.from) path(e, s.pts, s.w * 2 + 30, 'rgb(0,200,0)'); // trodden yards
    e.globalCompositeOperation = 'source-over'; for (const s of STREETS) path(e, s.pts, s.w * 2 + 1.2, '#000');
    const loose = (s) => s.pave === 'gravel' || s.pave === 'macadam'; for (const s of STREETS) path(k, s.pts, s.w * 2 + .8, loose(s) ? '#00f' : '#0f0');
    for (const s of STREETS) if (!loose(s) && !s.bridge) { const w = s.w > 5 ? s.w * 2 - 3 : s.w * 2 - 1.4; path(k, s.pts, w, '#f00'); path(g, s.pts, w + .5, 'rgba(60,56,48,.55)'); path(g, s.pts, w, '#808080'); }
    for (const s of STREETS) if (s.pave === 'sett') path(e, s.pts, s.w * 2, '#f00'); e.globalCompositeOperation = 'lighter';
    const off = (s, o, st = 5) => U.resample(s.pts, st).map(q => { const w = o + Math.sin(q.s * .13 + o * 9) * .16; return [q.x - Math.sin(q.h) * w, q.z + Math.cos(q.h) * w]; });
    for (const s of STREETS) {
      const w = s.w > 5 ? s.w - 1.5 : s.w - .7, dirt = { sett: 70, cobble: 115, worn: 190, macadam: 90, gravel: 60, plank: 0 }[s.pave], L = s.rs[s.rs.length - 1].s; if (s.bridge) continue;
      path(e, s.pts, w * 2, `rgb(0,${dirt * .45 | 0},0)`); for (const o of [-1, 1]) { path(e, off(s, o * (w - .3)), .9, `rgb(0,${dirt},0)`); if (s.w < 9) { path(g, off(s, o * .78), .62, loose(s) ? 'rgba(78,70,58,.50)' : 'rgba(52,47,40,.36)'); if (loose(s)) path(e, off(s, o * .78), .5, 'rgb(0,0,26)'); } }
      if (s.w < 9 && !loose(s)) path(g, off(s, 0), .7, 'rgba(60,54,44,.18)'); if (loose(s)) for (const o of [0, -1, 1]) { const q = off(s, o * (s.w + .1), 2.2); for (const p of q) if (rnd() < (o ? .8 : .42)) blob(k, p[0], p[1], .35 + rnd() * .55, '0,0,0', .55 + rnd() * .4); }
      for (let u = 4; u < L; u += 5 + rnd() * 8) { // repairs, puddles, stains, horse droppings and spilled earth
        const p = s.rs[Math.min(s.rs.length - 1, u / 6 | 0)], a = (rnd() - .5) * 2 * w, x = p.x - Math.sin(p.h) * a + Math.cos(p.h) * rnd() * 5, z = p.z + Math.cos(p.h) * a + Math.sin(p.h) * rnd() * 5, r = rnd();
        if (r < .24 && !loose(s)) { e.save(); e.translate(x, z); e.rotate(p.h + (rnd() - .5) * .2); e.globalCompositeOperation = 'source-over'; const pw = 1 + rnd() * 3.4, ph = .8 + rnd() * 1.6; e.fillStyle = s.pave === 'sett' ? `rgb(0,${60 + rnd() * 120 | 0},0)` : '#f00'; e.fillRect(-pw / 2, -ph / 2, pw, ph); e.restore(); g.save(); g.translate(x, z); g.rotate(p.h); g.fillStyle = rnd() < .5 ? 'rgba(70,66,58,.35)' : 'rgba(170,164,150,.30)'; g.fillRect(-pw / 2, -ph / 2, pw, ph); g.restore(); }
        else if (r < .52) { const n = 2 + rnd() * 4 | 0, R = .6 + rnd() * 1.5, sgn = Math.sign(a) || 1, q = loose(s) ? .78 * sgn : sgn * (w - .5 - rnd() * .9), bx = p.x - Math.sin(p.h) * q, bz = p.z + Math.cos(p.h) * q; for (let i = 0; i < n; i++) { const d = (i - n / 2) * R * .75; blob(e, bx + Math.cos(p.h) * d, bz + Math.sin(p.h) * d, R * (.6 + rnd() * .6), '0,0,255', .75); } }
        else if (r < .8) blob(g, x, z, .5 + rnd() * 2.6, rnd() < .7 ? '46,40,32' : '184,172,146', .25 + rnd() * .25); else blob(e, x, z, .6 + rnd() * 1.6, '0,255,0', .7);
      }
    }
    for (const h of houses) if (!h.res) { g.save(); g.translate(h.x, h.z); g.rotate(h.h); g.shadowColor = 'rgba(18,16,12,.85)'; g.shadowBlur = 9; g.fillStyle = 'rgba(40,36,30,1)'; g.fillRect(-h.w / 2, -h.d / 2, h.w, h.d); g.restore(); } // occlusion along the house fronts
    const map = tex(mc, false, false), mask = tex(kc, false, false), mask2 = tex(sc, false, false); map.flipY = mask.flipY = mask2.flipY = false; const [tA, tN] = NR.tex.arrays(['cobble', 'sett', 'slab', 'gravel', 'grass', 'dirt']);
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(NX * NZ * 3), uv = new Float32Array(NX * NZ * 2), idx = new Uint32Array((NX - 1) * (NZ - 1) * 6); let q = 0;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const n = j * NX + i; pos.set([X0 + i * C, G[n], Z0 + j * C], n * 3); uv.set([i * C / WX, j * C / WZ], n * 2); if (i < NX - 1 && j < NZ - 1) { idx.set([n, n + NX, n + 1, n + 1, n + NX, n + NX + 1], q); q += 6; } }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ map, metalness: 0, roughness: 1, envMapIntensity: .8 }), un = { tMask: { value: mask }, tM2: { value: mask2 }, tA: { value: tA }, tN: { value: tN } };
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, un);
      s.vertexShader = 'varying vec3 vW,vNw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vNw=normal;');
      s.fragmentShader = 'varying vec3 vW,vNw;uniform sampler2D tMask,tM2;uniform highp sampler2DArray tA,tN;\n' + s.fragmentShader.replace('#include <map_fragment>', `
        vec2 w=vW.xz; vec3 m1=texture2D(tMask,vMapUv).rgb, m2=texture2D(tM2,vMapUv).rgb; vec3 mac=texture2D(map,vMapUv).rgb*2.;
        float n1=texture(tA,vec3(w/23.,5.)).a, n2=texture(tA,vec3(w.yx/7.3,5.)).a; vec2 uC=w/3.2,uS=w/3.,uP=w/4.,uG=w/2.4,uE=w/3.1,uD=w/2.7;
        vec4 a0=texture(tA,vec3(uC,0.)),a1=texture(tA,vec3(uS,1.)),a2=texture(tA,vec3(uP,2.)),a3=texture(tA,vec3(uG,3.)),a4=texture(tA,vec3(uE,4.)),a5=texture(tA,vec3(uD,5.));
        vec4 b0=texture(tN,vec3(uC,0.)),b1=texture(tN,vec3(uS,1.)),b2=texture(tN,vec3(uP,2.)),b3=texture(tN,vec3(uG,3.)),b4=texture(tN,vec3(uE,4.)),b5=texture(tN,vec3(uD,5.));
        float ks=step(.5,m2.r); vec4 A=mix(a0,a1,ks),N=mix(b0,b1,ks); // stone type
        float yard=clamp(m2.g*(.35+1.3*n1),0.,1.); float wG=max(0.,1.-m1.r-m1.g-m1.b); vec4 W4=vec4(m1.r,m1.g,m1.b,wG);
        vec4 gA=mix(a4,a5,smoothstep(.25,.55,yard+(.5-a4.a)*.3)),gN2=mix(b4,b5,smoothstep(.25,.55,yard+(.5-a4.a)*.3));
        vec4 hb=W4*(.35+vec4(A.a,a2.a,a3.a,gA.a)); float tp=max(max(hb.x,hb.y),max(hb.z,hb.w)); hb=max(hb-tp+.10,0.); hb/=dot(hb,vec4(1.));
        vec4 al=A*hb.x+a2*hb.y+a3*hb.z+gA*hb.w, nr=N*hb.x+b2*hb.y+b3*hb.z+gN2*hb.w; al.rgb*=al.rgb;
        float kd=(1.-wG)*(1.-m1.b)*smoothstep(-.10,.16,m2.g*(.5+1.1*n2)-al.a*.85); al.rgb=mix(al.rgb,a5.rgb*a5.rgb,kd*.92); nr=mix(nr,b5,kd*.75); // earth settles in the joints first
        al.rgb*=mac*(.74+.5*n1)*(.84+.32*n2)*vec3(1.+.10*(n2-.45),1.,1.-.12*(n1-.45));
        float pu=m2.b*(.62+.75*n2), damp=smoothstep(.06,.5,pu), wet=smoothstep(.0,.10,pu-.30-al.a*.34);
        al.rgb*=mix(1.,.52,damp); al.rgb=mix(al.rgb,vec3(.028,.024,.018),wet*.8); float gR=mix(mix(nr.b,nr.b*.62,damp),.035,wet), gAO=mix(nr.a,1.,wet); vec2 nx=(nr.xy*2.-1.)*(1.-wet*.985);
        vec3 gN=normalize((viewMatrix*vec4(normalize(vNw)+vec3(nx.x,0.,nx.y)*1.15,0.)).xyz); diffuseColor.rgb=al.rgb;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR,.03,1.);').replace('#include <normal_fragment_maps>', 'normal=gN;').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=gAO*gAO;');
    };
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; scene.add(m);
    const far = new THREE.Mesh(new THREE.RingGeometry(300, 5000, 48, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x4a4c2c, roughness: 1 })); far.position.set(X0 + WX / 2, -3.2, Z0 + WZ / 2); scene.add(far);
    const wm = new THREE.MeshStandardMaterial({ color: 0x10201f, roughness: .09, metalness: 0, envMapIntensity: 1.1 }), nc = canvas(256, 256), ng = nc.getContext('2d'), im = ng.createImageData(256, 256);
    const wv = []; for (let i = 0; i < 26; i++) wv.push([Math.round((rnd() - .5) * 26), Math.round((rnd() - .3) * 22), rnd() * 6.28]);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { let nx = 0, ny = 0; for (const [a, b, p] of wv) { const c = Math.cos((a * x + b * y) / 256 * 6.2832 + p) / Math.max(3, Math.hypot(a, b)); nx += a * c; ny += b * c; } const o = (y * 256 + x) * 4; im.data[o] = 128 + 9 * nx; im.data[o + 1] = 128 + 9 * ny; im.data[o + 2] = 240; im.data[o + 3] = 255; } ng.putImageData(im, 0, 0);
    wm.normalMap = tex(nc, false); wm.normalMap.repeat.set(38, 38); wm.normalScale.set(.5, .5); W.water = wm.normalMap; const wt = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), wm); wt.position.set(X0 + WX / 2, 0, Z0 + WZ / 2); scene.add(wt);
  }

  W.build = (scene) => {
    buildHeights();
    for (const k of ['plain', 'ground', 'upper', 'roof', 'stone', 'plast', 'art', 'wood']) bl[k] = new B();
    const pic = tex(NR.keyAtlas(), true, false);
    landmarks(); NR.keyBuildings({ bl, rgb, frame, claim, corners, fits, house, houses, spire, ground: sampleG }); placeHouses(); edges(); ground(scene); trees(scene); poles(scene);
    const X = NR.tex, face = (t, o = {}) => { const c = t.image; return X.weather(new THREE.MeshStandardMaterial({ map: t, ...X.derive(t, c.width, c.height), vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: .8, ...o })); };
    scene.add(bl.plain.mesh(X.weather(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, envMapIntensity: .7 }))), bl.ground.mesh(face(groundTex())), bl.upper.mesh(face(upperTex())), bl.roof.mesh(X.std('roof')), bl.stone.mesh(X.std('stone')), bl.plast.mesh(X.std('plaster')), bl.wood.mesh(X.std('wood')),
      bl.art.mesh(X.weather(new THREE.MeshStandardMaterial({ map: pic, ...X.derive(pic, 2048, 1024), vertexColors: true, alphaTest: .5, roughness: 1, envMapIntensity: .8 }))));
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
