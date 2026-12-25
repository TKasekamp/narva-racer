// Real buildings on Suur and Rüütli streets, modelled from period photos.
// Positions are plan pixels of the middle of each front, matched to lots on the 1929 plan. See README for the evidence.
// Local axes: x runs along the front (viewer's right), z points out of the front towards the street.
(function () {
  const W = 2048, H = 2048, CELL = {}; // picture atlas: windows, doors, portals, signs and street name plates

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
    // churches: a pointed window with tracery, doors, belfry openings, blind arches, round windows
    const point = (x0, x1, top, bot, col) => { const w = x1 - x0, s = w * .92; g.fillStyle = col; g.beginPath(); g.moveTo(x0, bot); g.lineTo(x0, top + s); g.quadraticCurveTo(x0 + w * .06, top + s * .42, x0 + w / 2, top); g.quadraticCurveTo(x1 - w * .06, top + s * .42, x1, top + s); g.lineTo(x1, bot); g.fill(); };
    cell('goth', 0, 5, (w, h) => { point(0, 128, 0, h, '#d9d2c1'); point(10, 118, 14, h - 6, '#a59d8b'); g.save(); point(16, 112, 22, h - 12, '#1d262c'); g.clip(); const q = g.createLinearGradient(0, 0, 128, h); q.addColorStop(0, 'rgba(120,140,150,.55)'); q.addColorStop(1, 'rgba(20,28,34,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#8f897b'; for (const x of [45, 77]) g.fillRect(x, 118, 6, h); g.lineWidth = 6; g.strokeStyle = '#8f897b'; for (const [x, y, r] of [[64, 74, 19], [36, 112, 17], [64, 118, 15], [92, 112, 17]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } g.fillStyle = 'rgba(10,12,14,.75)'; for (let y = 140; y < h; y += 15) g.fillRect(0, y, w, 1.6); for (let x = 20; x < 112; x += 10) g.fillRect(x, 134, 1.2, h); g.restore(); }, 1, 3);
    cell('chdoor', 1, 5, (w, h) => { arch(0, 256, 6, h, '#d8d0be'); arch(20, 236, 30, h, '#a9a08c'); arch(36, 220, 50, h, '#c9c0ac'); arch(50, 206, 66, h, '#120d09'); arch(56, 200, 72, h, '#4a3322'); g.fillStyle = '#1d140d'; g.fillRect(125, 72, 6, h); g.fillRect(56, 178, 144, 7); for (const x of [66, 138]) for (const y of [196, 260, 322]) { g.fillStyle = '#2f2015'; g.fillRect(x, y, 52, 50); g.fillStyle = '#5b4130'; g.fillRect(x + 6, y + 6, 40, 38); } g.fillStyle = '#b08c45'; g.beginPath(); g.arc(137, 270, 5, 0, 7); g.fill(); }, 2, 3);
    cell('lant', 3, 5, (w, h) => { arch(0, 128, 0, h, '#eae6da'); arch(16, 112, 16, h - 12, '#1e272d'); g.fillStyle = '#e4dfd0'; g.fillRect(60, 14, 8, h - 20); for (const y of [92, 160, 228, 296]) g.fillRect(14, y, 100, 6); }, 1, 3);
    cell('bell', 4, 5, (w, h) => { arch(0, 128, 0, h, '#ddd6c5'); arch(15, 113, 15, h, '#0e0d0c'); g.fillStyle = '#34302a'; for (let y = 130; y < h; y += 15) g.fillRect(16, y, 96, 6); g.fillStyle = '#4a4032'; g.fillRect(16, 74, 96, 7); g.fillStyle = '#5c4a2a'; g.beginPath(); g.moveTo(46, 116); g.quadraticCurveTo(48, 82, 64, 80); g.quadraticCurveTo(80, 82, 82, 116); g.fill(); }, 1, 2);
    cell('blind', 5, 5, (w, h) => { arch(4, 124, 4, h - 4, '#fbf8ee'); arch(20, 108, 22, h - 8, '#c4bba8'); arch(28, 108, 34, h - 8, '#d8d0be'); }, 1, 2);
    cell('round', 4, 7, () => { for (const [r, c] of [[62, '#ded6c5'], [48, '#232c32']]) { g.fillStyle = c; g.beginPath(); g.arc(64, 64, r, 0, 7); g.fill(); } g.fillStyle = '#d2cab8'; g.fillRect(61, 18, 6, 92); g.fillRect(18, 61, 92, 6); });
    cell('half', 6, 8, (w, h) => { arch(0, 256, 0, 384, '#e4dcc8'); arch(16, 240, 16, 384, '#26313a'); g.fillStyle = '#ece6d6'; for (const x of [70, 125, 180]) g.fillRect(x, 0, 6, h); g.fillRect(0, h - 14, w, 14); }, 2, 1);
    // three single portals: diamond rustication with a bearded head, rusticated pilasters with three balls, broad moulded arch
    cell('portalk', 6, 5, (w, h) => { const st = '#c4b99f', sh = '#80745e', hi = '#e2d9c2', b = (x, y, a, q, c) => { g.fillStyle = c; g.fillRect(x, y, a, q); }; for (const x of [8, 188]) for (let y = 128; y < 384; y += 32) { b(x, y, 60, 30, sh); g.fillStyle = st; g.beginPath(); g.moveTo(x + 2, y + 15); g.lineTo(x + 30, y + 1); g.lineTo(x + 58, y + 15); g.lineTo(x + 30, y + 29); g.fill(); g.fillStyle = hi; g.beginPath(); g.moveTo(x + 2, y + 15); g.lineTo(x + 30, y + 1); g.lineTo(x + 30, y + 15); g.fill(); } arch(60, 196, 132, h, st); for (let i = 1; i < 12; i++) { const a = Math.PI * i / 12; g.strokeStyle = sh; g.lineWidth = 3; g.beginPath(); g.moveTo(128 - Math.cos(a) * 48, 200 - Math.sin(a) * 48); g.lineTo(128 - Math.cos(a) * 68, 200 - Math.sin(a) * 68); g.stroke(); } arch(80, 176, 152, h, '#2c1e14'); b(125, 200, 5, 184, '#0d0a07'); b(80, 198, 96, 6, '#0d0a07'); for (const x of [90, 136]) for (const y of [216, 300]) b(x, y, 30, 68, 'rgba(255,225,180,.13)'); b(0, 100, 256, 28, st); b(0, 122, 256, 6, sh); b(0, 98, 256, 5, hi);
      g.fillStyle = st; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 126, 98); g.quadraticCurveTo(128 + s * 100, 44, 128 + s * 38, 36); g.lineTo(128 + s * 38, 52); g.quadraticCurveTo(128 + s * 84, 60, 128 + s * 92, 98); g.fill(); } b(108, 30, 40, 68, hi); b(114, 38, 28, 54, st); g.fillStyle = hi; g.beginPath(); g.ellipse(128, 142, 14, 17, 0, 0, 7); g.fill(); g.fillStyle = sh; g.beginPath(); g.ellipse(128, 160, 11, 16, 0, 0, 7); g.fill(); b(121, 138, 4, 3, '#40382c'); b(131, 138, 4, 3, '#40382c'); }, 2, 3);
    cell('portalb', 8, 5, (w, h) => { const st = '#bfb59e', sh = '#7c725e', b = (x, y, a, q, c) => { g.fillStyle = c; g.fillRect(x, y, a, q); }; for (const x of [10, 196]) for (let y = 126; y < 384; y += 26) { b(x, y, 50, 24, st); b(x, y + 22, 50, 4, sh); } b(60, 126, 136, 258, st); b(0, 104, 256, 22, st); b(0, 122, 256, 5, sh); arch(68, 188, 138, h, sh); arch(76, 180, 146, h, '#e6e0d0'); arch(80, 176, 150, 200, '#28343c'); g.strokeStyle = '#e6e0d0'; g.lineWidth = 4; for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6; g.beginPath(); g.moveTo(128, 200); g.lineTo(128 - Math.cos(a) * 48, 198 - Math.sin(a) * 48); g.stroke(); } b(80, 198, 96, 186, '#3b2a1d'); b(126, 200, 4, 184, '#0d0a07'); for (const x of [88, 134]) for (const y of [212, 296]) { b(x, y, 34, 74, '#20160e'); b(x + 4, y + 4, 26, 64, '#4d3827'); }
      g.fillStyle = st; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 128, 104); g.lineTo(128 + s * 30, 58); g.lineTo(128 + s * 30, 74); g.lineTo(128 + s * 92, 104); g.fill(); } for (const [x, y] of [[128, 50], [24, 74], [232, 74]]) { b(x - 7, y + 14, 14, y < 60 ? 40 : 16, st); g.fillStyle = '#d5ccb7'; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); g.fillStyle = 'rgba(60,50,38,.4)'; g.beginPath(); g.arc(x + 4, y + 5, 12, 0, 7); g.fill(); } }, 2, 3);
    cell('portalw', 10, 5, (w, h) => { arch(0, 256, 40, h, '#efe9da'); for (const [i, c] of [[12, '#bdb5a2'], [20, '#f4efe2'], [34, '#c8c0ad'], [42, '#efe9da']]) arch(i, 256 - i, 40 + i, h, c); arch(56, 200, 96, h, '#100c08'); arch(60, 196, 100, 176, '#2b3740'); g.fillStyle = '#e9e2d1'; for (const x of [92, 126, 160]) g.fillRect(x, 100, 5, 74); g.fillRect(56, 170, 144, 10); for (const x of [60, 130]) { g.fillStyle = '#6b4a2c'; g.fillRect(x, 180, 66, 204); for (const [y, q] of [[190, 56], [256, 26], [292, 82]]) { g.fillStyle = '#3c2815'; g.fillRect(x + 7, y, 52, q); g.fillStyle = '#7f5a37'; g.beginPath(); g.ellipse(x + 33, y + q / 2, 20, q / 2 - 5, 0, 0, 7); g.fill(); g.fillStyle = '#573a20'; g.beginPath(); g.ellipse(x + 33, y + q / 2, 11, q / 2 - 11, 0, 0, 7); g.fill(); } } g.fillStyle = '#d8d0bd'; g.beginPath(); g.moveTo(108, 26); g.lineTo(148, 26); g.lineTo(141, 92); g.lineTo(115, 92); g.fill(); g.fillStyle = '#9b927d'; g.beginPath(); g.ellipse(128, 58, 9, 16, 0, 0, 7); g.fill(); }, 2, 3);
    cell('shopw', 12, 5, (w, h) => { g.fillStyle = '#e9e2d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8ae98'; g.fillRect(9, 9, w - 18, h - 9); g.fillStyle = '#51402f'; g.fillRect(18, 18, w - 36, h - 18); g.fillStyle = glass(w, h); g.fillRect(27, 27, w - 54, h - 66); for (let i = 0; i < 10; i++) { g.fillStyle = `hsl(${(i * 67) % 360},18%,${36 + (i * 13) % 26}%)`; g.fillRect(36 + i * 19, h - 74 - (i * 29) % 26, 14, 35 + (i * 29) % 26); } g.fillStyle = '#51402f'; g.fillRect(124, 24, 7, h - 60); g.fillRect(24, 74, w - 48, 6); g.fillStyle = 'rgba(210,225,235,.12)'; g.beginPath(); g.moveTo(60, 27); g.lineTo(110, 27); g.lineTo(50, h - 40); g.lineTo(27, h - 40); g.lineTo(27, 110); g.fill(); }, 2, 2);
    cell('wshut', 14, 5, (w, h) => { g.save(); g.translate(64, 0); win(4, 6)(128, h); g.restore(); for (const x of [0, 194]) { g.fillStyle = '#4d5c4c'; g.fillRect(x, 4, 62, h - 8); g.strokeStyle = '#2a352b'; g.lineWidth = 4; g.strokeRect(x + 3, 7, 56, h - 14); for (const y of [24, 134]) { g.strokeRect(x + 12, y, 38, 96); g.fillStyle = '#5f7060'; g.fillRect(x + 16, y + 4, 30, 88); } } }, 2, 2);
    cell('basket', 0, 8, (w, h) => { const pt = (r, c, y) => { g.fillStyle = c; g.beginPath(); g.moveTo(128 - r, h); g.lineTo(128 - r, y + 50); g.quadraticCurveTo(128 - r, y, 128, y); g.quadraticCurveTo(128 + r, y, 128 + r, y + 50); g.lineTo(128 + r, h); g.fill(); }; pt(128, '#cfc6b2', 6); pt(114, '#17110c', 20); pt(110, '#5e4a35', 24); for (let i = 0; i < 15; i++) { g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(22 + i * 15, 26, 2.4, h); } g.fillStyle = '#17110c'; g.fillRect(126, 24, 4, h); g.fillStyle = '#2a2622'; for (const y of [92, 206]) { g.fillRect(20, y, 90, 7); g.fillRect(146, y, 90, 7); } }, 2, 2);
    cell('hatch', 2, 8, (w, h) => { g.fillStyle = '#cfc6b2'; g.fillRect(0, 0, w, h); g.fillStyle = '#17110c'; g.fillRect(10, 10, 108, h - 14); g.fillStyle = '#654d37'; g.fillRect(14, 14, 48, h - 22); g.fillRect(66, 14, 48, h - 22); g.fillStyle = 'rgba(0,0,0,.4)'; for (let i = 0; i < 4; i++) { g.fillRect(24 + i * 11, 14, 2, h - 22); g.fillRect(76 + i * 11, 14, 2, h - 22); } g.fillStyle = '#24201c'; for (const y of [44, 190]) { g.fillRect(14, y, 44, 8); g.fillRect(70, y, 44, 8); } }, 1, 2);
    cell('d1668', 3, 8, (w, h) => { g.fillStyle = '#26231f'; g.font = 'bold 104px Georgia'; g.textAlign = 'center'; g.fillText('1 6 6 8', w / 2, 100, w - 12); }, 2, 1);
    // shop signs, one strip each: documented businesses only, see NR.BUSINESS
    { const L = [['#e3d4ab', '#5a2c18'], ['#2f3d35', '#dcc27a'], ['#ece6d6', '#23405a'], ['#26384a', '#e6dcc0'], ['#6d1f1b', '#f1e4c3'], ['#d9cba6', '#33241a'], ['#1f2224', '#cfb060']], T = [...new Set(NR.BUSINESS.flatMap(b => b[4].map(q => q[0])).concat('AJALEHED', 'TELEFON', 'TAKSO', 'BENSIIN'))]; T.forEach((t, i) => cell('b_' + t, (i % 5) * 3.2, 10 + (i / 5 | 0) * .5, (w, h) => { const [bg, fg] = L[(i * 3 + (i / 5 | 0)) % 7]; g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.globalAlpha = .55; g.lineWidth = 2; g.strokeRect(5, 5, w - 10, h - 10); g.globalAlpha = 1; g.fillStyle = fg; g.font = `bold 42px ${i % 3 ? 'Georgia' : 'Arial Narrow, Arial'}`; { const k = (w - 24) / g.measureText(t).width; if (k < .75) g.font = g.font.replace(/[\d.]+px/, 42 * k / .75 + 'px'); } /* long names get smaller letters, not only narrower ones */ g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h / 2 + 2, w - 24); }, 3.2, .5)); if (T.length > 60) console.warn('sign atlas full'); }
    // cinema posters without real film titles: a couple, a horseman, a ship
    [['film0', 5, 8, 1, 2, '#c9b27c', '#6d1f1b'], ['film1', 6, 9, 1, 1, '#8ea3a5', '#1f2f3f'], ['film2', 7, 9, 1, 1, '#b9543a', '#f2e6c8']].forEach(([n, i, j, a, b, bg, fg], k) => cell(n, i, j, (w, h) => { const H = 180; g.scale(1, h / H); g.fillStyle = bg; g.fillRect(0, 0, w, H); g.fillStyle = fg; g.globalAlpha = .85; g.beginPath(); if (k === 0) { g.arc(46, 74, 17, 0, 7); g.fill(); g.beginPath(); g.arc(80, 66, 19, 0, 7); g.fill(); g.beginPath(); g.ellipse(44, 128, 28, 38, 0, Math.PI, 0); g.ellipse(84, 128, 34, 44, 0, Math.PI, 0); } else if (k === 1) { g.ellipse(62, 100, 34, 16, 0, 0, 7); g.fill(); g.fillRect(34, 104, 6, 28); g.fillRect(50, 104, 6, 28); g.fillRect(74, 104, 6, 28); g.fillRect(88, 104, 6, 28); g.fillRect(56, 56, 14, 36); g.beginPath(); g.arc(63, 48, 9, 0, 7); g.fill(); g.beginPath(); g.moveTo(84, 96); g.lineTo(108, 62); g.lineTo(114, 74); g.lineTo(96, 108); } else { g.moveTo(14, 100); g.lineTo(114, 100); g.lineTo(98, 126); g.lineTo(28, 126); g.fill(); g.fillRect(52, 62, 12, 38); g.fillRect(74, 62, 12, 38); g.beginPath(); g.moveTo(0, 126); g.lineTo(128, 126); g.lineTo(128, 132); g.lineTo(0, 132); } g.fill(); g.globalAlpha = 1; g.font = 'bold 25px Georgia'; g.textAlign = 'center'; g.fillText('TÄNA', 64, 28); g.fillRect(12, 142, 104, 4); g.fillRect(24, 152, 80, 4); g.fillRect(18, 162, 92, 4); g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, H - 10); }, a, b));
    // street name plates: white on dark blue is a guess
    NR.streetNames.forEach((t, i) => cell('n_' + t, 8 + (i % 4) * 2, 8 + (i / 4 | 0) * .25, (w, h) => { g.fillStyle = '#e9e6dc'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f3560'; g.fillRect(2, 2, w - 4, h - 4); g.fillStyle = '#f2efe6'; g.font = 'bold 21px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h / 2 + 1, w - 14); }, 2, .25));
    return c;
  }
  NR.keyCell = CELL;

  NR.keyBuildings = (kit) => {
    const { bl, rgb, frame, claim, corners, fits, house, houses, spire, ground, dormer } = kit, P = bl.plain, WHT = rgb('#f4efe2'), STONE = rgb('#a79f90'), IRON = [.12, .13, .14], N = [1, 1, 1], made = W_list();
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

    // Business sign from NR.BUSINESS
    const shop = (F, n, u, y, w = 2.6, t = .1) => { slab(F, u - w / 2 - .03, u + w / 2 + .03, y - .03, y + w * .16 + .03, 0, t, IRON); art(F, 'b_' + n, u, y, w, w * .16, t + .012); };
    // Keep only part of a wide lot for the house itself; the rest takes a yard wall
    const part = (o, dx, w) => { const c = frame(o.x, o.z, o.h)(dx, 0, 0), q = Object.assign(claim(c[0], c[2], o.h, w, o.d), { name: o.name, moved: o.moved }); made[made.indexOf(o)] = q; return q; };
    const dormers = (g, us, zf, w = .6, h = 1.15) => { const k = (g.ry - g.ey) / g.d; for (const u of us) dormer(g.f, u, w, zf, zf - h / k - .3, g.ey + (g.d - zf) * k + .05, h, g.col, g.o.roof); };
    const lamp = (F, u, y) => { slab(F, u - .03, u + .03, y + .5, y + .56, 0, .5, IRON); slab(F, u - .13, u + .13, y, y + .46, .3, .56, [.72, .66, .5]); slab(F, u - .17, u + .17, y + .46, y + .54, .26, .6, IRON); };
    const rail = (F, a, b, t0, t1, y, h = .95) => { slab(F, a, b, y + h, y + h + .06, t0, t1, IRON); const n = Math.max(1, Math.round((b - a) / .24)), m = Math.max(1, Math.round((t1 - t0) / .24)); if (b - a > t1 - t0) for (let i = 0; i <= n; i++) slab(F, a + (b - a) * i / n - .015, a + (b - a) * i / n + .015, y, y + h, t0, t1, IRON); else for (let i = 0; i <= m; i++) slab(F, a, b, y, y + h, t0 + (t1 - t0) * i / m - .015, t0 + (t1 - t0) * i / m + .015, IRON); };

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
        art(F, 's_apt', -12.7, y + 3.05, 4.6, .8, .16); shop(F, 'J. LUSTI APTEEK', -16, y + 3.05, 2.6, .16); art(F, 's_koit', -6.1, y + 2.7, 2.3, .85, .7); for (const u of [-7.65, -4.6]) { art(F, 'film' + (u > -5 ? 1 : 0), u, y + .9, .8, 1.15, .14); } slab(F, -7.3, -4.9, y + 3.5, y + 3.62, 0, .7, IRON); art(F, 's_ait', 12.4, y + 3.1, 2.4, .6, .16);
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
        shop(F, 'TARTU PANK', -5.2, y + 3.05, 2.6); art(F, 's_vana', 11.7, y + 3.05, 4.3, .75, .07); art(g.R, 'cas', 0, ey + 1.6, .9, 1.2); chimney(g, 3, -.6, 1.2); chimney(g, -9, -.6, 1.2); } }

    // ---- Corner house, Suur 21: tall roof, gable to Rüütli, carved portal, round corner oriel
    { const o = place('Suur 21', 2517.3, 2135.5, 1.81, 22, 12);
      if (o) { const g = body(o, { H: 7.3, col: rgb('#efe6d0'), roof: rgb('#7a4433'), steep: 1.35 }), { F, f, y, ey, w, d } = g, us = [-9.6, -7.2, -4, -1.6, 1.6, 4.4, 7.2];
        row(F, us, 'cas', y + 4.35, 1.2, 1.85); sills(F, us, y + 4.35, 1.2); row(F, us, ['cas', 'cas', null, null, null, 'cas', 'cas'], y + .9, 1.2, 1.9); art(F, 'door', -3.2, y - .1, 1.3, 2.6); art(F, 'cas', -4.6, y + .7, 1.2, 1.9); art(F, 'cas', -1.8, y + .7, 1.2, 1.9); art(F, 'portal', 1.6, y - .1, 2.7, 4.05, .12); steps(F, 1.6, y, 2.2);
        const r = 1.35; turret(f, w, d, [[.15, y + 2.6], [r, y + 3.7], [r, ey - .5], [r * 1.1, ey - .4]], o.col, 12); turret(f, w, d, onion(r, ey - .4), rgb('#4b4540'), 12); for (const i of [0, 1.5, 3]) art(facet(f, w, d, r, i, 12), 'cas', 0, y + 4.5, .65, 1.4, .06);
        row(g.R, [-1.6, 2.6], 'cas', y + 4.35, 1.2, 1.85); row(g.R, [-1.6, 2.6], 'cas', y + .9, 1.2, 1.9); row(g.R, [-1.7, 0, 1.7], 'cas', ey + 1, .9, 1.3); row(g.R, [-.9, .9], 'cas', ey + 3.4, .8, 1.2); shop(F, 'PUHTUS · PIIMASAADUSED', -8.4, y + 3.05, 2.8); shop(F, 'JUUKSETÖÖSTUS EVE', 5.8, y + 3.05, 2.8); chimney(g, -5, 0); } }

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
        const S = (u, h, t) => F(us[2] + 1.5 + t, h, u); art(S, 's_hot', 1.1, y + 4.3, 1.9, .8, .04); art((u, h, t) => F(us[2] + 1.5 - t, h, -u), 's_hot', -1.1, y + 4.3, 1.9, .8, .04); shop(F, 'ELEKTRA · ELEKTRITARBED', us[5], y + 3.45, 3); shop(F, 'TENSING · PAGAR', us[0], y + 3.45, 2.8); chimney(g, -4, 0); chimney(g, 6, 0); } }

    // ---- Suur 1 at the south end: rusticated ground floor, pilasters, canopy and iron balcony
    { const o = place('Suur 1', 2508.7, 2300, 1.6, 22, 12);
      if (o) { const g = body(o, { H: 11.2, col: rgb('#e3d3ae'), roof: rgb('#6a5a50'), hip: true, steep: .5 }), { F, y, ey } = g, us = every(7, -10.6, 10.6);
        for (const [s, a, e] of [[F, us, 11], [g.R, every(4, -5.6, 5.6), 6]]) { for (let q = y; q < y + 3.6; q += .6) slab(s, -e - .03, e + .03, q + .05, q + .55, 0, .09, rgb('#cdbd9b')); slab(s, -e, e, y + 3.8, y + 4.15, 0, .3, WHT); row(s, a, 'cas', y + .9, 1.25, 2.1, .12); row(s, a, 'win', y + 4.8, 1.3, 2.3); a.forEach((u, i) => hood(s, u, y + 7.25, 1.9, i % 2 === 1)); row(s, a, 'sq', y + 8.75, 1.3, 1.35); for (let i = 0; i <= a.length; i++) { const p = a[1] - a[0]; pilaster(s, U(a[0] - p / 2 + i * p, e - .35), y + 4.15, ey - .4, .5); } }
        art(F, 'door', us[3], y, 1.5, 3, .14); slab(F, us[3] - 1.6, us[3] + 1.6, y + 3.3, y + 3.42, 0, 1.9, IRON); for (const s of [-1.5, 1.5]) slab(F, us[3] + s - .04, us[3] + s + .04, y, y + 3.3, 1.8, 1.88, IRON);
        slab(F, us[1] - 1.3, us[1] + 1.3, y + 4.3, y + 4.42, 0, 1, IRON); slab(F, us[1] - 1.3, us[1] + 1.3, y + 5.3, y + 5.36, .95, 1, IRON); for (let u = -1.3; u <= 1.3; u += .2) slab(F, us[1] + u - .02, us[1] + u + .02, y + 4.4, y + 5.3, .95, .99, IRON); shop(F, 'O. NIELÄNDERI TRÜKIKODA', us[5], y + 3.2, 3, .2); shop(F, 'GRIGORJEV · RAAMATUD', us[1], y + 3.2, 3, .2); art(g.R, 's_meie', -4.2, y + 1.9, 2.2, .8, .16); } }
    function U(v, m) { return Math.max(-m, Math.min(m, v)); }

    // ---- Rüütli 12, Gödert Hartmann's house (1684): one storey, steep gable to the street, yard wall with a wide gate
    { const q = place('Rüütli 12', 2471, 2141.5, 0, 18, 12);
      if (q) { const o = part(q, -4.2, 9.4), g = body(o, { H: 3.5, col: rgb('#eadfc4'), roof: rgb('#96503a'), gable: true, steep: 1.4 }), { F, y, ey } = g;
        for (const u of [-3, 3]) { art(F, 'wshut', u, y + .85, 2.5, 1.75); sills(F, [u], y + .85, 1.4); } art(F, 'door', 0, y - .1, 1.25, 2.55, .1); steps(F, 0, y, 1.2, 1); shop(F, 'TOIDUKAUPLUS', 0, y + 2.75, 2.9); art(F, 'cas', 0, ey + 1.15, .95, 1.35);
        const f2 = frame(o.x, o.z, o.h - Math.PI / 2), k = 1.4; for (const u of [-3.4, .4]) dormer(f2, u, .6, 3.2, 2.05, ey + (4.7 - 3.2) * k + .05, 1.15, g.col, o.roof); chimney({ ...g, f: f2 }, 1.5, 0);
        const A = (u, h, t) => g.f(8.95 + u, h, g.d + t), c = A(0, 0, -.25), WL = rgb('#d8ccb0'), TI = rgb('#8d4a34'); houses.push(claim(c[0], c[2], o.h, 8.3, .5)); slab(A, -4.15, 4.15, y - 1.2, y + 3, -.45, 0, WL, bl.plast); slab(A, -4.2, 4.2, y + 3, y + 3.18, -.62, .18, TI); slab(A, -4.2, 4.2, y + 3.18, y + 3.34, -.4, -.05, TI); art(A, 'basket', 1.2, y - .1, 3.4, 2.75); art(A, 'door', -2.6, y - .1, 1.05, 2.1); } }

    // ---- Suur 2 and Suur 4 at Eha street: P. Hoffmann's house with a near-blind gable, and the Bank of Estonia
    { const o = place('Suur 2', 2501, 2320.3, -Math.PI / 2, 13.5, 9.5);
      if (o) { const g = body(o, { H: 6.5, col: rgb('#e6d8b8'), roof: rgb('#a35a40'), steep: 1.4 }), { F, y, ey } = g, us = every(4, -6.5, 6.5); row(F, us, 'cas', y + 4, 1.15, 1.75); sills(F, us, y + 4, 1.15); us.forEach(u => hood(F, u, y + 5.85, 1.7, true, STONE)); row(F, us, ['cas', 'door', 'cas', 'cas'], y + .85, 1.15, 1.8); art(F, 'door', us[1], y - .1, 1.35, 2.7, .1); us.forEach((u, i) => i !== 1 && hood(F, u, y + 2.75, 1.7, true, STONE)); steps(F, us[1], y, 1.3, 2);
        for (const [u, h] of [[-2.6, 1.4], [2.2, 1.6], [-.4, 4.4], [2.9, 4.7], [-1.8, ey - y + .8], [1.6, ey - y + .9], [0, ey - y + 3.6]]) { slab(g.R, u - .24, u + .24, y + h - .1, y + h + 1, 0, .05, STONE); slab(g.R, u - .12, u + .12, y + h, y + h + .9, 0, .07, [.05, .05, .06]); } chimney(g, -2, 0, 1.2); } }
    { const o = place('Suur 4', 2501.6, 2304.5, -Math.PI / 2 - .04, 15, 12, 1.5);
      if (o) { const g = body(o, { H: 9.2, col: rgb('#e9e4d4'), roof: rgb('#8a4a38'), hip: true, steep: .75 }), { F, L, y, ey } = g, us = every(5, -7.2, 7.2), v = every(4, -5.6, 5.6), BL = rgb('#a9a190');
        for (const [s, e] of [[F, 7.5], [L, 6], [g.R, 6]]) { slab(s, -e - .05, e + .05, y - .5, y + 1.55, 0, .1, BL); slab(s, -e, e, y + 1.55, y + 1.75, 0, .2, WHT); slab(s, -e, e, ey - .8, ey - .5, 0, .3, WHT); }
        row(F, us.filter((u, i) => i !== 2), 'grate', y + .45, 1, .75, .13); row(F, us.filter((u, i) => i !== 2), 'win', y + 2.4, 1.35, 2.3); row(F, us, 'win', y + 6, 1.35, 2.1); sills(F, us, y + 6, 1.35); row(L, v, 'win', y + 6, 1.3, 2.1); row(L, v, [null, 'win', 'win', 'win'], y + 2.4, 1.3, 2.3); art(L, 'door', v[0], y - .1, 1.3, 2.9, .14); row(g.R, v.slice(1, 3), 'win', y + 6, 1.3, 2.1);
        slab(F, -1.5, 1.5, y - 1.2, y + 1.5, 0, 1.45, STONE); for (let i = 0; i < 8; i++) slab(F, 1.5 + i * .32, 1.82 + i * .32, y - 1.2, y + 1.3 - i * .19, 0, 1.4, STONE); rail(F, -1.5, 1.5, 1.38, 1.42, y + 1.5); rail(F, -1.5, -1.46, 0, 1.4, y + 1.5); art(F, 'door', 0, y + 1.5, 1.6, 3.1, .12); hood(F, 0, y + 4.65, 2.4, false); shop(F, 'EESTI PANK', 0, y + 5.25, 3.4); chimney(g, -3, 0); chimney(g, 3.4, 0); } }

    // ---- Suur 20, Kress (Richard Bacon) house opposite the cathedral: portal in diamond rustication between two shop windows
    { const o = place('Suur 20', 2501.5, 2203, -Math.PI / 2 + .02, 15.6, 11);
      if (o) { const g = body(o, { H: 7.4, col: rgb('#f3eee0'), roof: rgb('#8b4c39'), steep: 1.1 }), { F, y } = g, us = every(5, -7.4, 7.4); row(F, us, 'win', y + 4.75, 1.25, 1.9); sills(F, us, y + 4.75, 1.25); slab(F, -7.8, 7.8, y + 4.15, y + 4.35, 0, .2, WHT);
        art(F, 'portalk', 0, y - .1, 2.75, 4.1, .14); steps(F, 0, y, 1.9, 2); for (const u of [-3.35, 4]) art(F, 'shopw', u, y + .45, 3, 2.55, .1); art(F, 'door', -6.3, y - .1, 1.35, 2.75, .1); steps(F, -6.3, y, 1.3, 1); shop(F, 'KROTKOV · MÄNGUASJAD', -3.35, y + 3.15, 2.9); shop(F, 'ÄRTIS · KOHVIK', 4, y + 3.15, 2.9); chimney(g, -3, 0, 1.3); chimney(g, 4, 0, 1.3); for (const s of [g.R, g.L]) row(s, [-2.2, 2.2], 'cas', y + 4.75, 1.1, 1.8); } }

    // ---- Rüütli 13 and 26: only the portals are known from photos; the fronts round them are invented
    { const o = place('Rüütli 13', 2553, 2154.7, Math.PI + .13, 16, 11);
      if (o) { const g = body(o, { H: 7.2, col: rgb('#dcc9a0'), roof: rgb('#7f4837'), steep: 1.15 }), { F, y } = g, us = every(5, -7.6, 7.6); row(F, us, 'cas', y + 4.4, 1.2, 1.85); sills(F, us, y + 4.4, 1.2); row(F, us.filter((u, i) => i !== 2), 'cas', y + 1, 1.2, 1.9); sills(F, us.filter((u, i) => i !== 2), y + 1, 1.2); art(F, 'portalb', 0, y - .1, 2.7, 4.05, .14); steps(F, 0, y, 2, 3); chimney(g, -4, 0, 1.2); chimney(g, 3.6, 0, 1.2); } }
    { const o = place('Rüütli 26', 2589, 2154, .21, 18, 11);
      if (o) { const g = body(o, { H: 7.6, col: rgb('#e3d0b0'), roof: rgb('#935340'), steep: 1.2 }), { F, y } = g, us = every(6, -8.7, 8.7).map((u, i) => u + (i < 3 ? -.35 : .35)); row(F, us, 'cas', y + 4.7, 1.25, 1.9); sills(F, us, y + 4.7, 1.25); row(F, us, 'cas', y + 1.3, 1.25, 1.9); sills(F, us, y + 1.3, 1.25); art(F, 'portalw', 0, y + .15, 2.9, 4.3, .16); steps(F, 0, y + .25, 2.2, 4); chimney(g, -5, 0, 1.3); chimney(g, 5, 0, 1.3); } }

    // ---- Rüütli 19, Jakob Portaeus's house (1667), printing house in the early 20th century: from a written description.
    // Four axes; the middle door walled up; one corner oriel left, its spire lost
    { const o = place('Rüütli 19', 2595.6, 2163, Math.PI + .21, 14, 12);
      if (o) { const g = body(o, { H: 7.7, col: rgb('#d9cdb2'), roof: rgb('#77463a'), steep: 1.2 }), { F, f, L, y, ey, w, d } = g, us = [-3.9, -1.45, 2, 4.9]; row(F, us, 'win', y + 4.6, 1.35, 2.2); sills(F, us, y + 4.6, 1.35); row(F, us, 'win', y + 1.1, 1.35, 2.2); sills(F, us, y + 1.1, 1.35); slab(F, -6.9, 6.9, y + 3.75, y + 4.05, 0, .22, WHT); for (const u of [-2.75, .25, 6.6]) pilaster(F, u, y + .3, ey - .4, .5);
        slab(F, -.35, .85, y - .1, y + 2.8, 0, .05, rgb('#cbbe9f')); slab(F, -.5, 1, y + 2.8, y + 3, 0, .2, STONE); const v = every(4, -5.6, 3.6); row(L, v, 'win', y + 4.6, 1.3, 2.2); row(L, v, ['win', 'door', 'win', 'win'], y + 1.1, 1.3, 2.2); art(L, 'door', v[1], y - .1, 1.5, 3, .1); steps(L, v[1], y, 1.4, 2);
        const r = 1.75; turret(f, -w, d, [[.4, y + 2.5], [r, y + 3.7], [r, ey - .1], [r * 1.12, ey + .1], [r * 1.12, ey + .3], [.1, ey + 1.5]], g.col, 8); for (const i of [0, 7, 6]) art(facet(f, -w, d, r, i), 'win', 0, y + 4.5, 1, 2, .05); chimney(g, 0, 0, 1.2); chimney(g, 4.5, 0, 1.2); } }

    // ---- Vahe 3, Schramm's house (1668): white stepped gable with the date in iron
    { const o = place('Vahe 3', 2535, 2108.3, Math.PI + .06, 9.4, 13);
      if (o) { const g = body(o, { H: 6.6, col: rgb('#f3eee0'), roof: rgb('#8f4c38'), gable: true, step: true, steep: 1.45 }), { F, y, ey, ry } = g; row(F, [-2.6, 2.6], 'cas', y + 3.95, 1.25, 1.8); row(F, [-2.6, 2.6], 'cas', y + .9, 1.25, 1.8); sills(F, [-2.6, 2.6], y + 3.95, 1.25); sills(F, [-2.6, 2.6], y + .9, 1.25); art(F, 'door', 0, y - .1, 1.35, 2.7, .1); steps(F, 0, y, 1.4, 2); shop(F, 'RESTORAN', 0, y + 2.95, 2.8);
        art(F, 'hatch', 0, ey + .55, 1.25, 1.9, .5); art(F, 'd1668', 0, ey + 3, 2, .85, .5); slab(F, -.05, .05, ey + 4.4, ey + 4.5, .4, 1.5, [.4, .32, .24]); slab(F, -.03, .03, ry + 1, ry + 2.7, .2, .26, IRON); slab((a, h, t) => F(t, h, a), -.35, .23, ry + 2.1, ry + 2.5, -.02, .02, IRON); } }

    // ---- Poorhouse, Vaestemaja 21 (1691): one long storey under a very steep roof, cross-gable over a pedimented portal
    { const o = place('Vaestemaja 21', 2556, 2039.2, Math.PI - .158, 27, 11);
      if (o) { const g = body(o, { H: 3.6, col: rgb('#ebe2cb'), roof: rgb('#8e4b36'), steep: 1.55 }), { F, y, ey } = g, us = [-12, -9.6, -7.2, -4.8, 4.8, 7.2, 9.6, 12]; row(F, us, 'cas', y + 1, 1.15, 1.7); sills(F, us, y + 1, 1.15); pediment(F, 0, ey, 6.6, 4.6, 4.5, g.col, o.roof); art(F, 'cas', 0, ey + 1, 1.05, 1.5, .4); art(F, 'round', 0, ey + 2.95, .7, .7, .4); art(F, 'door', 0, y - .1, 1.5, 2.65, .14); for (const s of [-1, 1]) pilaster(F, s * 1.05, y, y + 2.75, .35, STONE); hood(F, 0, y + 2.75, 2.9, false, STONE); steps(F, 0, y, 1.8, 2); for (const u of [-8.5, 8.5]) chimney(g, u, 0, 1); for (const s of [g.R, g.L]) { row(s, [-2.5, 2.5], 'cas', y + 1, 1.1, 1.6); art(s, 'cas', 0, ey + 1.6, 1, 1.4); } } }

    // ---- Grammar school, Kraavi 12: thirteen axes, four giant pilasters under a pediment, round corner bay towards Kooli plats
    { const o = place('Kraavi 12', 2464.5, 2077.4, -.15, 36, 13, 1);
      if (o) { const g = body(o, { H: 9.6, col: rgb('#d8bf8c'), roof: rgb('#6b706f'), hip: true, steep: .42 }), { F, f, y, ey, w, d } = g, us = every(13, -17.4, 15.6), sp = us[1] - us[0]; for (const s of [F, g.R, g.L]) { const e = s === F ? w : d; slab(s, -e - .02, e + .02, y - .5, y + 1, 0, .09, STONE); slab(s, -e, e, y + 4.7, y + 5, 0, .22, WHT); slab(s, -e, e, ey - .8, ey - .45, 0, .3, WHT); } const mid = (i) => i > 4 && i < 8;
        row(F, us.map((u, i) => i === 6 ? 99 : u).filter(u => u < 99), 'win', y + 1.5, 1.35, 2.4); row(F, us, 'win', y + 5.6, 1.35, 2.5); us.forEach((u, i) => { if (mid(i)) hood(F, u, y + 8.25, 2, i !== 6); }); sills(F, us, y + 5.6, 1.35); for (const k of [4.5, 5.5, 6.5, 7.5]) pilaster(F, us[0] + k * sp, y + 1, ey - .4, .7); art(F, 'chdoor', us[6], y - .1, 2.2, 3.5, .12); steps(F, us[6], y, 2.4, 3); pediment(F, us[6], ey, 3 * sp + 1.2, 2.3, 6, WHT, o.roof); art(F, 'half', us[6], ey + .5, 1.9, .95, .4);
        const r = 2.7; turret(f, w - .4, d - .4, [[r, y - 1.5], [r, ey - .4], [r * 1.1, ey - .1], [r * 1.1, ey + .25], [r * .6, ey + 1.1], [.1, ey + 1.5]], g.col, 16); for (const i of [0, 2, 4]) { const s = facet(f, w - .4, d - .4, r, i, 16); art(s, 'win', 0, y + 5.4, 1, 2.6, .05); if (i !== 2) art(s, 'win', 0, y + 1.5, 1, 2.3, .05); } art(facet(f, w - .4, d - .4, r, 2, 16), 'door', 0, y - .1, 1.05, 2.9, .05);
        for (let i = -1; i < 6; i++) { const s = facet(f, w - .4, d - .4, r + .85, i, 16), h = .75; slab(s, -h, h, y + 5, y + 5.16, -.95, .05, IRON); rail(s, -h, h, 0, .03, y + 5.16, .9); } const v = every(4, -6, 3); row(g.R, v, 'win', y + 5.6, 1.3, 2.5); row(g.R, v, 'win', y + 1.5, 1.3, 2.4); for (const u of [-9, 9]) chimney(g, u, -1.5, 1.2, .7); } }

    // ---- Koidu 3, Staël von Holstein house (about 1670): five axes on a high plinth, portal between two lanterns
    { const o = place('Koidu 3', 2582.3, 2262, Math.PI / 2, 16, 11);
      if (o) { const g = Object.assign(body(o, { H: 9, col: rgb('#d3bd96'), roof: rgb('#8a4a36'), hip: true, steep: 1.15 }), { o }), { F, y, ey } = g, us = every(5, -7.7, 7.7); for (const [s, e] of [[F, 8], [g.R, 5.5], [g.L, 5.5]]) { slab(s, -e - .06, e + .06, y - .8, y + 1.5, 0, .12, STONE); slab(s, -e, e, y + 5.05, y + 5.3, 0, .2, WHT); } const side = us.filter((u, i) => i !== 2); row(F, side, 'win', y + 2.2, 1.35, 2.2); row(F, us, 'win', y + 5.8, 1.35, 2.2); sills(F, us, y + 5.8, 1.35); for (const u of us) { hood(F, u, y + 8.05, 2, true, STONE); if (u) hood(F, u, y + 4.45, 2, true, STONE); for (const s of [-1, 1]) { slab(F, u + s * .8 - .09, u + s * .8 + .09, y + 5.7, y + 8, 0, .12, STONE); if (u) slab(F, u + s * .8 - .09, u + s * .8 + .09, y + 2.1, y + 4.4, 0, .12, STONE); } }
        art(F, 'portalp', 0, y + .5, 2.8, 4.5, .15); steps(F, 0, y + .6, 2.4, 4); for (const s of [-1, 1]) lamp(F, s * 1.75, y + 2.7); pediment(F, 0, ey, 4.4, 1.5, 3.5, g.col, o.roof); art(F, 'oval', 0, ey + .25, .9, .75, .4); dormers(g, [-4.6, 4.6], 3.9); for (const s of [g.R, g.L]) { row(s, [-2.8, .2, 3.2], 'win', y + 5.8, 1.25, 2.1); row(s, [-2.8, .2, 3.2], 'win', y + 2.2, 1.25, 2.1); } chimney(g, -2.4, 0, 1.2); chimney(g, 2.4, 0, 1.2); } }

    // ---- Cathedral row: low shops along Suur, and the churchyard gate towards Viru
    { const o = place('Kiriku rida', 2506.8, 2214.5, 1.57, 34, 3.6);
      if (o) { const g = body(o, { H: 3.3, col: rgb('#e9e0ca'), roof: rgb('#6d6257'), hip: true, steep: .5 }), us = every(11, -16.6, 16.6); row(g.F, us, us.map((u, i) => i % 2 ? 'archwin' : 'gate'), g.y - .05, 1.7, 2.6); for (let i = 0; i <= 11; i++) pilaster(g.F, -16.6 + i * 33.2 / 11, g.y, g.ey - .25, .35); ['KALNIN · LILLED', 'UNT · KELLASSEPP', 'FERDMANN · KINGSEPP', 'VIRONIA · RAAMATUD', 'PALK · TUBAKAS'].forEach((n, i) => shop(g.F, n, us[1 + i * 2], g.y + 2.62, 2.5, .2)); } }
    { const o = place('Kiriku värav', 2512.5, 2235, 0, 8, 1.6);
      if (o) { const f = frame(o.x, o.z, 0), y = ground(o.x, o.z), F = (u, h, t) => f(u, h, .8 + t), K = (u, h, t) => f(-u, h, -.8 + -t); houses.push(o);
        slab(F, -3.9, 3.9, y - 1, y + 4.6, -1.6, 0, WHT); slab(K, -3.9, 3.9, y - 1, y + 4.6, -.1, 0, WHT); art(F, 'gate', 0, y, 2.9, 3.9); for (const u of [-3.3, -2.1, 2.1, 3.3]) pilaster(F, u, y, y + 4.2, .5); slab(F, -4.1, 4.1, y + 4.6, y + 4.9, -1.8, .4, WHT);
        const n = 10; for (let i = 0; i < n; i++) { const p = (k) => { const t = Math.PI * k / n; return [-2.4 * Math.cos(t), y + 4.9 + 1.5 * Math.sin(t)]; }, a = p(i), b = p(i + 1); P.quad(F(a[0], y + 4.9, .1), F(b[0], y + 4.9, .1), F(b[0], b[1], .1), F(a[0], a[1], .1), uv, WHT); P.quad(F(a[0], a[1], .35), F(b[0], b[1], .35), F(b[0], b[1], -1), F(a[0], a[1], -1), uv, WHT); P.quad(F(b[0], y + 4.9, -1), F(a[0], y + 4.9, -1), F(a[0], a[1], -1), F(b[0], b[1], -1), uv, WHT); } art(F, 'oval', 0, y + 5.05, 1.1, .9, .14); } }
    // Keep generated houses out of the churchyard
    { const [x, z] = NR.toWorld([2526, 2217]); houses.push(Object.assign(claim(x, z, .06, 66, 50), { res: true })); }
    for (const o of houses) if (o.name && !made.includes(o)) made.push(o); // the two churches
    return made;
  };
  // Street name plates on corner houses, one of each name every 45 m or so
  NR.streetPlates = ({ bl, frame, houses, W }) => { const done = []; for (const o of houses) { if (o.zone === 'yard' || o.res || o.small || o.wall || o.south || o.church || !o.y1) continue; const f = frame(o.x, o.z, o.h), w = o.w / 2, d = o.d / 2, y = o.y1 + Math.min(3.05, o.ey - o.y1 - .7), G = [(u, t) => f(u, 0, d + t), (u, t) => f(w + t, 0, -u), (u, t) => f(-w - t, 0, u)];
    for (const s of [-1, 1]) { const S = s > 0 ? G[1] : G[2], a = G[0](s * (w - .7), 2.4), b = S(-s * (d - .7), 1.8), A = W.streetSD(a[0], a[2]) > .3 && W.streetAt(a[0], a[2]), B = W.streetSD(b[0], b[2]) > .3 && W.streetAt(b[0], b[2]); if (!A || !B || A === B) continue; // stands on a corner
      for (const [F, u, n] of [[G[0], s * (w - .8), A], [S, -s * (d - .8), B]]) { const c = CELL['n_' + n], p = F(u, .1); if (!c || done.some(q => q[0] === n && Math.hypot(q[1] - p[0], q[2] - p[2]) < 45)) continue; done.push([n, p[0], p[2]]); const q = (v, h) => { const e = F(u + v, .09); e[1] = y + h; return e; }; bl.art.quad(q(-.62, 0), q(.62, 0), q(.62, .19), q(-.62, .19), [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]], [1, 1, 1]); } } } W.plates = done; };
  NR.keyAtlas = atlas;
})();
