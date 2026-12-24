// Trees, spectators and straw bales.
(function () {
  const U = NR.U, v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  // Join simple geometries (each [geometry, matrix]) into one
  const merge = NR.merge = (list) => {
    const p = [], n = [], u = []; for (let [g, m] of list) { g = g.index ? g.toNonIndexed() : g.clone(); if (m) g.applyMatrix4(m); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); if (g.attributes.uv) u.push(...g.attributes.uv.array); else for (let i = 0; i < g.attributes.position.count; i++) u.push(0, 0); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return o;
  };
  const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), v3(sx, sy, sz));
  const limb = (a, b, r0, r1, seg = 7) => { const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, seg, 1), q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize()); return [g, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, v3(1, 1, 1))]; };

  function leafTex() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = U.rng(5);
    g.strokeStyle = '#3a3020'; for (let i = 0; i < 9; i++) { const a = r() * 6.28; g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(256, 256); g.quadraticCurveTo(256 + Math.cos(a) * 90, 256 + Math.sin(a) * 90, 256 + Math.cos(a + .3) * 200, 256 + Math.sin(a + .3) * 200); g.stroke(); }
    for (let i = 0; i < 620; i++) { const a = r() * 6.28, d = Math.pow(r(), .62) * 232, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, s = 9 + r() * 9, l = 26 + r() * 30 * (i / 620) + r() * 10, h = 70 + r() * 28; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = `hsl(${h},${34 + r() * 18}%,${l * .72}%)`; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * .8, s, 0); g.quadraticCurveTo(0, s * .8, -s, 0); g.fill(); g.strokeStyle = `hsla(${h},30%,${l}%,.7)`; g.lineWidth = 1; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  NR.trees = (scene, spots, height) => { // spots: [x, z]
    const r = U.rng(77), leaf = new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: .42, side: THREE.DoubleSide, roughness: .72, envMapIntensity: .55 }), bark = NR.tex.std('wood', { color: 0x6d5f50, vertexColors: false });
    leaf.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
    for (let k = 0; k < 3; k++) {
      const wood = [limb(v3(0, -.4, 0), v3(.08, 2.6, .05), .27, .2, 9), limb(v3(.08, 2.6, .05), v3(-.05, 5.6, .1), .2, .1, 8)], tips = [v3(0, 6.3, .1)]; for (let i = 0; i < 9; i++) { const a = i * 2.4 + r(), y = 2.3 + i * .36, l = 1.7 + r() * .9 - i * .06, b = v3(Math.cos(a) * l, y + 1 + r() * .8, Math.sin(a) * l), m = v3(Math.cos(a) * l * .5, y + .35, Math.sin(a) * l * .5); wood.push(limb(v3(0, y, 0), m, .1, .065, 6), limb(m, b, .065, .025, 5)); tips.push(b, m.clone().lerp(b, .5)); }
      const p = [], n = [], u = [], c = v3(0, 4.3, 0), q = new THREE.Quaternion(); for (let i = 0; i < 74; i++) { const t = tips[i % tips.length], o = t.clone().add(v3((r() - .5) * 1.7, (r() - .5) * 1.4, (r() - .5) * 1.7)), s = .75 + r() * .55; q.setFromEuler(new THREE.Euler(r() * 6.3, r() * 6.3, r() * 6.3)); const a = v3(s, 0, 0).applyQuaternion(q), b = v3(0, s, 0).applyQuaternion(q), V = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; for (const [i1, j1] of V) { const w = o.clone().addScaledVector(a, i1).addScaledVector(b, j1), d = w.clone().sub(c).normalize().add(v3(0, .25, 0)).normalize(); p.push(w.x, w.y, w.z); n.push(d.x, d.y, d.z); u.push(i1 * .5 + .5, j1 * .5 + .5); } }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      const mine = spots.filter((_, i) => i % 3 === k), a = new THREE.InstancedMesh(merge(wood), bark, mine.length), b = new THREE.InstancedMesh(lg, leaf, mine.length), m = new THREE.Matrix4(), col = new THREE.Color();
      mine.forEach(([x, z], i) => { const s = .85 + r() * .75; m.compose(v3(x, height(x, z), z), q.setFromAxisAngle(v3(0, 1, 0), r() * 6.3), v3(s, s * (.95 + r() * .25), s)); a.setMatrixAt(i, m); b.setMatrixAt(i, m); b.setColorAt(i, col.setHSL(.17 + r() * .07, .22 + r() * .2, .62 + r() * .2)); }); a.castShadow = b.castShadow = b.receiveShadow = true; scene.add(a, b);
    }
  };

  // Spectators: coat, legs, head and hat as separate instanced parts so each can take its own colour
  const lathe = (pts, seg = 12) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), flat = (sx, sz) => at(0, 0, 0, sx, 1, sz);
  const ball = (x, y, z, r, sx = 1, sy = 1, sz = 1) => [new THREE.SphereGeometry(r, r > .07 ? 12 : 7, r > .07 ? 9 : 5), at(x, y, z, sx, sy, sz)];
  function figure(kind) { // facing +x, 1.75 m tall
    const woman = kind === 2, up = kind === 1, hem = woman ? .56 : .72;
    const coat = [[lathe(woman ? [[.27, hem], [.25, .8], [.165, 1.06], [.19, 1.28], [.17, 1.40], [.07, 1.49], [.055, 1.51]] : [[.235, hem], [.225, .9], [.2, 1.08], [.225, 1.3], [.2, 1.42], [.08, 1.5], [.06, 1.52]]), flat(.72, 1.02)], ball(0, 1.385, .19, .085), ball(0, 1.385, -.19, .085)];
    const arm = (s, el, ha) => { const sh = v3(0, 1.385, s * .2); coat.push(limb(sh, el, .068, .058, 8), limb(el, ha, .058, .045, 8), ball(el.x, el.y, el.z, .06)); return ball(ha.x + .01, ha.y - .035, ha.z, .045, .8, 1.25, .8); };
    const skin = [ball(0, 1.635, 0, .105, 1.0, 1.22, .86), [new THREE.CylinderGeometry(.05, .058, .12, 9), at(0, 1.51, 0)], ball(.105, 1.625, 0, .018, 1.1, 1.5, .9), ball(-.005, 1.63, .092, .022, .8, 1.3, .5), ball(-.005, 1.63, -.092, .022, .8, 1.3, .5)];
    skin.push(up ? arm(1, v3(.14, 1.56, .34), v3(.2, 1.83, .27)) : arm(1, v3(-.03, 1.12, .28), v3(.09, .9, .26)), arm(-1, v3(-.02, 1.12, -.27), up ? v3(.2, 1.13, -.13) : v3(.07, .89, -.25)));
    const legs = []; for (const s of [-1, 1]) { if (woman) skin.push(limb(v3(0, .1, s * .075), v3(0, .6, s * .08), .038, .058, 8)); else legs.push(limb(v3(-.01, .08, s * .09), v3(0, .8, s * .085), .062, .088, 8)); legs.push(ball(.05, .045, s * .09, .06, 1.9, .75, .85)); }
    const hat = woman ? [[lathe([[.0, 1.80], [.07, 1.795], [.112, 1.755], [.12, 1.70], [.16, 1.675], [.155, 1.668]], 14)], ball(-.05, 1.6, 0, .1, .9, 1.1, 1.05)] : kind === 1 ? [[lathe([[0, 1.775], [.09, 1.775], [.145, 1.75], [.14, 1.725], [.108, 1.70]], 14)], ball(.12, 1.705, 0, .07, 1, .16, 1)] : [[lathe([[0, 1.80], [.05, 1.812], [.092, 1.80], [.105, 1.72], [.112, 1.705], [.185, 1.70], [.18, 1.69]], 14), at(0, 0, 0, 1.06, 1, .95)]];
    hat.push(ball(-.030, 1.655, 0, .100, .88, 1.02, .93)); for (const s of [-1, 1]) hat.push(ball(.088, 1.648, s * .036, .0125, .7, .7, 1.2), ball(.092, 1.672, s * .037, .013, .6, .35, 1.7)); hat.push(ball(.093, 1.578, 0, .013, .5, .32, 1.9)); if (kind === 1) hat.push(ball(.098, 1.594, 0, .018, .5, .5, 1.7));
    return [coat, legs, skin, hat].map(merge);
  }
  let figs; const COATS = [0x2f2e2b, 0x4a3d30, 0x272d38, 0x4d2724, 0x5f5848, 0x7d725b, 0x363f33, 0x1f2023, 0x6a5a48, 0x3d3a44], HATS = [0x25231f, 0x3b3128, 0x57503f, 0x1b1c20, 0x4a3a2c], DRESS = [0x5a2f33, 0x3b4a5c, 0x6d6a4e, 0x86705c, 0x2e3a35, 0x7a4d3c];
  NR.crowd = (group, ppl, height) => { // ppl: [x, z, angle]
    figs = figs || [0, 1, 2].map(figure); const cloth = new THREE.MeshStandardMaterial({ roughness: .95, envMapIntensity: .6 }), skin = new THREE.MeshStandardMaterial({ roughness: .55, envMapIntensity: .6 }), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), Y = v3(0, 1, 0);
    const cells = {}; for (const p of ppl) { const id = Math.floor(p[0] / 90) + ',' + Math.floor(p[1] / 90); (cells[id] = cells[id] || []).push(p); } // so that crowds out of sight cost nothing
    for (const id in cells) figs.forEach((parts, k) => { const mine = cells[id].filter((_, i) => [0, 1, 2, 0, 0, 2, 1][i % 7] === k); if (!mine.length) return; parts.forEach((g, j) => { const im = new THREE.InstancedMesh(g, j === 2 ? skin : cloth, mine.length); mine.forEach(([x, z, a], i) => { const r = U.rng((x * 131 + z * 17) | 0), s = .92 + r() * .13, w = .94 + r() * .16; m.compose(v3(x, height(x, z), z), q.setFromAxisAngle(Y, -a + (r() - .5) * .9), v3(s * w, s, s * w)); im.setMatrixAt(i, m); const p = r(), e = r(); im.setColorAt(i, j === 0 ? c.setHex((k === 2 ? DRESS : COATS)[p * (k === 2 ? 6 : 10) | 0]) : j === 1 ? c.setHex([0x1d1c1b, 0x33302b, 0x2a2622][e * 3 | 0]) : j === 2 ? c.setHSL(.052 + p * .018, .48, .36 + e * .10) : c.setHex(HATS[e * 5 | 0])); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); group.add(im); }); });
  };
  // Rough grass and weeds along walls and kerbs
  NR.tufts = (scene, spots, height) => { // spots: [x, z, size]
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), r = U.rng(31); for (let i = 0; i < 230; i++) { const x = 14 + r() * 228, h = (30 + r() * 88) * (1 - Math.abs(x / 128 - 1) * .55), b = (r() - .5) * 46, w = 1.4 + r() * 2.2, k = 14 + r() * 26; g.fillStyle = `hsl(${54 + r() * 32},${24 + r() * 20}%,${k}%)`; g.beginPath(); g.moveTo(x - w, 128); g.quadraticCurveTo(x, 128 - h * .6, x + b, 128 - h); g.quadraticCurveTo(x + w, 128 - h * .5, x + w, 128); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const card = (a) => [new THREE.PlaneGeometry(1.1, .5).translate(0, .22, 0), at(0, 0, 0, 1, 1, 1, 0, a, 0)], ge = merge([card(0), card(1.05), card(2.1)]), nn = ge.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, nn.getX(i) * .2, .97, nn.getZ(i) * .2);
    const mat = new THREE.MeshStandardMaterial({ map: t, alphaTest: .4, side: THREE.DoubleSide, roughness: .95, envMapIntensity: .6 }); mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
    const cells = {}; for (const p of spots) (cells[(p[0] / 160 | 0) + ',' + (p[1] / 160 | 0)] = cells[(p[0] / 160 | 0) + ',' + (p[1] / 160 | 0)] || []).push(p); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), co = new THREE.Color(), Y = v3(0, 1, 0);
    for (const k in cells) { const l = cells[k], im = new THREE.InstancedMesh(ge, mat, l.length); l.forEach(([x, z, s], i) => { m.compose(v3(x, height(x, z) - .02, z), q.setFromAxisAngle(Y, r() * 6.3), v3(s, s * (.7 + r() * .7), s)); im.setMatrixAt(i, m); im.setColorAt(i, co.setHSL(.12 + r() * .08, .25, .6 + r() * .35)); }); im.computeBoundingSphere(); im.receiveShadow = true; scene.add(im); }
  };
  NR.bales = (group, list, height) => {
    const g = new THREE.BoxGeometry(.6, .6, 1.28, 4, 4, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = 1 - .10 * Math.pow(Math.abs(x) / .3, 6) * Math.pow(Math.abs(y) / .3, 6) - .05 * Math.pow(Math.abs(z) / .64, 8), tie = Math.exp(-Math.pow((Math.abs(z) - .3) * 14, 2)) * .03; p.setXYZ(i, x * (f - tie) + Math.sin(y * 19 + z * 11) * .012, y * (f - tie), z * f + Math.sin(y * 23 + x * 13) * .012); } g.computeVertexNormals();
    const t = NR.tex.set('straw', 512), im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ ...t, roughness: 1, envMapIntensity: .6 }), list.length * 2), m = new THREE.Matrix4(), q = new THREE.Quaternion(), r = U.rng(list.length + 3), c = new THREE.Color();
    list.forEach(([x, z, a], i) => { const y = height(x, z); for (let k = 0; k < 2; k++) { q.setFromEuler(new THREE.Euler((r() - .5) * .05, -a + (r() - .5) * .16, (r() - .5) * .05)); m.compose(v3(x + (r() - .5) * .1, y + .29 + k * .585, z + (r() - .5) * .06), q, v3(.96 + r() * .08, 1, .96 + r() * .06)); im.setMatrixAt(i * 2 + k, m); im.setColorAt(i * 2 + k, c.setHSL(.11 + r() * .02, .18, .72 + r() * .28)); } }); im.castShadow = im.receiveShadow = true; group.add(im);
  };
})();
