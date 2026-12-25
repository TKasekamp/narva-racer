// The country round the town: everything outside the detailed map, out to the horizon. Low, flat land with fields,
// meadows and forest, cut by the river valley. The river's course is traced; fields and forests are invented.
(function () {
  const U = NR.U, EDGE = 4600, FINE = 12, COARSE = 90;
  const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return U.lerp(U.lerp(hash(i, j), hash(i + 1, j), a), U.lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
  NR.landHeight = (K) => { // K: { ground, bounds, river }; sets K.height
    const { X0, Z0, WX, WZ } = K.bounds, X1 = X0 + WX, Z1 = Z0 + WZ;
    const out = (x, z) => Math.hypot(Math.max(X0 - x, 0, x - X1), Math.max(Z0 - z, 0, z - Z1)); // metres outside the detailed map
    // Ground height anywhere. The plan gives none out here: a plateau some 20 m above the river is assumed
    return K.height = (x, z) => {
      const d = out(x, z), e = K.ground(U.clamp(x, X0, X1), U.clamp(z, Z0, Z1)); if (d <= 0) return e; const far = 19 + (noise(x / 700, z / 700) - .5) * 9 + (noise(x / 190, z / 190) - .5) * 2.5, inR = U.inside(x, z, K.river), b = d < 1800 || inR ? U.polyDist(x, z, K.river) : 400;
      if (inR) return U.lerp(.4, -3, U.smooth(0, 9, b)); return Math.min(U.lerp(Math.max(e, 1.5), far, U.smooth(0, 260, d)), .6 + b * .10 + U.smooth(20, 90, b) * 30);
    };
  };
  NR.land = (scene, K) => { // K also: height, town (the suburb: rect, tex, trees, keep)
    const height = K.height, V = K.town;
    const { X0, Z0, WX, WZ } = K.bounds, X1 = X0 + WX, Z1 = Z0 + WZ, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2, r = U.rng(77);
    const out = (x, z) => Math.hypot(Math.max(X0 - x, 0, x - X1), Math.max(Z0 - z, 0, z - Z1)); // metres outside the detailed map
    const mesh = (x0, z0, x1, z1, c, skip) => { const nx = Math.round((x1 - x0) / c), nz = Math.round((z1 - z0) / c), P = [], id = new Int32Array((nx + 1) * (nz + 1)).fill(-1), I = [], at = (i, j) => { const k = j * (nx + 1) + i; if (id[k] < 0) { const x = x0 + i * c, z = z0 + j * c; id[k] = P.length / 3; P.push(x, height(x, z) - (skip.low ? skip.low(x, z) : 0), z); } return id[k]; };
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * c, z = z0 + j * c; if (skip(x, z, x + c, z + c)) continue; const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1); I.push(a, d, b, b, d, e); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); g.computeVertexNormals(); return g; };
    // fine mesh within a kilometre (the banks need it), tucked a little under the edge of the detailed map; coarse beyond
    const n = Math.ceil(1000 / FINE) * FINE, fx0 = X0 + FINE - n, fz0 = Z0 + FINE - n, fx1 = fx0 + Math.ceil((X1 - fx0 + 1000) / COARSE) * COARSE, fz1 = fz0 + Math.ceil((Z1 - fz0 + 1000) / COARSE) * COARSE, inner = (a, b, c, d) => a >= X0 && b >= Z0 && c <= X1 - 3 && d <= Z1 - 3; // the detailed mesh can end up to 2.5 m short inner.low = (x, z) => out(x, z) > 0 ? 0 : .35;
    // the suburb gets a mesh of its own, which can be mirrored and skipped apart; the others leave a hole for it, a cell smaller
    const T = 12, v0 = fx0 + Math.floor((V.rect[0] - fx0) / FINE) * FINE, v1 = fz0 + Math.floor((V.rect[1] - fz0) / FINE) * FINE, v2 = v0 + Math.floor((fx1 - v0) / FINE) * FINE - FINE, v3 = v1 + Math.ceil((V.rect[3] - v1) / FINE) * FINE, hole = (a, b, c, d) => a >= v0 + FINE && b >= v1 + FINE && c <= v2 - FINE && d <= v3 - FINE, fine = (a, b, c, d) => inner(a, b, c, d) || hole(a, b, c, d); fine.low = (x, z) => out(x, z) <= 0 || x > v0 && z > v1 && x < v2 && z < v3 ? .35 : 0; const sub = (a, b, c, d) => inner(a, b, c, d); sub.low = (x, z) => out(x, z) > 0 ? 0 : .35;
    const k = Math.ceil((EDGE - 1200) / COARSE) * COARSE, outer = (a, b, c, d) => a >= fx0 && b >= fz0 && c <= fx1 && d <= fz1; outer.low = (x, z) => x > fx0 && x < fx1 && z > fz0 && z < fz1 ? 1.5 : .1;
    const { vec2, vec3, vec4, mix, smoothstep, positionWorld: P } = TSL, G = NR.tex.set('grass', 512), wn = NR.tex.wn.wn, m = new THREE.MeshStandardNodeMaterial({ roughness: 1, metalness: 0, envMapIntensity: .8 });
    const F = NR.glsl(`float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      vec3 field(vec2 p){vec2 q=vec2(p.x*.94+p.y*.34,p.y*.94-p.x*.34),b=floor(q/vec2(520.,430.)),l=fract(q/vec2(520.,430.));float t=h(b),w=floor(l.x*(3.+floor(t*5.)));if(t>.5){w=floor(l.y*(3.+floor(t*4.)));}float k=h(b*7.+w);
        if(k<.34){return vec3(.105,.125,.045);}if(k<.52){return vec3(.185,.170,.062);}if(k<.66){return vec3(.270,.215,.095);}if(k<.80){return vec3(.080,.110,.036);}if(k<.88){return vec3(.150,.105,.070);}return vec3(.130,.150,.055);}`);
    const near = vec2(P.x.sub(CX).abs().sub(WX / 2), P.z.sub(CZ).abs().sub(WZ / 2)).max(0).length(), grass = vec3(.108, .112, .048), n1 = wn(vec3(P.x.mul(.013), 0, P.z.mul(.013))), n2 = wn(vec3(P.x.mul(.11), 3, P.z.mul(.11))), tx = TSL.texture(G.map, P.xz.div(3.1)).rgb;
    const land = mix(grass, F.field(P.xz.add(n2.mul(6))).mul(1.45), smoothstep(380, 760, near.add(n1.mul(260)))).mul(n1.mul(.5).add(.75)).mul(n2.mul(.35).add(.82)).mul(mix(tx.mul(8.5), vec3(1), smoothstep(40, 220, P.sub(TSL.cameraPosition).length())));
    const vu = P.xz.sub(vec2(V.rect[0], V.rect[1])).div(vec2(V.rect[2] - V.rect[0], V.rect[3] - V.rect[1])), vi = TSL.step(0, vu.x).mul(TSL.step(vu.x, 1)).mul(TSL.step(0, vu.y)).mul(TSL.step(vu.y, 1)), pt = TSL.texture(V.tex, vu.clamp(0, 1)).rgb.mul(vi), lot = mix(mix(mix(land, vec3(.115, .092, .062).mul(n2.mul(.5).add(.7)), pt.g), vec3(.060, .062, .026), pt.b.mul(.8)), vec3(.235, .200, .150).mul(n2.mul(.4).add(.8)), smoothstep(.3, .7, pt.r));
    m.colorNode = vec4(mix(vec3(.10, .082, .055), lot, smoothstep(.2, 1.6, P.y.add(n2))), 1);
    for (const g of [mesh(fx0, fz0, fx1, fz1, FINE, fine), mesh(v0, v1, v2, v3, T, sub), mesh(fx0 - k, fz0 - k, fx1 + k, fz1 + k, COARSE, outer)]) { const c = new THREE.Mesh(g, m); c.receiveShadow = true; const q = NR.chunk(c, 1300); q.traverse(o => { o.userData.noBake = true; o.layers.enable(1); }); scene.add(q); }

    // Forest and copses: rounded crowns, larger and fewer further out
    const spots = [], put = (x, z, s) => spots.push([x, z, s]); for (let a = 0; a < 26000 && spots.length < 14000; a++) { const R = Math.sqrt(U.lerp(.02, 1, r())) * (EDGE - 250), t = r() * 6.2832, x = CX + Math.cos(t) * R, z = CZ + Math.sin(t) * R, d = out(x, z), w = noise(x / 420 + 9, z / 420) * .7 + noise(x / 130, z / 130) * .3 + U.smooth(1500, 3200, d) * .16; if (d < 420 || !V.keep(x, z) || w < .55 || d < 1300 && w < .64 || U.inside(x, z, K.river)) continue; const s = d < 1500 ? 1 : 1 + U.smooth(1500, 3500, d) * 1.6; for (let i = 0; i < 4; i++) put(x + (r() - .5) * 46 * s * (i > 0), z + (r() - .5) * 46 * s * (i > 0), s); }
    for (let i = 0; i < 700; i++) { const x = CX + (r() - .5) * (WX + 1900), z = CZ + (r() - .5) * (WZ + 1900), d = out(x, z); if (d < 30 || U.inside(x, z, K.river) || U.polyDist(x, z, K.river) < 9 || !V.keep(x, z)) continue; put(x, z, .42 + r() * .2); }
    for (const t of V.trees) put(...t);
    const crown = (detail) => { const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position;  const seen = new Map(); for (let i = 0; i < p.count; i++) { const id = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(), s = seen.get(id) || seen.set(id, .80 + r() * .36).get(id); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } g.computeVertexNormals(); const q = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i) + .15, p.getZ(i)).normalize().lerp(new THREE.Vector3(q.getX(i), q.getY(i), q.getZ(i)), .45).normalize(); q.setXYZ(i, v.x, v.y, v.z); } return g; }, full = crown(1), simple = crown(0);
    const lm = new THREE.MeshStandardNodeMaterial({ roughness: 1, envMapIntensity: .6 }), sp = wn(P.mul(1.15)), up = TSL.positionGeometry.y.mul(.5).add(.5); lm.colorNode = vec4(vec3(.050, .068, .024).mul(sp.mul(1.1).add(.45)).mul(up.mul(.9).add(.35)), 1);
    const cells = {}, M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); for (const s of spots) { const id = (out(s[0], s[1]) > 110 ? 'far' : '') + Math.floor(s[0] / 1500) + ',' + Math.floor(s[1] / 1500); (cells[id] = cells[id] || []).push(s); }
    for (const id in cells) { const l = cells[id], im = new THREE.InstancedMesh(id.startsWith('far') ? simple : full, lm, l.length); l.forEach(([x, z, s], i) => { const w = s * (7.5 + r() * 5), h = (s < 1 ? s * 7.5 : 8.5) * (.8 + r() * .5); im.setMatrixAt(i, M.compose(new THREE.Vector3(x, height(x, z) + h * .72, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.3), new THREE.Vector3(w, h, w))); im.setColorAt(i, c.setHSL(.20 + r() * .10, .25 + r() * .2, .55 + r() * .25)); }); im.computeBoundingSphere(); im.userData.noBake = true; im.layers.enable(1); scene.add(im); }
  };
})();
