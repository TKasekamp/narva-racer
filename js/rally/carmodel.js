// Late-1930s saloon, and the tools for shaping cars that roadster.js shares. The body is one smooth lofted surface; glass, seams and trim are laid on that same surface.
// Forward = +x, up = +y, right = +z. Not a replica of one make.
(function () {
  const U = NR.U, V = (x, y, z) => new THREE.Vector3(x, y, z);
  // Monotone curve through [x, value] knots
  const curve = (xs, ys) => { const n = xs.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]); m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return (x) => { x = U.clamp(x, xs[0], xs[n - 1]); let i = 0; while (i < n - 2 && x > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, a = t * t, b = a * t; return ys[i] * (2 * b - 3 * a + 1) + m[i] * h * (b - 2 * a + t) + ys[i + 1] * (3 * a - 2 * b) + m[i + 1] * h * (b - a); }; };
  const X = [-1.99, -1.95, -1.80, -1.55, -1.15, -.6, 0, .30, .46, .64, .82, 1.2, 1.56, 1.63], C = {
    yt: [.84, .98, 1.16, 1.39, 1.60, 1.685, 1.68, 1.61, 1.42, 1.175, 1.135, 1.11, 1.08, 1.06], yr: [.76, .88, 1.04, 1.26, 1.46, 1.545, 1.54, 1.48, 1.32, 1.10, 1.05, 1.02, .99, .97],
    hr: [.12, .30, .43, .50, .55, .575, .575, .56, .53, .47, .40, .33, .265, .25], yb: [.66, .74, .86, .98, 1.06, 1.08, 1.08, 1.07, 1.05, 1.02, .97, .92, .88, .87], hb: [.16, .40, .56, .66, .715, .735, .735, .71, .67, .60, .51, .41, .31, .29],
    ys: [.56, .47, .42, .38, .36, .35, .35, .35, .36, .38, .42, .48, .54, .55], hs: [.15, .36, .50, .56, .61, .68, .68, .65, .59, .50, .42, .36, .29, .27] };
  // Point on the body: x along the car, a = -1..1 around it (0 roof centre, +-1 sill)
  const skin = (X, C, x0, x1) => { const K = {}; for (const k in C) K[k] = curve(X, C[k]); return function S(x, a, off = 0) {
    const f = (a) => { const s = Math.sign(a) || 1, q = Math.min(5.999, Math.abs(a) * 6), yt = K.yt(x), yr = K.yr(x), hr = K.hr(x), yb = K.yb(x), hb = K.hb(x), ys = K.ys(x), hs = K.hs(x), P = [[-hr * .62, yt - .006], [0, yt], [hr * .62, yt - .006], [hr, yr], [U.lerp(hr, hb, .72), U.lerp(yr, yb, .62)], [hb, yb], [U.lerp(hb, hs, .4) + .012, U.lerp(yb, ys, .5)], [hs, ys], [hs - .02, ys - .02]], i = q | 0, t = q - i, b = [(1 - t) ** 3, 3 * t ** 3 - 6 * t * t + 4, -3 * t ** 3 + 3 * t * t + 3 * t + 1, t ** 3]; let z = 0, y = 0; for (let k = 0; k < 4; k++) { z += P[i + k][0] * b[k] / 6; y += P[i + k][1] * b[k] / 6; } return V(x, y, z * s); };
    const p = f(a); if (off) { const e = .012, q = f(U.clamp(a + e, -1, 1)).sub(f(U.clamp(a - e, -1, 1))), o = S(Math.min(x1, x + e), a).sub(S(Math.max(x0, x - e), a)); p.addScaledVector(q.cross(o).normalize(), off); } return p;
  }; };
  const S = skin(X, C, -1.99, 1.63);
  let detail = 1; const cut = (n) => Math.max(3, Math.round(n * detail));
  function grid(nu, nv, fn, flip) {
    if (nu > 3) nu = cut(nu); if (nv > 3) nv = cut(nv);
    const p = [], u = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = fn(i / nu, j / nv); p.push(q.x, q.y, q.z); u.push(i / nu, j / nv); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; flip ? ix.push(a, b, a + 1, b, b + 1, a + 1) : ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  // Rounded panel on the body between x0..x1 and a0..a1; `skew` leans its ends
  const round = (x0, x1, a0, a1, r, skew = 0) => { const cx = (x0 + x1) / 2, ca = (a0 + a1) / 2, hx = (x1 - x0) / 2, ha = (a1 - a0) / 2; return (t) => { const w = t * 2 * Math.PI, c = Math.cos(w), s = Math.sin(w), e = 2 / r, u = Math.sign(c) * Math.pow(Math.abs(c), e), v = Math.sign(s) * Math.pow(Math.abs(s), e); return [cx + hx * u + skew * v * u, ca + ha * v]; }; };
  const patch = (o, off, n = 48, rings = 7) => { const m = [0, 0]; for (let i = 0; i < 40; i++) { const q = o(i / 40); m[0] += q[0] / 40; m[1] += q[1] / 40; } return grid(rings, n, (r, t) => { const q = o(t); return S(U.lerp(m[0], q[0], r), U.lerp(m[1], q[1], r), off); }); };
  const tube = (pts, r, n = 60, closed = false, seg = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), cut(n), r, detail < 1 ? 3 : seg, closed);
  const line = (o, off, r, n = 64) => tube(Array.from({ length: n }, (_, i) => { const q = o(i / n); return S(q[0], q[1], off); }), r, n * 2, true);
  const path = (f, r, off, n = 24) => tube(Array.from({ length: n + 1 }, (_, i) => { const q = f(i / n); return S(q[0], q[1], off); }), r, n * 2);

  function wing(pts, wc, zc, hw, depth) { // pressed steel mudguard swept along a side-view curve
    const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)));
    return (sgn) => grid(46, 20, (t, w) => { const p = c.getPoint(t), tg = c.getTangent(t), n = V(-tg.y, tg.x, 0); if (n.dot(V(p.x - wc[0], p.y - wc[1] + .12, 0)) < 0) n.negate(); const e = 1 - Math.pow(Math.abs(2 * t - 1), 7) * .42, q = w * 2 - 1, d = Math.pow(Math.abs(q), 3.2) * (q > 0 ? depth : .06) * (.35 + .65 * e) + q * q * .018; return V(p.x - n.x * d, p.y - n.y * d, sgn * (zc + q * hw * (q > 0 ? 1 : e) - (q > 0 ? Math.pow(q, 6) * .012 : 0))); });
  }
  const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

  // Road dirt: thrown up from below, thickest behind the wheels
  const MUD = (k) => { const F = NR.glsl(`float oh(vec3 q){vec3 p=fract(q*.1031+.1);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float on(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(oh(i),oh(i+vec3(1.,0.,0.)),f.x),mix(oh(i+vec3(0.,1.,0.)),oh(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(oh(i+vec3(0.,0.,1.)),oh(i+vec3(1.,0.,1.)),f.x),mix(oh(i+vec3(0.,1.,1.)),oh(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
      vec4 mud(vec3 v){float n=on(v*7.)*.5+on(v*23.)*.3+on(v*70.)*.2,d=smoothstep(.0,.55,(1.-smoothstep(.30,.92,v.y))*1.05+n*.5-.50)*${k.toFixed(2)};d=max(d,smoothstep(.70,.80,on(v*85.))*(1.-smoothstep(.45,1.0,v.y))*.35*${k.toFixed(2)});return vec4(vec3(.155,.125,.09)*(.7+.6*n),clamp(d+.05*n,0.,.93));}`).mud(TSL.positionGeometry).toVar(); return { md: F.a, mud: F.rgb }; };
  function dirty(m, k = 1) {
    const { md: d0, mud } = MUD(k), md = d0.mul(NR.wx.wet.mul(-.55).add(1)).toVar(), { vec3, vec4, mix, materialColor: c } = TSL;
    m.colorNode = vec4(mix(c.rgb, mud, md), c.a); m.roughnessNode = mix(TSL.materialRoughness, .95, md); m.metalnessNode = TSL.materialMetalness.mul(md.oneMinus()); if (m.isMeshPhysicalNodeMaterial) m.clearcoatNode = TSL.materialClearcoat.mul(md.oneMinus()); return m;
  }

  // Rally number on a pale disc, and the number plate. Estonian plates from April 1939 to March 1940: white on black, letter, hyphen, number, a small 39 above the hyphen. E stood for Narva.
  const roundel = (n) => canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.fillStyle = '#ddd4bb'; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill(); g.strokeStyle = '#1a1815'; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 113, 0, 7); g.stroke(); g.fillStyle = '#1a1815'; g.font = 'bold 150px Georgia'; g.textAlign = 'center'; g.fillText(n, 128, 180); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(110,90,60,${Math.random() * .16})`; g.beginPath(); g.arc(Math.random() * 256, 90 + Math.random() * 166, 1 + Math.random() * 5, 0, 7); g.fill(); } });
  const plate = (n) => canvasTex(512, 128, (g) => { g.fillStyle = '#121212'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#f6f3e8'; g.textAlign = 'center'; g.font = 'bold 104px Arial Narrow, Arial'; const w = g.measureText('E').width, v = g.measureText(n).width, h = 104, x = 256 - (w + h + v) / 2; g.fillText('E', x + w / 2, 102); g.fillText(n, x + w + h + v / 2, 102); g.fillRect(x + w + 14, 70, h - 28, 13); g.font = 'bold 42px Arial Narrow, Arial'; g.fillText('39', x + w + h / 2, 54); });

  NR.carKit = { V, skin, grid, tube, wing, dirty, roundel, plate, cut, detail: (v) => { detail = v; } }; // for roadster.js

  NR.carModel = (ghost, simple) => { // simple: for parked cars and the ghost
    detail = ghost || simple ? .36 : 1;
    const G = new THREE.Group(), body = new THREE.Group(); G.add(body); const gm = ghost && new THREE.MeshBasicMaterial({ color: 0xf3e6c4, transparent: true, opacity: .16, depthWrite: false });
    const own = (m) => { m.wx = { snow: simple ? 1 : 0, soak: .6 }; return m; }, P = (o) => gm || own(new THREE.MeshPhysicalNodeMaterial(o)), M = (o) => gm || own(new THREE.MeshStandardNodeMaterial(o)), two = { side: THREE.DoubleSide };
    const paint = gm || dirty(P({ color: 0x560808, roughness: .38, metalness: .0, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.1, ...two })), black = gm || dirty(P({ color: 0x0a0a0b, roughness: .4, clearcoat: 1, clearcoatRoughness: .08, ...two })), chrome = gm || dirty(M({ color: 0xd2d2cf, roughness: .14, metalness: 1, envMapIntensity: 1.15 }), .5), glass = P({ color: 0x0c1112, roughness: .03, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.25 }), rubber = gm || dirty(M({ color: 0x121213, roughness: .82 }), .75), dark = M({ color: 0x0a0908, roughness: .95 }), seam = M({ color: 0x050404, roughness: .9 }), cream = gm || dirty(P({ color: 0xb9a67c, roughness: .4, clearcoat: .8, clearcoatRoughness: .12 }), .8);
    const add = (g, m, p = body, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = !ghost; p.add(q); return q; };

    add(grid(150, 72, (u, v) => { const t = u, x = -1.99 + 3.62 * (t + .035 * Math.sin(6.2832 * t) * -1); return S(x, v * 2 - 1); }), paint);
    { const e = Array.from({ length: 41 }, (_, i) => S(-1.99, i / 20 - 1)), s = V(-2.0, .7, 0); add(grid(1, 40, (r, v) => r ? e[Math.round(v * 40)] : s), paint); }
    add(new THREE.BoxGeometry(3.3, .1, .82), dark, body, -.1, .37, 0); add(new THREE.BoxGeometry(.5, .16, .5), dark, body, 1.1, .36, 0);
    // Glass with its rubber and bright surround
    const panes = [];
    for (const s of [-1, 1]) for (const [x0, x1, sk] of [[-.27, .27, .05], [-.92, -.36, 0], [-1.36, -1.01, -.05]]) panes.push(round(x0, x1, s > 0 ? .425 : -.60, s > 0 ? .60 : -.425, 5, sk * -s));
    for (const s of [-1, 1]) panes.push(round(.385, .575, s > 0 ? .018 : -.335, s > 0 ? .335 : -.018, 5)); for (const s of [-1, 1]) panes.push(round(-1.665, -1.45, s > 0 ? .02 : -.25, s > 0 ? .25 : -.02, 4));
    for (const o of panes) { add(patch(o, .004), glass); if (!ghost) { add(line(o, .003, .0095), seam); } } if (!ghost) for (const o of panes.slice(0, 6)) add(line(o, .010, .004), chrome);
    if (!ghost) {
      for (const s of [-1, 1]) {
 // door shuts, waist moulding, sill
        for (const [x, x2] of [[.36, .40], [-.315, -.315], [-.965, -1.0]]) add(path((t) => [U.lerp(x, x2, t), s * U.lerp(.40, .97, t)], .0042, -.001, 26), seam); add(path((t) => [U.lerp(-1.0, .40, t), s * .968], .004, 0, 26), seam); add(path((t) => [U.lerp(-.97, .36, t), s * .395], .0035, 0, 26), seam);
        add(path((t) => [U.lerp(-1.86, 1.55, t), s * .665], .0062, .003, 70), chrome);
        for (const x of [-.20, -.86]) { const p = S(x, s * .715, .035), q = S(x + .1, s * .715, .035); add(tube([S(x - .005, s * .715, .0), p, q], .009, 14), chrome); add(new THREE.CylinderGeometry(.017, .017, .012, 14).rotateX(Math.PI / 2), chrome, body, ...S(x - .005, s * .715, .004).toArray()); }
        for (const x of [.385, .385, -.33]) for (const a of [.66, .86]) add(new THREE.CylinderGeometry(.009, .009, .05, 8), paint, body, ...S(x, s * a, .006).toArray());
        for (let i = 0; i < 14; i++) { const x = .86 + i * .042, p = S(x, s * .70, .004), q = S(x - .012, s * .86, .004); add(tube([p, p.clone().lerp(q, .5).add(V(0, 0, s * .006)), q], .0065, 8, false, 5), paint); } // bonnet louvres
        add(path((t) => [U.lerp(.72, 1.60, t), s * .60], .0035, 0, 30), seam); add(path((t) => [.70, s * U.lerp(0, .95, t)], .0035, 0, 26), seam);
        const mir = add(new THREE.SphereGeometry(.062, 18, 12), chrome, body, .50, 1.20, s * .76); mir.scale.set(.42, .8, 1); add(new THREE.CircleGeometry(.05, 18).rotateY(-Math.PI / 2), M({ color: 0xffffff, metalness: 1, roughness: .02 }), body, .472, 1.20, s * .76).scale.y = .8; add(tube([S(.47, s * .5, 0), V(.49, 1.17, s * .68), V(.50, 1.19, s * .74)], .006, 12), chrome);
      }
      add(path((t) => [U.lerp(.66, 1.62, t), 0], .0075, .003, 40), chrome); for (const s of [-1, 1]) { const w = V(.60, 1.165, s * .20), e = S(.45, s * .07, .016); add(tube([w, w.clone().lerp(e, .5).add(V(.01, .01, 0)), e], .0045, 10), dark); add(tube([S(.41, s * .02, .014), S(.55, s * .16, .014)], .0055, 8), rubber); }
      // Interior seen through the screen, rally roundels, number plates
      const num = roundel('29');
      const nm = new THREE.MeshStandardNodeMaterial({ map: num, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }); for (const s of [-1, 1]) add(grid(14, 14, (u, v) => { const x = -.60 + (u - .5) * .46 * s; let lo = .5, hi = 1; const y = .93 + (v - .5) * .46 - .16; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; S(x, m).y > y ? lo = m : hi = m; } return S(x, lo * s, .004); }, true), nm);
      const pm = dirty(new THREE.MeshStandardNodeMaterial({ map: plate('29'), roughness: .5 }), .5);
      add(new THREE.PlaneGeometry(.42, .105).rotateY(Math.PI / 2), pm, body, 2.015, .40, 0); add(new THREE.PlaneGeometry(.42, .105).rotateY(-Math.PI / 2), pm, body, -2.13, .60, -.42);
    }
    add(grid(1, 24, (r, v) => { const z = (v * 2 - 1) * .56; return V(-1.955 + z * z * .28 + r * .05, .64 - r * .24, z); }), paint); // panel below the tail
    // Radiator: bright shell, dark core, fine bars
    { const sh = (k, yo = 0) => { const q = new THREE.Shape(), w = .285 * k, b = .50 + (1 - k) * .28, t = 1.07 - (1 - k) * .28; q.moveTo(-w * .72, b); q.lineTo(w * .72, b); q.quadraticCurveTo(w * .92, b + .02, w * .97, b + .2); q.lineTo(w, t - .16); q.quadraticCurveTo(w * .98, t - .02, w * .45, t); q.quadraticCurveTo(0, t + .035 * k, -w * .45, t); q.quadraticCurveTo(-w * .98, t - .02, -w, t - .16); q.lineTo(-w * .97, b + .2); q.quadraticCurveTo(-w * .92, b + .02, -w * .72, b); return q; };
      const s = sh(1); s.holes.push(new THREE.Path(sh(.84).getPoints(12))); const g = new THREE.ExtrudeGeometry(s, { depth: .07, bevelSize: .014, bevelThickness: .016, bevelSegments: 5, curveSegments: 14 }).rotateY(Math.PI / 2); add(g, chrome, body, 1.615, 0, 0); add(new THREE.ShapeGeometry(sh(.88), 12).rotateY(Math.PI / 2), dark, body, 1.64, 0, 0);
      if (!ghost) { const bars = []; for (let i = -13; i <= 13; i++) { const z = i * .0168, h = .455 - Math.pow(Math.abs(i) / 13, 4) * .10; bars.push([new THREE.CylinderGeometry(.0032, .0032, h, 6), new THREE.Matrix4().makeTranslation(1.668, .785, z)]); } add(NR.merge(bars), chrome); add(new THREE.BoxGeometry(.012, .47, .014), chrome, body, 1.674, .785, 0); add(new THREE.SphereGeometry(.028, 16, 10), chrome, body, 1.655, 1.115, 0); add(tube([V(1.655, 1.13, 0), V(1.65, 1.16, 0), V(1.59, 1.175, 0)], .008, 10), chrome); add(new THREE.CylinderGeometry(.035, .035, .008, 20).rotateZ(Math.PI / 2), M({ color: 0x1d3c66, roughness: .3, metalness: .4 }), body, 1.70, 1.035, 0); } }
    const front = wing([[1.90, .47], [1.845, .68], [1.63, .845], [1.30, .90], [.98, .815], [.72, .62], [.52, .45], [.36, .375]], [1.28, .36], .655, .185, .17), rear = wing([[-.60, .375], [-.74, .52], [-.95, .75], [-1.30, .885], [-1.64, .81], [-1.88, .62], [-2.02, .43]], [-1.32, .36], .665, .175, .20);
    for (const s of [-1, 1]) {
      add(front(s), paint); add(rear(s), paint); const rb = new THREE.BoxGeometry(1.06, .045, .27, 1, 1, 1); add(rb, black, body, -.12, .355, s * .70); if (!ghost) { for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(1.0, .008, .011), rubber, body, -.12, .381, s * (.60 + i * .026)); add(new THREE.BoxGeometry(1.06, .02, .008), chrome, body, -.12, .36, s * .838); }
      // Headlamps on stalks, side lamps, tail lamps
      const L = new THREE.Group(); L.position.set(1.50, .97, s * .49); body.add(L); add(new THREE.LatheGeometry([[0, -.20], [.045, -.185], [.095, -.13], [.125, -.05], [.133, .02], [.133, .04]].map(p => new THREE.Vector2(...p)), 28).rotateZ(-Math.PI / 2), paint, L); add(new THREE.TorusGeometry(.131, .012, 10, 36).rotateY(Math.PI / 2), chrome, L, .042, 0, 0);
      if (!ghost) { add(new THREE.SphereGeometry(.118, 24, 12, 0, 6.3, 0, .98).rotateZ(-Math.PI / 2).scale(.55, 1, 1), chrome, L, -.04, 0, 0); const lens = add(new THREE.SphereGeometry(.19, 28, 12, 0, 6.3, 0, .72).rotateZ(-Math.PI / 2), new THREE.MeshPhysicalNodeMaterial({ color: 0xcfd3cc, roughness: .12, transparent: true, opacity: .55, clearcoat: 1, clearcoatRoughness: .03, emissive: 0xffd9a0, emissiveIntensity: .25 }), L, -.095, 0, 0); NR.wx.follow(G, (c) => { lens.material.emissiveIntensity = c.lamp ? 7 : c.rain || c.id === 'mist' ? 1.5 : .25; }); lens.castShadow = false; add(new THREE.CylinderGeometry(.018, .026, .17, 10), chrome, L, -.06, -.17, s * .02); }
      if (!ghost) { const sl = add(new THREE.SphereGeometry(.036, 16, 10), chrome, body, 1.42, .925, s * .70); sl.scale.set(1.9, .9, .9); add(new THREE.SphereGeometry(.026, 14, 10), new THREE.MeshStandardNodeMaterial({ color: 0xffe2b0, emissive: 0xffb050, emissiveIntensity: .5, roughness: .2 }), body, 1.475, .925, s * .70); add(new THREE.CylinderGeometry(.04, .045, .05, 18).rotateZ(Math.PI / 2), chrome, body, -1.925, .70, s * .64); const t = add(new THREE.SphereGeometry(.034, 16, 10), new THREE.MeshStandardNodeMaterial({ color: 0x5a0604, emissive: 0xff1a08, emissiveIntensity: .5, roughness: .18 }), body, -1.945, .70, s * .64); t.scale.x = .6; (G.userData.brake = G.userData.brake || []).push(t.material); }
    }
    if (!ghost) add(tube([V(1.50, .82, -.56), V(1.55, .84, -.3), V(1.56, .84, .3), V(1.50, .82, .56)], .013, 20), chrome);
    // Bumpers: sprung steel blades with overriders
    for (const [x, d, y] of [[1.93, .10, .50], [-2.06, -.08, .50]]) { const c = new THREE.CatmullRomCurve3([-.80, -.6, 0, .6, .80].map(z => V(x + d * (1 - (z / .8) ** 2), y, z))); add(grid(40, 10, (t, w) => { const p = c.getPoint(t), a = w * 6.2832; return V(p.x + Math.cos(a) * .014 * Math.sign(d), p.y + Math.sin(a) * .046, p.z); }), gm || Object.assign(chrome.clone(), { side: THREE.DoubleSide, wx: chrome.wx })); for (const s of [-1, 1]) { const o = add(new THREE.SphereGeometry(.05, 14, 12), chrome, body, x + d * .95, y, s * .30); o.scale.set(.55, 1.7, .55); add(new THREE.BoxGeometry(.32, .035, .03), dark, body, x - Math.sign(d) * .16, y, s * .34); } }
    if (!ghost) add(new THREE.CylinderGeometry(.022, .022, .34, 14, 1, true).rotateZ(Math.PI / 2), Object.assign(new THREE.MeshStandardNodeMaterial({ color: 0x4a4038, roughness: .7, metalness: .7, side: 2 })), body, -1.93, .30, .38);

    // Wheels: ribbed crossply tyre, pressed steel disc, hub cap, drum
    const lat = (p, n = 44) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), cut(n)).rotateX(Math.PI / 2), tyre = lat([[.232, -.055], [.246, -.068], [.285, -.080], [.322, -.078], [.346, -.066], [.3535, -.054], [.3535, -.047], [.347, -.046], [.347, -.040], [.3575, -.039], [.359, -.022], [.352, -.021], [.352, -.014], [.36, -.013], [.36, .013], [.352, .014], [.352, .021], [.359, .022], [.3575, .039], [.347, .040], [.347, .046], [.3535, .047], [.3535, .054], [.346, .066], [.322, .078], [.285, .080], [.246, .068], [.232, .055]], 56);
    const disc = lat([[.236, .060], [.240, .068], [.232, .070], [.222, .052], [.205, .034], [.185, .030], [.150, .046], [.115, .054], [.09, .052]], 48), cap = lat([[.094, .050], [.092, .068], [.075, .084], [.045, .093], [0, .096]], 32), back = lat([[.23, -.05], [.2, -.03], [.0, -.03]], 28), drum = lat([[.15, -.075], [.155, -.02], [.0, -.018]], 28);
    const wheel = (w, s) => { const q = new THREE.Group(); if (s < 0) q.rotation.y = Math.PI; w.add(q); add(tyre, rubber, q); add(disc, cream, q); add(cap, chrome, q); if (!ghost) { add(back, dark, q); add(drum, dark, q); const blocks = []; for (let i = 0; i < 60; i++) { const a = i / 60 * 6.2832; for (const z of [-.058, .058]) blocks.push([new THREE.BoxGeometry(.010, .022, .016), new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(.349, 0, z))]); } add(NR.merge(blocks), rubber, q); const sl = []; for (let i = 0; i < 10; i++) sl.push([new THREE.CylinderGeometry(.013, .013, .006, 12).rotateX(Math.PI / 2).scale(1, 2.1, 1), new THREE.Matrix4().makeRotationZ(i * .6283).multiply(new THREE.Matrix4().makeTranslation(.186, 0, .0325))]); add(NR.merge(sl), dark, q); for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(.009, .009, .012, 6).rotateX(Math.PI / 2), chrome, q, Math.cos(i * 1.2566) * .118, Math.sin(i * 1.2566) * .118, .058); } };
    const wheels = []; for (const [x, z] of NR.SALOON.wheels) { const piv = new THREE.Group(), w = new THREE.Group(); piv.position.set(x, .36, z); piv.add(w); G.add(piv); wheel(w, Math.sign(z)); wheels.push([piv, w]); }
    { const sp = new THREE.Group(); sp.position.set(-1.93, 1.13, 0); sp.rotation.set(0, -Math.PI / 2, 0, 'YXZ'); sp.rotation.x = -.62; const h = new THREE.Group(); sp.add(h); body.add(sp); add(tyre, rubber, h); add(disc, cream, h); add(cap, chrome, h); } // spare
    const big = (k) => k === paint || k === rubber || k === cream || k === black || k === dark || k === chrome; for (const [, w] of wheels) NR.join(w, (k) => k === rubber || k === cream); NR.join(body, big); // some 220 parts become about 40
    Object.assign(G.userData, { body, wheels }); return G;
  };
  NR.poseCar = (G, o) => { // o: x y z h pitch roll steer spin, and for the live car wheels: [{spin, up}]
    G.position.set(o.x, o.y, o.z); G.rotation.set(o.roll || 0, -o.h, o.pitch || 0, 'YZX');
    G.userData.wheels.forEach(([p, w], i) => { const q = o.wheels && o.wheels[i]; if (i < 2) p.rotation.y = -(o.steer || 0); p.position.y = (G.userData.R || .36) + (q ? U.clamp(q.up, -.09, .10) : 0); w.rotation.z = -(q ? q.spin : o.spin || 0); });
  };
})();
