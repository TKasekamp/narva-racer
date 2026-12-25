// Straw bales along the stages.
(function () {
  const U = NR.U, { v3 } = NR.shapes;

  NR.bales = (group, list, height) => {
    const g = new THREE.BoxGeometry(.6, .6, 1.28, 3, 3, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = 1 - .10 * Math.pow(Math.abs(x) / .3, 6) * Math.pow(Math.abs(y) / .3, 6) - .05 * Math.pow(Math.abs(z) / .64, 8), tie = Math.exp(-Math.pow((Math.abs(z) - .3) * 14, 2)) * .03; p.setXYZ(i, x * (f - tie) + Math.sin(y * 19 + z * 11) * .012, y * (f - tie), z * f + Math.sin(y * 23 + x * 13) * .012); } g.computeVertexNormals();
    const t = NR.tex.set('straw', 512), mat = new THREE.MeshStandardNodeMaterial({ ...t, roughness: 1, envMapIntensity: .6 }), cells = {}, m = new THREE.Matrix4(), q = new THREE.Quaternion(), r = U.rng(list.length + 3), c = new THREE.Color();
    list.forEach(([x, z, a]) => { const id = Math.floor(x / 90) + ',' + Math.floor(z / 90), l = cells[id] = cells[id] || []; const y = height(x, z); for (let k = 0; k < 2; k++) { q.setFromEuler(new THREE.Euler((r() - .5) * .05, -a + (r() - .5) * .16, (r() - .5) * .05)); m.compose(v3(x + (r() - .5) * .1, y + .29 + k * .585, z + (r() - .5) * .06), q, v3(.96 + r() * .08, 1, .96 + r() * .06)); const o = { p: v3(), q: new THREE.Quaternion(), s: v3() }; m.decompose(o.p, o.q, o.s); l.push([o, m.clone(), c.setHSL(.11 + r() * .02, .18, .72 + r() * .28).clone()]); } });
    return Object.values(cells).map(l => { const im = new THREE.InstancedMesh(g, mat, l.length), at = l.map(e => e[0]); l.forEach(([, a, b], i) => { im.setMatrixAt(i, a); im.setColorAt(i, b); }); im.computeBoundingSphere(); im.boundingSphere.radius += 25; im.castShadow = im.receiveShadow = true; im.userData.moves = true; im.userData.loose = { shape: ['box', .29, .285, .62], mass: 32, at }; group.add(im); return im; }); // in blocks, so that those out of view are skipped; 25 m more, for bales that were knocked away
  };
})();
