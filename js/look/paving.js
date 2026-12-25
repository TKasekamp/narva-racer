// What every street is paved with: grip, roughness and sound under the tyres, and what the ground looks like.
// Seen in photos of the 1920s and 30s: small even cobbles on Suur, Turu and the Town Hall square; coarse cobbles with a central gutter and big flags on Koidu; cobbles on Rahu and Hermanni; a pale road without stones east of the bridge.
// Documented: most streets were cobble or split stone, with potholes, and 46.5 x 5 m on Joala street were set in cement in 1934. Everything else here is a guess. No source mentions asphalt, so there is none.
(function () {
  const U = NR.util || NR.U, PV = NR.PV = {};
  // mu: grip, amp and len: bumps in metres, soft: 0 stone to 1 loose. wet and snow: share of the dry grip.
  const S = PV.SURFACE = {
    sett: { mu: .84, amp: .0035, len: .5, soft: 0, wet: .66, snow: .64 }, even: { mu: .82, amp: .0045, len: .32, soft: 0, wet: .68, snow: .65 }, cobble: { mu: .79, amp: .007, len: .45, soft: 0, wet: .72, snow: .66 },
    split: { mu: .81, amp: .0085, len: .34, soft: 0, wet: .75, snow: .66 }, grout: { mu: .87, amp: .002, len: .9, soft: 0, wet: .78, snow: .64 }, worn: { mu: .74, amp: .010, len: .6, soft: .2, wet: .72, snow: .65 },
    macadam: { mu: .72, amp: .005, len: 1.1, soft: .5, wet: .82, snow: .67 }, gravel: { mu: .64, amp: .011, len: 1.6, soft: 1, wet: .88, snow: .69 }, sand: { mu: .59, amp: .008, len: 2.4, soft: 1, wet: .95, snow: .72 }, earth: { mu: .63, amp: .012, len: 1.9, soft: .9, wet: .72, snow: .70 },
    plank: { mu: .70, amp: .005, len: .25, soft: 0, wet: .64, snow: .62 } };
  for (const k in S) S[k].id = k; PV.grip = (k) => Object.fromEntries(Object.keys(S).map(n => [n, S[n][k]]));
  PV.LAYERS = ['cobble', 'sand', 'slab', 'gravel', 'grass', 'dirt', 'split', 'macadam', 'sett', 'grout']; // odd numbers up to 7 are loose
  const LOOK = { sett: [8, 3], even: [0, 2.3], cobble: [0, 4], split: [6, 2.6], grout: [9, 3.2], worn: [0, 3.1], macadam: [7, 2.2], gravel: [3, 2.4], sand: [1, 3.5], earth: [5, 2.7], plank: [5, 2.7] };
  const LOOSE = { macadam: 1, gravel: 1, sand: 1, earth: 1 }; PV.loose = (s) => !!LOOSE[s.pave] || !!s.deck;
  // [surface, brightness, warmth -1 cold grey to 1 reddish, size of the stones, options]. at: from so many metres on. wide: only so wide. gutter: a stone channel down the middle. rows: a row of flat stones along each kerb. cross: flagstones to cross the street on near its ends. bare: 1 or -1, the side without a pavement (right or left).
  const T = {
    'Suur tänav': ['even', 1, -.25, 1, { rows: 1, cross: 1 }], 'Raekoja plats': ['even', 1.15, .35, .92], 'Turu tänav': ['even', .82, -.6, .85], 'Koidu tänav': ['cobble', 1, 0, 1.15, { gutter: 1 }], 'Rahu tänav': ['cobble', 1.18, .3, .8, { cross: 1 }], 'Hermanni tänav': ['cobble', 1.05, -.35, 1.1, { rows: 1, bare: 1 }],
    'Rüütli tänav': ['sett', 1.05, -.35, 1, { rows: 1, cross: 1 }], 'Viru tänav': ['sett', .92, .95, 1.2, { rows: 1, cross: 1 }], 'Kooli plats': ['split', 1.12, .1], 'Moonaladu tänav': ['split', .82, -.6], 'Kraavi tänav': ['split', 1.18, 0, 1.15], 'Vaeselapse tänav': ['split', 1, .8], 'Mäe tänav': ['split', .92, .9, 1.1, { gutter: 1 }],
    'Vestervalli tänav': ['cobble', 1, .15, 1, { parts: [{ at: 170, p: ['split', .88, -.5] }, { at: 335, p: ['cobble', .92, .75, .85] }, { at: 520, p: ['split', 1.12, .25, 1.15] }] }], 'Vaestemaja tänav': ['cobble', 1.12, .85, .95], 'Pimeaia tänav': ['cobble', .85, -.15, .9, { moss: 1 }], 'Koidula puiestee': ['macadam', 1.05, .3],
    'Vahe tänav': ['cobble', .78, -.5, .75], 'Sepa tänav': ['worn', .9, .5], 'Rakvere tänav': ['worn', .78, -.3, .85], 'Kooli tänav': ['worn', 1.05, .1, 1.1], 'Helsingi tänav': ['worn', .85, .8], 'Lese tänav': ['earth', 1, .2], 'Peetri plats': ['macadam', .95, .1],
    'Ingeri tänav': ['macadam', 1.22, .2, 1, { parts: [{ at: 120, p: ['gravel', 1.1, .3] }] }],
    'Kalda tänav': ['split', .9, .2, 1, { parts: [{ at: 34, p: ['gravel', 1, 0] }, { at: 140, p: ['macadam', 1, .05] }, { at: 235, p: ['gravel', 1.1, .4] }, { at: 325, p: ['sand', 1, .3] }, { at: 395, p: ['gravel', .9, -.2] }] }],
    'Malmi tänav': ['cobble', 1.15, .2, 1.1], 'Joala tänav': ['split', .92, -.3, 1, { parts: [{ at: 150, wide: 2.5, p: ['grout', 1.15, 0] }, { at: 196.5, p: ['split', 1.05, .3, 1.1] }] }], 'Madise tänav': ['split', 1.08, .6], 'Kiriku tänav': ['cobble', .95, .55, .9], 'Joapru tänav': ['macadam', .86, .1], 'Vaivara tänav': ['cobble', .88, .8, 1.05], 'Võõrastemaja tänav': ['macadam', .92, .5],
    '2414,2722': ['macadam', 1.05, .1], '2404,2880': ['macadam', 1.1, .25, 1, { parts: [{ at: 210, p: ['gravel', 1, .3] }, { at: 330, p: ['macadam', 1.02, -.05] }, { at: 520, p: ['sand', 1, .2] }, { at: 575, p: ['gravel', .92, -.1] }, { at: 660, p: ['macadam', 1, 0] }] }], '2366,3292': ['macadam', 1, .15],
    '2335,2659': ['cobble', 1.12, -.3, .8], '2345,3404': ['split', .82, -.4], '2317,3373': ['split', .85, .3], '2464,3385': ['earth', 1, .1], '2434,1962': ['cobble', .85, -.15, .9, { moss: 1 }],
  };
  const key = (s) => s.p[0][0] + ',' + s.p[0][1];
  PV.set = (s) => { const f = s.bridge || s.deck ? ['plank'] : T[key(s)] && (!s.n || !T[s.n] || s.pave) ? T[key(s)] : !s.pave && T[s.n] || [s.pave || (s.surf === 'g' ? 'gravel' : s.w < 3.9 ? 'worn' : 'cobble'), .88 + (s.p[0][0] * 7 % 11) / 40, (s.p[0][1] * 3 % 9) / 6 - .6]; s.look = f; s.pave = f[0]; s.opt = f[4] || {}; return s; };
  const code = (f, h) => { const L = LOOK[f[0]]; return { pave: f[0], c: [L[0], Math.round(U.clamp(((f[1] || 1) - .6) / .05, 0, 15)) * 16 + Math.round(U.clamp((f[2] || 0) * 7.5 + 7.5, 0, 15)), Math.round(U.clamp(L[1] * (f[3] || 1) / 6, 0, 1) * 255), Math.round(((h - Math.PI / 2) / 6.2832 % 1 + 1) % 1 * 255)] }; };
  // The pieces of a street, cut where its paving changes
  PV.segs = (s) => {
    const a = s.pts[0], b = s.pts[s.pts.length - 1], H = Math.atan2(b[1] - a[1], b[0] - a[0]), P = [{ at: 0, v: code(s.look, H) }, ...(s.opt.parts || []).map(q => ({ at: q.at, wide: q.wide, v: code(q.p, H) }))], o = []; let L = 0, k = 0;
    for (let i = 1; i < s.pts.length; i++) { let A = s.pts[i - 1]; const B = s.pts[i], d = Math.hypot(B[0] - A[0], B[1] - A[1]), A0 = A; while (k < P.length - 1 && P[k + 1].at < L + d) { const t = (P[k + 1].at - L) / d, M = [A0[0] + (B[0] - A0[0]) * t, A0[1] + (B[1] - A0[1]) * t]; o.push({ a: A, b: M, i, q: P[k] }); A = M; k++; } o.push({ a: A, b: B, i, q: P[k] }); L += d; }
    return o.map(g => ({ a: g.a, b: g.b, w: s.w, st: s, i: g.i, pv: g.q.v, wide: g.q.wide, pv0: P[0].v }));
  };
  const pick = PV.pick = (g, d) => g.wide && d > g.wide ? g.pv0 : g.pv;
  // A small map of the paving, one value for each half metre: which stones, their shade, size and direction. The same rule as for the wheels, so what is drawn is what is driven on.
  PV.map = (b, near, seed) => {
    const C = .55, nx = Math.ceil(b.WX / C), nz = Math.ceil(b.WZ / C), cx = b.WX / nx, cz = b.WZ / nz, D = new Uint8Array(nx * nz * 4).fill(255), row = new Float32Array(nx), own = new Array(nx), r = U.rng(seed), streets = new Set();
    for (let j = 0; j < nz; j++) { const z = b.Z0 + (j + .5) * cz; row.fill(-.8); own.fill(null);
      for (const g of near(z)) { if (g.st.bridge) continue; streets.add(g.st); const [ax, az] = g.a, [bx, bz] = g.b, w = g.w + .8; if (z < Math.min(az, bz) - w || z > Math.max(az, bz) + w) continue; const i0 = Math.max(0, (Math.min(ax, bx) - w - b.X0) / cx | 0), i1 = Math.min(nx - 1, (Math.max(ax, bx) + w - b.X0) / cx | 0), ex = bx - ax, ez = bz - az, q = ex * ex + ez * ez || 1;
        for (let i = i0; i <= i1; i++) { const x = b.X0 + (i + .5) * cx, t = U.clamp(((x - ax) * ex + (z - az) * ez) / q, 0, 1), d = g.w - Math.hypot(x - ax - ex * t, z - az - ez * t); if (d > row[i]) { row[i] = d; own[i] = pick(g, g.w - d); } } }
      for (let i = 0; i < nx; i++) if (own[i]) D.set(own[i].c, (j * nx + i) * 4); }
    // repairs in another stone, only for the eye
    for (const s of streets) if (!PV.loose(s) && s.w < 9) for (let u = 6 + r() * 14; u < s.rs[s.rs.length - 1].s; u += 14 + r() * 24) { const p = s.rs[Math.min(s.rs.length - 1, u / 6 | 0)], o = (r() - .5) * 1.5 * s.w, x = p.x - Math.sin(p.h) * o, z = p.z + Math.cos(p.h) * o, R = .7 + r() * 1.5, f = code([['split', 'cobble', 'even', 'split', 'sett'][r() * 5 | 0], .8 + r() * .4, r() * 1.8 - .9, .8 + r() * .3], p.h);
      for (let j = Math.floor((z - R - b.Z0) / cz); j < (z + R - b.Z0) / cz; j++) for (let i = Math.floor((x - R - b.X0) / cx); i < (x + R - b.X0) / cx; i++) if (i >= 0 && j >= 0 && i < nx && j < nz && Math.hypot(b.X0 + (i + .5) * cx - x, b.Z0 + (j + .5) * cz - z) < R) { const n = (j * nx + i) * 4; if (D[n] < 200) D.set(f.c, n); } }
    const t = new THREE.DataTexture(D, nx, nz, THREE.RGBAFormat, THREE.UnsignedByteType); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; /* both nearest makes three.js read the wrong texel inside NR.glsl */ t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t;
  };
  // For the shader: S is one value of that map, m the painted stone, pavement and loose shares. Gives the shares again, then layer and size of the stones, then of the loose cover.
  PV.glsl = `mat3 pave(vec4 S,vec3 m){float id=floor(S.r*255.+.5);float on=step(id,200.);float lo=on*step(id,8.5)*step(.25,fract(id*.5));float cw=m.x+m.z;float st=mix(m.x,cw*(1.-lo),on);float sz=max(S.b*6.,.5);
      return mat3(vec3(st,m.y,cw-st),vec3(id*on*(1.-lo),mix(3.2,sz,on*(1.-lo)),0.),vec3(mix(3.,id,lo),mix(2.4,sz,lo),0.));}
      vec3 shade(vec4 S){float on=step(S.r,.8);float v=floor(S.g*255.+.5);float b=floor(v/16.);float w=(v-b*16.)/7.5-1.;return mix(vec3(1.),vec3(1.+.085*w,1.,1.-.085*w)*(1.+(b*.05-.4)*.62),on);}`;
  // Horse dung, straw and drain gratings, put into meshes that are drawn anyway
  PV.litter = (K) => {
    const { B, streets, ground, sd } = K, r = U.rng(1939), put = (x, z, R, h, c, n) => { const y = ground(x, z), P = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = R * (.75 + r() * .4); P.push([x + Math.cos(a) * q, ground(x + Math.cos(a) * q, z + Math.sin(a) * q) + .008, z + Math.sin(a) * q]); } for (let i = 0; i < n; i++) K.tri(B, P[(i + 1) % n], P[i], [x, y + h, z], c); };
    for (const s of streets) { if (s.bridge || s.w > 9) continue; const L = s.rs[s.rs.length - 1].s, main = ['even', 'sett', 'cobble'].includes(s.pave) && s.w > 4;
      for (let u = 10 + r() * 30; u < L; u += 24 + r() * 60) { const p = s.rs[Math.min(s.rs.length - 1, u / 6 | 0)], o = (r() - .5) * s.w, x = p.x - Math.sin(p.h) * o, z = p.z + Math.cos(p.h) * o; if (r() < .62) for (let i = 0; i < 4; i++) put(x + (r() - .5) * .28, z + (r() - .5) * .28, .06 + r() * .06, .045 + r() * .04, [.115, .085, .045], 5); else for (let i = 0; i < 9; i++) { const a = r() * 6.28, X = x + (r() - .5) * 1.5, Z = z + (r() - .5) * 1.1, y = ground(X, Z) + .015, l = .12 + r() * .16; K.tri(B, [X - Math.sin(a) * .012, y, Z + Math.cos(a) * .012], [X + Math.sin(a) * .012, y, Z - Math.cos(a) * .012], [X + Math.cos(a) * l, y + .02, Z + Math.sin(a) * l], [.62, .50, .26]); } }
      if (main) for (let u = 20; u < L; u += 58) { const p = s.rs[Math.min(s.rs.length - 1, u / 6 | 0)], k = (u / 58 | 0) % 2 ? 1 : -1, o = k * (s.w > 5 ? s.w - 1.85 : s.w - 1.05), x = p.x - Math.sin(p.h) * o, z = p.z + Math.cos(p.h) * o; if (sd(x, z) > 2.2) continue; const f = K.frame(x, z, p.h), y = ground(x, z); K.box(B, f, -.24, .24, -.17, .17, y - .02, y + .012, [.025, .024, .022]); for (let i = 0; i < 6; i++) K.box(B, f, -.215 + i * .082, -.175 + i * .082, -.15, .15, y, y + .022, [.13, .12, .115]); } }
  };
  PV.SOUND = { worn: ['cobble', 1, 1], even: ['sett', .95, 1.18], grout: ['sett', .32, .8], macadam: ['gravel', .5, 1], sand: ['earth', .8, .8], earth: ['earth', 1, 1] }; // recording, loudness, speed
})();
