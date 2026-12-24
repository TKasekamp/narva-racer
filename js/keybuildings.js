// Real buildings on Suur and Rüütli streets, modelled from period photos.
// Positions are plan pixels of the middle of each front, matched to lots on the 1929 plan. See README for the evidence.
// Local axes: x runs along the front (viewer's right), z points out of the front towards the street.
(function () {
  const W = 2048, H = 1024, CELL = {}; // picture atlas: windows, doors, portals and signs

  function atlas() {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const cell = (n, i, j, draw, w = 1, h = 1) => { CELL[n] = [i * 128 / W, 1 - (j + h) * 128 / H, (i + w) * 128 / W, 1 - j * 128 / H]; g.save(); g.beginPath(); g.rect(i * 128, j * 128, w * 128, h * 128); g.clip(); g.translate(i * 128, j * 128); draw(w * 128, h * 128); g.restore(); };
    const arch = (x0, x1, top, bot, col) => { const r = (x1 - x0) / 2; g.fillStyle = col; g.beginPath(); g.moveTo(x0, bot); g.lineTo(x0, top + r); g.arc(x0 + r, top + r, r, Math.PI, 0); g.lineTo(x1, bot); g.fill(); };
    const glass = (w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#66767e'); q.addColorStop(1, '#222b31'); return q; };
    const bars = (x0, y0, x1, y1, nx, ny, t = 4) => { g.fillStyle = '#ece6d6'; for (let i = 0; i <= nx; i++) g.fillRect(x0 + (x1 - x0) * i / nx - t / 2, y0, t, y1 - y0); for (let j = 0; j <= ny; j++) g.fillRect(x0, y0 + (y1 - y0) * j / ny - t / 2, x1 - x0, t); };
    const win = (nx, ny) => (w, h) => { g.fillStyle = '#e4dcc8'; g.fillRect(0, 0, w, h); g.fillStyle = glass(w, h); g.fillRect(12, 10, w - 24, h - 20); bars(14, 12, w - 14, h - 12, nx, ny); g.fillStyle = '#ece6d6'; g.fillRect(w / 2 - 4, 10, 8, h - 20); };
    cell('win', 0, 0, win(4, 6), 1, 2); cell('sq', 1, 0, win(4, 4)); cell('cas', 2, 0, win(2, 3), 1, 2);
    cell('oval', 1, 1, (w, h) => { g.fillStyle = '#e4dcc8'; g.beginPath(); g.ellipse(64, 64, 62, 46, 0, 0, 7); g.fill(); g.fillStyle = '#2a3238'; g.beginPath(); g.ellipse(64, 64, 50, 35, 0, 0, 7); g.fill(); g.fillStyle = '#ece6d6'; g.fillRect(61, 28, 6, 72); g.fillRect(14, 61, 100, 6); });
    cell('archwin', 3, 0, (w, h) => { arch(0, 128, 0, h, '#ded5c0'); arch(14, 114, 14, h - 8, glass(w, h)); bars(16, 70, 112, h - 10, 4, 4); }, 1, 2);
    const gate = (col) => (w, h) => { arch(0, 128, 0, h, '#cfc6b2'); arch(13, 115, 13, h, col); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(20 + i * 15, 60); g.lineTo(20 + i * 15, h); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(62, 14, 4, h); g.fillRect(13, 84, 102, 5); };
    cell('gate', 4, 0, gate('#4a3a2c'), 1, 2); cell('gateg', 5, 0, gate('#41503f'), 1, 2); cell('dark', 6, 0, (w, h) => arch(0, 128, 0, h, '#17140f'), 1, 2);
    cell('door', 7, 0, (w, h) => { g.fillStyle = '#d8cfba'; g.fillRect(0, 0, w, h); g.fillStyle = '#3b2a1e'; g.fillRect(14, 12, 100, h); g.fillStyle = '#55666d'; g.fillRect(22, 20, 84, 38); g.fillStyle = '#553d2b'; for (const x of [22, 68]) for (const y of [70, 160]) g.fillRect(x, y, 38, 78); }, 1, 2);
    cell('shut', 8, 0, (w, h) => { g.fillStyle = '#5b4a38'; g.fillRect(0, 0, w, h); g.strokeStyle = '#33291f'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); g.beginPath(); g.moveTo(64, 0); g.lineTo(64, h); g.moveTo(4, 4); g.lineTo(w - 4, h - 4); g.stroke(); }, 1, 2);
    cell('grate', 9, 0, (w, h) => { g.fillStyle = '#8d877b'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1a18'; g.fillRect(14, 14, 100, 100); g.fillStyle = '#6b675f'; for (let i = 1; i < 5; i++) { g.fillRect(12 + i * 20, 14, 4, 100); g.fillRect(14, 12 + i * 20, 100, 4); } });
    cell('sundial', 9, 1, (w, h) => { g.fillStyle = '#c9bd9f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a4b38'; g.lineWidth = 7; g.strokeRect(5, 5, w - 10, h - 10); g.lineWidth = 3; for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; g.beginPath(); g.moveTo(64, 26); g.lineTo(64 + Math.cos(a) * 80, 26 + Math.sin(a) * 90); g.stroke(); } });
    cell('clock', 10, 0, () => { g.fillStyle = '#2b2b2b'; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); g.fillStyle = '#f0ead8'; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 5; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42); g.lineTo(64 + Math.cos(a) * 51, 64 + Math.sin(a) * 51); g.stroke(); } g.lineWidth = 7; g.beginPath(); g.moveTo(64, 26); g.lineTo(64, 64); g.lineTo(88, 78); g.stroke(); });
    // Carved portal: columns, entablature, arched door, crest and two side figures
    const portal = (st, sh, dr) => (w, h) => {
      const b = (x, y, a, q, col) => { g.fillStyle = col; g.fillRect(x, y, a, q); };
      b(20, 150, 216, 234, st); b(8, 142, 240, 20, st); b(8, 160, 240, 4, sh); b(24, 178, 34, 200, sh); b(198, 178, 34, 200, sh); for (let y = 184; y < 372; y += 24) { b(28, y, 26, 18, st); b(202, y, 26, 18, st); }
      arch(70, 186, 176, h, sh); arch(80, 176, 186, h, dr); b(126, 236, 4, 148, '#0d0a07'); b(80, 234, 96, 5, '#0d0a07'); for (const x of [90, 136]) { b(x, 252, 30, 52, 'rgba(255,230,190,.12)'); b(x, 316, 30, 56, 'rgba(255,230,190,.12)'); }
      g.fillStyle = st; g.beginPath(); g.moveTo(60, 144); g.quadraticCurveTo(84, 84, 128, 80); g.quadraticCurveTo(172, 84, 196, 144); g.fill(); g.strokeStyle = sh; g.lineWidth = 6; for (const r of [14, 26]) { g.beginPath(); g.arc(128, 122, r, 0, 7); g.stroke(); }
      for (const [x, y, s] of [[128, 62, 1.15], [34, 124, 1], [222, 124, 1]]) { g.fillStyle = st; g.beginPath(); g.arc(x, y - 14 * s, 10 * s, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y + 8 * s, 15 * s, 18 * s, 0, 0, 7); g.fill(); g.fillStyle = sh; g.fillRect(x - 3, y, 3, 16); }
    };
    cell('portal', 0, 2, portal('#6f675a', '#3f392f', '#2a1d13'), 2, 3); cell('portalp', 2, 2, portal('#cbbfa4', '#8b7f68', '#33241a'), 2, 3);
    const sign = (n, i, j, w, txt, fg, bg, px) => cell(n, i, j, (a, h) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, a, h); } g.fillStyle = fg; g.font = `bold ${px}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, a / 2, h / 2 + 4, a - 16); }, w, 1);
    sign('s_vana', 4, 2, 5, 'VANA APTEEK', '#2b2420', null, 84); sign('s_apt', 9, 2, 4, 'APTEEK', '#2b2420', null, 96); sign('s_koit', 13, 2, 2, 'KOIT', '#f2e6c4', '#2d2623', 84);
    sign('s_ait', 4, 3, 2, 'AIT', '#efe5cb', '#3c4a3e', 90); sign('s_vald', 6, 3, 5, 'E. VALDMANN', '#2b2420', null, 84); sign('s_hot', 11, 3, 3, 'HOTELL PETERBURG', '#f1ead6', '#1f2430', 50); sign('s_meie', 4, 4, 3, 'MEIE ELU', '#2b2420', '#e6dcc2', 70);
    return c;
  }

  NR.keyBuildings = (kit) => {
    const { bl, rgb, frame, claim, corners, fits, house, houses, spire, ground } = kit, P = bl.plain, WHT = rgb('#f4efe2'), STONE = rgb('#a79f90'), IRON = [.12, .13, .14], N = [1, 1, 1], made = W_list();
    function W_list() { return (NR.world.keyList = []); }

    // Find the nearest free spot for a front centred at a plan pixel; `yard` keeps room for steps or a porch.
    function place(name, px, py, h, w, d, yard = 0) {
      const [cx, cz] = NR.toWorld([px, py]), f = frame(cx, cz, h), D = d + yard; let best = null, bc = 1e9;
      for (let a = -6; a <= 6; a += .3) for (let b = -4; b <= 7; b += .1) { const c = Math.abs(a) * 1.3 + b + 4; // closest to the street wins
        if (c >= bc) continue; const q = f(a, 0, -b - D / 2), o = claim(q[0], q[2], h, w, D); if (fits(o)) { best = [a, b]; bc = c; } }
      if (!best) { console.warn('no room for ' + name); return null; }
      const [a, b] = best, q = f(a, 0, -b - yard - d / 2), o = claim(q[0], q[2], h, w, d);
      if (yard) { const y = f(a, 0, -b - yard / 2); houses.push(claim(y[0], y[2], h, w, yard - .2)); }
      o.name = name; o.moved = +bc.toFixed(1); made.push(o); return o;
    }
    // Body and roof come from house(); this adds the four faces to draw on. face(u, y, out)
    function body(o, p) {
      house(Object.assign(o, { floors: 2, big: true, real: true, steep: .95 }, p)); const f = frame(o.x, o.z, o.h), w = o.w / 2, d = o.d / 2;
      return { f, w, d, y: o.y1, ey: o.ey, ry: o.ry, col: o.col, F: (u, y, t) => f(u, y, d + t), R: (u, y, t) => f(w + t, y, -u), L: (u, y, t) => f(-w - t, y, u), K: (u, y, t) => f(-u, y, -d - t) };
    }
    const art = (F, n, u, y, w, h, t = .06) => { const c = CELL[n]; bl.art.quad(F(u - w / 2, y, t), F(u + w / 2, y, t), F(u + w / 2, y + h, t), F(u - w / 2, y + h, t), [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]], N); };
    const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    function slab(F, u0, u1, y0, y1, t0, t1, col, b = P) {
      const q = (a, c, d, e) => b.quad(a, c, d, e, uv, col);
      q(F(u0, y0, t1), F(u1, y0, t1), F(u1, y1, t1), F(u0, y1, t1)); q(F(u0, y1, t1), F(u1, y1, t1), F(u1, y1, t0), F(u0, y1, t0)); q(F(u0, y0, t0), F(u1, y0, t0), F(u1, y0, t1), F(u0, y0, t1));
      q(F(u0, y0, t0), F(u0, y0, t1), F(u0, y1, t1), F(u0, y1, t0)); q(F(u1, y0, t1), F(u1, y0, t0), F(u1, y1, t0), F(u1, y1, t1));
    }
    // Row of openings; `us` are positions along the face
    const row = (F, us, n, y, w, h, t) => us.forEach((u, i) => { const k = Array.isArray(n) ? n[i] : n; if (k) art(F, k, u, y, w, h, t); });
    const sills = (F, us, y, w, col = WHT) => us.forEach(u => slab(F, u - w / 2 - .1, u + w / 2 + .1, y - .12, y, 0, .16, col));
    const pilaster = (F, u, y0, y1, w, col = WHT) => { slab(F, u - w / 2, u + w / 2, y0, y1, 0, .2, col); slab(F, u - w / 2 - .14, u + w / 2 + .14, y0, y0 + .45, 0, .3, col); slab(F, u - w / 2 - .16, u + w / 2 + .16, y1 - .4, y1, 0, .34, col); };
    const every = (n, a, b) => Array.from({ length: n }, (_, i) => a + (b - a) * (i + .5) / n);
    // Small triangular or curved hood over a window
    function hood(F, u, y, w, round, col = WHT) {
      const n = round ? 6 : 2, hgt = round ? .34 : .46, p = (i) => { const s = i / n; return [u - w / 2 + w * s, y + .1 + (round ? hgt * Math.sin(Math.PI * s) : hgt * (1 - Math.abs(2 * s - 1)))]; };
      slab(F, u - w / 2, u + w / 2, y, y + .1, 0, .28, col);
      for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1); P.quad(F(a[0], y + .1, .2), F(b[0], y + .1, .2), F(b[0], b[1], .2), F(a[0], a[1], .2), uv, col); P.quad(F(a[0], a[1], .3), F(b[0], b[1], .3), F(b[0], b[1], 0), F(a[0], a[1], 0), uv, col); }
    }
    // Large gable-shaped pediment whose little roof runs back into the main one
    function pediment(F, u, y, w, rise, back, col, roof) {
      const a = u - w / 2, b = u + w / 2, t = .35; P.tri(F(a, y, t), F(b, y, t), F(u, y + rise, t), [[0, 0], [1, 0], [.5, 1]], col); slab(F, a - .2, b + .2, y - .3, y, 0, .6, WHT);
      for (const s of [-1, 1]) { const e = u + s * (w / 2 + .3), T = y + rise + .25, E = y - .02, q = [F(e, E, .7), F(u, T, .7), F(u, T, -back), F(e, E, -back)], k = [[0, 0], [w / 5, 0], [w / 5, back / 2.6], [0, back / 2.6]]; if (s > 0) bl.roof.quad(...q, k, roof); else bl.roof.quad(q[1], q[0], q[3], q[2], k, roof);
        const r = [F(e, E - .28, .72), F(u, T - .3, .72), F(u, T, .72), F(e, E, .72)]; if (s < 0) P.quad(...r, uv, WHT); else P.quad(r[1], r[0], r[3], r[2], uv, WHT); }
    }
    // Lathe in local coordinates. n facets, one of them facing straight out
    function turret(f, x, z, prof, col, n = 8, b = P) {
      for (let j = 1; j < prof.length; j++) for (let i = 0; i < n; i++) { const p = (k, q) => { const t = (k - .5) * 2 * Math.PI / n; return f(x + Math.sin(t) * q[0], q[1], z + Math.cos(t) * q[0]); }; b.quad(p(i, prof[j - 1]), p(i + 1, prof[j - 1]), p(i + 1, prof[j]), p(i, prof[j]), uv, col); }
    }
    const facet = (f, x, z, r, i, n = 8) => { const t = i * 2 * Math.PI / n, R = r * Math.cos(Math.PI / n), c = Math.cos(t), s = Math.sin(t); return (u, y, o) => f(x + (R + o) * s + u * c, y, z + (R + o) * c - u * s); };
    const onion = (r, y) => [[r * 1.12, y], [r * 1.16, y + .18], [r * .8, y + r * .3], [r * .92, y + r * .62], [r * .8, y + r * .95], [r * .3, y + r * 1.35], [r * .1, y + r * 1.6], [0, y + r * 2.1]];
    const chimney = (g, u, z, h = 1.5, w = .5) => slab((a, y, t) => g.f(u + a, y, z + t), -w, w, g.ey + (g.ry - g.ey) * .5, g.ry + h, -w * .8, w * .8, [.62, .5, .42]);
    const steps = (F, u, y, w, n = 3) => { for (let i = 0; i < n; i++) slab(F, u - w / 2 - i * .25, u + w / 2 + i * .25, y - 1.6, y - i * .17, 0, .4 + i * .32, STONE); };
    const column = (F, u, t, y0, y1, r = .2) => slab(F, u - r, u + r, y0, y1, t - r, t + r, WHT);

    // ---- Town Hall, Rüütli 9: nine bays, white pilasters, clock pediment, double stair, spire
    { const o = place('Raekoda', 2478, 2157, -Math.PI / 2, 27, 15, 2.7);
      if (o) { const g = body(o, { H: 10.6, col: rgb('#e6c88f'), roof: rgb('#96402a'), hip: true, steep: .85 }), { F, y, ey } = g, us = every(9, -13, 13), sp = us[1] - us[0], ped = 3 * sp + .8;
        row(F, us.filter((u, i) => i !== 4), 'sq', y + .7, 1.1, 1.1); row(F, us.map(u => u), ['win', 'win', 'win', 'win', null, 'win', 'win', 'win', 'win'], y + 3.5, 1.35, 2.5); row(F, us, 'win', y + 7.1, 1.3, 2.2); sills(F, us, y + 7.1, 1.3);
        slab(F, -13.5, 13.5, y + 2.75, y + 3, 0, .22, WHT); for (let i = 0; i <= 9; i++) pilaster(F, -13 + i * sp + (i === 0 ? .1 : i === 9 ? -.1 : 0), y + 3, ey - .3, .55);
        art(F, 'portal', 0, y + 2.75, 2.6, 3.9, .12); pediment(F, 0, ey, ped, 2.7, 6, g.col, o.roof); art(F, 'clock', 0, ey + .45, 1.5, 1.5, .4);
        slab(F, -1.7, 1.7, y - 1.6, y + 2.7, 0, 2.4, STONE); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = s * (1.7 + i * .42), b = s * (1.7 + (i + 1) * .42); slab(F, Math.min(a, b), Math.max(a, b), y - 1.6, y + 2.45 - i * .28, .5, 2.4, STONE); }
        for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = s * (1.9 + i * .42), t = y + 2.45 - i * .28; slab(F, a - .03, a + .03, t, t + .95, 2.3, 2.36, IRON); slab(F, a - .24, a + .24, t + .9, t + .97, 2.28, 2.38, IRON); } slab(F, -1.7, 1.7, y + 3.55, y + 3.65, 2.28, 2.38, IRON); for (let i = -4; i <= 4; i++) slab(F, i * .4 - .03, i * .4 + .03, y + 2.7, y + 3.6, 2.3, 2.36, IRON);
        for (const s of [g.R, g.L]) { const v = every(4, -7, 7); row(s, v, 'sq', y + .7, 1.1, 1.1); row(s, v, 'win', y + 3.5, 1.35, 2.5); row(s, v, 'win', y + 7.1, 1.3, 2.2); for (const u of [-7.2, 7.2]) pilaster(s, u, y + 3, ey - .3, .55); }
        art(g.R, 's_ait', 4.8, y + 2.05, 1.9, .65, .1); art(F, 's_ait', 11.6, y + 2.05, 1.9, .65, .1);
        slab((a, h, t) => g.f(a, h, t), -2.2, 2.2, o.ry - 2.6, o.ry + 2.6, -2.2, 2.2, WHT); spire(o.x, o.z, o.ry + 2.6, 2.1, WHT, rgb('#39433f')); } }

    // ---- Exchange (Börs), Suur 26: 4 + 3 + 4 bays, giant pilasters, pediment, arcaded ground floor
    { const o = place('Börs', 2495, 2166.4, Math.PI, 36, 14);
      if (o) { const g = body(o, { H: 11.6, col: rgb('#c3ccd0'), roof: rgb('#4a4d50'), hip: true, steep: .8 }), { F, y, ey } = g, us = [-16, -12.7, -9.4, -6.1, -3.1, 0, 3.1, 6, 9.2, 12.4, 15.6], ps = [-17.6, -14.35, -11.05, -7.75, -4.7, -1.55, 1.55, 4.7, 7.6, 10.8, 14, 17.6];
        slab(F, -18.05, 18.05, y + 3.9, y + 4.25, 0, .28, WHT); slab(F, -18.05, 18.05, ey - 1, ey - .75, 0, .25, WHT);
        ps.forEach(u => { pilaster(F, u, y + 4.25, ey - 1, .62); slab(F, u - .42, u + .42, y - .3, y + 3.9, 0, .1, WHT); });
        row(F, us, ['archwin', 'archwin', 'archwin', 'gate', 'gate', 'gate', 'gate', 'gateg', 'gateg', 'gateg', 'gateg'], y - .05, 1.75, 2.9); row(F, us, 'win', y + 4.75, 1.4, 2.2); us.forEach((u, i) => hood(F, u, y + 7.15, 2, i % 2 === 0)); row(F, us, 'sq', y + 8.7, 1.4, 1.3);
        art(F, 's_apt', -12.7, y + 3.05, 4.6, .8, .16); art(F, 's_koit', -6.1, y + 2.7, 2.3, .85, .7); slab(F, -7.3, -4.9, y + 3.5, y + 3.62, 0, .7, IRON); art(F, 's_ait', 12.4, y + 3.1, 2.4, .6, .16);
        pediment(F, 0, ey, 10.4, 2.7, 6, WHT, o.roof); art(F, 'oval', 0, ey + .75, 1.1, .95, .4);
        for (const s of [g.R, g.L]) { const v = every(4, -6.6, 6.6); row(s, v, 'archwin', y - .05, 1.6, 2.8); row(s, v, 'win', y + 4.75, 1.4, 2.2); row(s, v, 'sq', y + 8.7, 1.4, 1.3); slab(s, -7, 7, y + 3.9, y + 4.25, 0, .28, WHT); }
        chimney(g, -11, 0); chimney(g, 11.5, 0); } }

    // ---- Weigh House (Vaekoda), Rüütli 16: narrow temple front with arched gateways either side
    { const o = place('Vaekoda', 2490.2, 2141.5, 0, 10.6, 11);
      if (o) { const g = body(o, { H: 8.6, col: rgb('#efe8d6'), roof: rgb('#7d3f2c'), gable: true, steep: .55 }), { F, y, ey } = g, us = [-3.2, 0, 3.2];
        slab(F, -5.4, 5.4, y + 3.85, y + 4.1, 0, .25, WHT); for (const u of [-4.85, -1.75, 1.75, 4.85]) pilaster(F, u, y + 4.1, ey - .3, .55);
        row(F, us, 'win', y + 4.7, 1.35, 2.5); row(F, us, ['sq', 'dark', 'door'], y, 1.6, 2.9); slab(F, -5.45, 5.45, ey - .3, ey, 0, .45, WHT);
        art(g.F, 'win', -3.2, y + .9, 1.3, 1.7, .08);
        for (const s of [-1, 1]) { const x = s * 6.45, A = (u, h, t) => g.f(x + u, h, g.d + t), q = g.f(x, 0, 0); houses.push(claim(q[0], q[2], 0, 2, 11)); slab(A, -1.15, 1.15, y - 1.2, y + 3.5, -.6, 0, o.col); art(A, 'dark', 0, y - .1, 1.5, 2.7); slab(A, -1.2, 1.2, y + 3.5, y + 3.7, -.7, .15, rgb('#8d4a34')); } } }

    // ---- Old Pharmacy (Vana apteek), Berndt Erich's house, Rüütli 18: stepped gables, dark portal, oriel
    { const o = place('Vana apteek', 2502.6, 2141.5, 0, 29.5, 11);
      if (o) { const g = body(o, { H: 7.2, col: rgb('#f1eada'), roof: rgb('#8a4530'), step: true, steep: 1.25 }), { F, f, y, ey, d } = g, us = [-13.4, -11, -8, -5.2, -2.3, 3.2, 10.6, 13.2];
        row(F, us, 'cas', y + 4.25, 1.15, 1.8); sills(F, us, y + 4.25, 1.15); row(F, us, ['shut', 'door', 'shut', 'door', 'cas', 'cas', 'cas', 'cas'], y + .85, 1.15, 1.9); art(F, 'door', -11, y - .1, 1.3, 2.6, .1); art(F, 'door', -5.2, y - .1, 1.2, 2.6, .1);
        art(F, 'portal', .4, y - .1, 2.7, 4.05, .12); steps(F, .4, y, 2.2); art(F, 'sundial', .4, y + 4.4, 1, 1.35, .08);
        const X = 7, r = 2; turret(f, X, d, [[.5, y + 2.7], [r, y + 3.3], [r, ey + .35], [r * 1.12, ey + .45]], o.col, 8); turret(f, X, d, onion(r, ey + .45), rgb('#4b4540'), 8); for (const i of [0, 1, 7]) art(facet(f, X, d, r, i), 'cas', 0, y + 4.3, 1.35, 1.6, .05);
        slab(F, X - 1.5, X + 1.5, y - 1, y + 2.75, 0, 1.2, o.col); art(F, 'door', X, y - .05, 1.15, 2.5, 1.24); for (const s of [-1, 1]) art(F, 'cas', X + s * 1.02, y + .9, .8, 1.5, 1.24); steps((a, h, t) => F(a, h, t + 1.2), X, y, 1.3);
        art(F, 's_vana', 11.7, y + 3.05, 4.3, .75, .07); art(g.R, 'cas', 0, ey + 1.6, .9, 1.2); chimney(g, 3, -.6, 1.2); chimney(g, -9, -.6, 1.2); } }

    // ---- Corner house, Suur 21: tall roof, gable to Rüütli, carved portal, round corner oriel
    { const o = place('Suur 21', 2517.3, 2135.5, 1.81, 22, 12);
      if (o) { const g = body(o, { H: 7.3, col: rgb('#efe6d0'), roof: rgb('#7a4433'), steep: 1.35 }), { F, f, y, ey, w, d } = g, us = [-9.6, -7.2, -4, -1.6, 1.6, 4.4, 7.2];
        row(F, us, 'cas', y + 4.35, 1.2, 1.85); sills(F, us, y + 4.35, 1.2); row(F, us, ['cas', 'cas', null, null, null, 'cas', 'cas'], y + .9, 1.2, 1.9); art(F, 'door', -3.2, y - .1, 1.3, 2.6); art(F, 'cas', -4.6, y + .7, 1.2, 1.9); art(F, 'cas', -1.8, y + .7, 1.2, 1.9); art(F, 'portal', 1.6, y - .1, 2.7, 4.05, .12); steps(F, 1.6, y, 2.2);
        const r = 1.35; turret(f, w, d, [[.15, y + 2.6], [r, y + 3.7], [r, ey - .5], [r * 1.1, ey - .4]], o.col, 12); turret(f, w, d, onion(r, ey - .4), rgb('#4b4540'), 12); for (const i of [0, 1.5, 3]) art(facet(f, w, d, r, i, 12), 'cas', 0, y + 4.5, .65, 1.4, .06);
        row(g.R, [-1.6, 2.6], 'cas', y + 4.35, 1.2, 1.85); row(g.R, [-1.6, 2.6], 'cas', y + .9, 1.2, 1.9); row(g.R, [-1.7, 0, 1.7], 'cas', ey + 1, .9, 1.3); row(g.R, [-.9, .9], 'cas', ey + 3.4, .8, 1.2); chimney(g, -5, 0); } }

    // ---- Suur 19, Valdmann's café on the corner facing the square
    { const o = place('Suur 19', 2512.2, 2155, 1.83, 18, 11);
      if (o) { const g = body(o, { H: 6.8, col: rgb('#e9dcbd'), roof: rgb('#94503a'), hip: true, steep: 1 }), { F, y } = g, us = every(5, -8.6, 8.6);
        row(F, us, 'cas', y + 4, 1.2, 1.8); sills(F, us, y + 4, 1.2); row(F, us, ['cas', 'door', 'cas', 'cas', 'cas'], y + .7, 1.3, 2); art(F, 'door', us[1], y - .1, 1.4, 2.8, .1); art(F, 's_vald', us[1], y + 2.95, 4.4, .75); steps(F, us[1], y, 1.4, 2);
        const v = every(3, -5, 5); row(g.L, v, 'cas', y + 4, 1.2, 1.8); row(g.L, v, 'cas', y + .7, 1.3, 2); chimney(g, 0, 0, 1.1); } }

    // ---- Poorten house, Rüütli 24 (1693): after a measured facade drawing. 35 m wide, 11 m to the eaves
    { const o = place('Poorteni maja', 2564, 2149.4, .17, 35, 12);
      if (o) { const g = body(o, { H: 10.6, col: rgb('#eadfc6'), roof: rgb('#6f4434'), steep: 1.5 }), { F, y, ey } = g, us = [-14.8, -12.1, -9.3, -5.3, -2.2, 1.2, 4.6, 8, 10.8, 13.8].map(u => u + .1), ps = [-3.8, -.75, 3.2, 6.1];
        row(F, us, 'win', y + 6.6, 1.75, 2.3); row(F, us.map((u, i) => i === 5 ? 99 : u).filter(u => u < 99), 'win', y + 2.2, 1.75, 2.3); art(F, 'portalp', 1.2, y - .3, 3.5, 6.1, .12); steps(F, 1.2, y, 2.4);
        for (const u of ps) pilaster(F, u, y - .1, ey - 1, .75); slab(F, -17.55, 17.55, ey - 1, ey - .75, 0, .25, WHT); for (const u of [-9.3, -2.2, 4.7, 11.7]) art(F, 'gate', u, y - .3, 1.7, 1.95, .1); for (const u of [-15, -5, 8.5, 14.5]) art(F, 'grate', u, y + .1, .7, .55, .1);
        pediment(F, 1.15, ey, 10.6, 3.1, 7, o.col, o.roof); art(F, 'oval', 1.15, ey + .8, 1.6, 1.3, .4);
        for (const s of [g.R, g.L]) { row(s, [-3, .2, 3.4], 'win', y + 2.2, 1.4, 2.3); row(s, [-3, .2, 3.4], 'win', y + 6.6, 1.4, 2.3); row(s, [-1.7, 1.7], 'cas', ey + 1.6, 1.1, 1.6); }
        chimney(g, -6.4, 0, 2, 1); chimney(g, 6.2, 0, 1.6, 1); } }

    // ---- Peter I's house, Rüütli 21: onion-domed corner bay, columned porch, balcony on the promenade side
    { const o = place('Peeter I maja', 2607, 2166.5, Math.PI + .21, 14, 20, 2.8);
      if (o) { const g = body(o, { H: 7.6, col: rgb('#d9c08a'), roof: rgb('#5a4a40'), hip: true, steep: 1.05 }), { F, f, L, y, ey, w, d } = g, us = [-3, .4, 3.8];
        row(F, us, 'cas', y + 4.6, 1.3, 1.8); row(F, us, ['cas', null, 'cas'], y + 1.1, 1.3, 1.8); art(F, 'door', .4, y, 1.4, 2.8);
        slab(F, -1.9, 2.7, y - 1.6, y, 0, 2.5, STONE); steps((a, h, t) => F(a, h, t + 1.9), .4, y - .1, 3); for (const u of [-1.6, -.2, 1, 2.4]) column(F, u, 2.2, y, y + 2.9, .15); slab(F, -2, 2.8, y + 2.9, y + 3.35, 0, 2.6, WHT); pediment((a, h, t) => F(a, h, t + 2.1), .4, y + 3.4, 4.6, .8, 2, WHT, o.roof);
        const r = 1.8; turret(f, -w, d, [[r, y - 1.5], [r, ey + .2], [r * 1.1, ey + .3]], o.col, 8); turret(f, -w, d, onion(r, ey + .3), rgb('#3f3c3a'), 8); for (const i of [0, 7, 6]) art(facet(f, -w, d, r, i), 'cas', 0, y + 4.6, 1, 1.7, .05);
        const v = every(5, -9, 6.4); row(L, v, 'cas', y + 4.6, 1.2, 1.8); row(L, v, ['cas', 'cas', 'door', 'cas', 'cas'], y + .9, 1.2, 1.9);
        slab(L, -7, 2.5, y + 3.35, y + 3.6, 0, 1.6, WHT); for (const u of [-6.8, -3.7, -.7, 2.3]) column(L, u, 1.4, y - 1, y + 3.35, .16); slab(L, -7, 2.5, y + 4.4, y + 4.5, 1.5, 1.6, WHT); for (let u = -6.9; u < 2.5; u += .45) slab(L, u, u + .1, y + 3.6, y + 4.4, 1.5, 1.58, WHT);
        pediment(L, -2, ey, 5.4, 2.2, 4, o.col, o.roof); art(L, 'cas', -2, ey + .3, .9, 1.1, .4); chimney(g, 0, -4); chimney(g, 1.6, 3); } }

    // ---- Lavretsov house, Rüütli 28 (town museum from 1913): striped Historicist villa with a corner bay
    { const o = place('Lavretsovi maja', 2608.8, 2159, .21, 20, 12);
      if (o) { const g = body(o, { H: 10.4, col: rgb('#c98f6b'), roof: rgb('#55585a'), hip: true, steep: .45 }), { F, f, y, ey, w, d } = g, us = every(6, -9.6, 7.4), STR = rgb('#ead9bd'), v = every(4, -4, 5.8);
        for (const s of [g.F, g.R, g.L]) { const e = s === g.F ? w : d; for (let q = y + .5; q < ey - 1.4; q += 1.05) slab(s, -e - .02, e + .02, q, q + .42, 0, .05, STR); slab(s, -e, e, y + 4.7, y + 5.05, 0, .28, STR); slab(s, -e, e, ey - .9, ey - .3, 0, .32, STR); }
        for (const [s, a] of [[F, us], [g.R, v]]) { row(s, a, 'archwin', y + 1.4, 1.35, 2.5, .1); row(s, a, 'win', y + 5.8, 1.4, 2.7, .1); a.forEach(u => hood(s, u, y + 8.6, 2, false, STR)); } art(F, 'door', us[2], y - .1, 1.6, 3.4, .14);
        const r = 2.1; turret(f, w - .6, d - .6, [[r, y - 1.5], [r, ey + .2], [r * 1.12, ey + .5], [r * 1.12, ey + 1], [r * .9, ey + 1.1], [.3, ey + 2.6], [0, ey + 3.4]], o.col, 8); for (const i of [0, 1, 2]) { const s = facet(f, w - .6, d - .6, r, i); art(s, 'archwin', 0, y + 1.6, .95, 2.1, .05); art(s, 'archwin', 0, y + 5.7, 1.2, 2.9, .05); for (let q = y + .5; q < ey - .6; q += 1.05) slab(s, -.82, .82, q, q + .42, -.02, .03, STR); } } }

    // ---- Hotel Peterburg, Suur 9 / Viru 13: plain three-storey front with a rich portal
    { const o = place('Hotell Peterburg', 2514, 2241.3, Math.PI + .02, 24.5, 12);
      if (o) { const g = body(o, { H: 10.8, col: rgb('#e8dfc9'), roof: rgb('#6b4436'), hip: true, steep: .7 }), { F, y } = g, us = every(7, -11.8, 11.8);
        for (const [b, h] of [[1, 2.1], [4.5, 2.1], [7.9, 1.9]]) { row(F, us, b === 1 ? us.map((u, i) => i === 2 ? null : 'cas') : 'cas', y + b, 1.3, h); row(g.R, every(4, -5.4, 5.4), 'cas', y + b, 1.3, h); } art(F, 'portalp', us[2], y - .1, 2.9, 5, .12); steps(F, us[2], y, 2.3); row(F, us.map((u, i) => i === 2 ? u + 1.7 : u), 'grate', y - .15, .9, .7);
        const S = (u, h, t) => F(us[2] + 1.5 + t, h, u); art(S, 's_hot', 1.1, y + 4.3, 1.9, .8, .04); art((u, h, t) => F(us[2] + 1.5 - t, h, -u), 's_hot', -1.1, y + 4.3, 1.9, .8, .04); chimney(g, -4, 0); chimney(g, 6, 0); } }

    // ---- Suur 1 at the south end: rusticated ground floor, pilasters, canopy and iron balcony
    { const o = place('Suur 1', 2508.7, 2300, 1.6, 22, 12);
      if (o) { const g = body(o, { H: 11.2, col: rgb('#e3d3ae'), roof: rgb('#6a5a50'), hip: true, steep: .5 }), { F, y, ey } = g, us = every(7, -10.6, 10.6);
        for (const [s, a, e] of [[F, us, 11], [g.R, every(4, -5.6, 5.6), 6]]) { for (let q = y; q < y + 3.6; q += .6) slab(s, -e - .03, e + .03, q + .05, q + .55, 0, .09, rgb('#cdbd9b')); slab(s, -e, e, y + 3.8, y + 4.15, 0, .3, WHT); row(s, a, 'cas', y + .9, 1.25, 2.1, .12); row(s, a, 'win', y + 4.8, 1.3, 2.3); a.forEach((u, i) => hood(s, u, y + 7.25, 1.9, i % 2 === 1)); row(s, a, 'sq', y + 8.75, 1.3, 1.35); for (let i = 0; i <= a.length; i++) { const p = a[1] - a[0]; pilaster(s, U(a[0] - p / 2 + i * p, e - .35), y + 4.15, ey - .4, .5); } }
        art(F, 'door', us[3], y, 1.5, 3, .14); slab(F, us[3] - 1.6, us[3] + 1.6, y + 3.3, y + 3.42, 0, 1.9, IRON); for (const s of [-1.5, 1.5]) slab(F, us[3] + s - .04, us[3] + s + .04, y, y + 3.3, 1.8, 1.88, IRON);
        slab(F, us[1] - 1.3, us[1] + 1.3, y + 4.3, y + 4.42, 0, 1, IRON); slab(F, us[1] - 1.3, us[1] + 1.3, y + 5.3, y + 5.36, .95, 1, IRON); for (let u = -1.3; u <= 1.3; u += .2) slab(F, us[1] + u - .02, us[1] + u + .02, y + 4.4, y + 5.3, .95, .99, IRON); art(g.R, 's_meie', -4.2, y + 1.9, 2.2, .8, .16); } }
    function U(v, m) { return Math.max(-m, Math.min(m, v)); }

    // ---- Cathedral row: low shops along Suur, and the churchyard gate towards Viru
    { const o = place('Kiriku rida', 2506.8, 2214.5, 1.57, 34, 3.6);
      if (o) { const g = body(o, { H: 3.3, col: rgb('#e9e0ca'), roof: rgb('#6d6257'), hip: true, steep: .5 }), us = every(11, -16.6, 16.6); row(g.F, us, us.map((u, i) => i % 2 ? 'archwin' : 'gate'), g.y - .05, 1.7, 2.6); for (let i = 0; i <= 11; i++) pilaster(g.F, -16.6 + i * 33.2 / 11, g.y, g.ey - .25, .35); } }
    { const o = place('Kiriku värav', 2512.5, 2235, 0, 8, 1.6);
      if (o) { const f = frame(o.x, o.z, 0), y = ground(o.x, o.z), F = (u, h, t) => f(u, h, .8 + t), K = (u, h, t) => f(-u, h, -.8 + -t); houses.push(o);
        slab(F, -3.9, 3.9, y - 1, y + 4.6, -1.6, 0, WHT); slab(K, -3.9, 3.9, y - 1, y + 4.6, -.1, 0, WHT); art(F, 'gate', 0, y, 2.9, 3.9); for (const u of [-3.3, -2.1, 2.1, 3.3]) pilaster(F, u, y, y + 4.2, .5); slab(F, -4.1, 4.1, y + 4.6, y + 4.9, -1.8, .4, WHT);
        const n = 10; for (let i = 0; i < n; i++) { const p = (k) => { const t = Math.PI * k / n; return [-2.4 * Math.cos(t), y + 4.9 + 1.5 * Math.sin(t)]; }, a = p(i), b = p(i + 1); P.quad(F(a[0], y + 4.9, .1), F(b[0], y + 4.9, .1), F(b[0], b[1], .1), F(a[0], a[1], .1), uv, WHT); P.quad(F(a[0], a[1], .35), F(b[0], b[1], .35), F(b[0], b[1], -1), F(a[0], a[1], -1), uv, WHT); P.quad(F(b[0], y + 4.9, -1), F(a[0], y + 4.9, -1), F(a[0], a[1], -1), F(b[0], b[1], -1), uv, WHT); } art(F, 'oval', 0, y + 5.05, 1.1, .9, .14); } }
    // Keep generated houses out of the churchyard
    { const [x, z] = NR.toWorld([2526, 2217]); houses.push(Object.assign(claim(x, z, .06, 66, 50), { res: true })); }
    return made;
  };
  NR.keyAtlas = atlas;
})();
