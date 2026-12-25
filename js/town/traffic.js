// Horses with their carts, and parked cars.
(function () {
  const merge = NR.merge, { v3, limb, ball } = NR.shapes;

  // Draught horses: [x, y, z, heading, shade]
  let horseG; NR.horses = (group, list) => {
    if (!list.length) return; if (!horseG) { const V = v3, l = [ball(0, 1.18, 0, .33, 2.0, 1, .92), ball(.48, 1.22, 0, .30, 1, 1.05, .9), ball(-.50, 1.24, 0, .33, 1, 1, .95), limb(V(.62, 1.3, 0), V(1.02, 1.78, 0), .23, .13, 9), limb(V(.98, 1.82, 0), V(1.38, 1.56, 0), .13, .075, 9), ball(1.02, 1.81, 0, .135), ball(1.38, 1.555, 0, .08), ball(1.0, 1.97, .06, .045, .7, 1.8, .6), ball(1.0, 1.97, -.06, .045, .7, 1.8, .6)]; for (const [x, s] of [[.52, 1], [.48, -1], [-.56, 1], [-.50, -1]]) l.push(limb(V(x, 1.0, s * .17), V(x + (x < 0 ? -.05 : .02), .55, s * .15), .11, .06, 7), limb(V(x + (x < 0 ? -.05 : .02), .55, s * .15), V(x, .08, s * .15), .055, .05, 7), ball(x + .02, .06, s * .15, .075, 1.2, .8, 1)); const dark = [limb(V(-.80, 1.32, 0), V(-.98, .62, 0), .07, .10, 7), limb(V(.66, 1.56, 0), V(1.0, 1.93, 0), .055, .05, 6), ball(.60, 1.32, 0, .27, .35, 1.25, 1.12), limb(V(.55, 1.0, .33), V(-1.0, .85, .42), .02, .02, 5), limb(V(.55, 1.0, -.33), V(-1.0, .85, -.42), .02, .02, 5)]; horseG = [merge(l), merge(dark)]; }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); horseG.forEach((g, k) => { const im = new THREE.InstancedMesh(g, new THREE.MeshStandardNodeMaterial({ roughness: .62, envMapIntensity: .6 }), list.length); list.forEach(([x, y, z, h, t], i) => { im.setMatrixAt(i, m.compose(v3(x, y, z), q.setFromAxisAngle(v3(0, 1, 0), -h), v3(1, 1, 1))); im.setColorAt(i, c.setHex(k ? 0x15100c : [0x4a2a18, 0x2a1d16, 0x6b4a30, 0x8a8378][t * 4 | 0])); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); group.add(im); });
  };
  // Parked cars share one simplified copy of the rally car, baked down to one mesh per material
  let baked; NR.parked = (group, list, height) => {
    if (!list.length) return; if (!baked) { const by = new Map(), src = NR.carModel(false, true); src.updateMatrixWorld(true); src.traverse(o => { if (!o.isMesh || o.material.map || o.material.transparent) return; if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push([o.geometry, o.matrixWorld]); }); baked = [...by].map(([mat, l]) => { const g = merge(l), paint = mat.color.getHex() === 0x560808; return [g, paint ? [0x0b0c0e, 0x141d2b, 0x1d2a20, 0x2b2622].map(c => { const k = mat.clone(); k.color.setHex(c); return k; }) : [mat], g.index.count > 3000]; }); }
    for (const [x, z, h, t, end = 190] of list) { const G = new THREE.Group(), e = .9, H = (a) => height(x + Math.cos(h) * a, z + Math.sin(h) * a); for (const [g, mats, big] of baked) { const o = new THREE.Mesh(g, mats[t * mats.length | 0]); o.castShadow = big; o.receiveShadow = true; G.add(o); } G.position.set(x, height(x, z), z); G.rotation.set(0, -h, Math.atan((H(e) - H(-e)) / (2 * e)), 'YZX'); group.add(G); NR.lod(group, x, z, 0, end, [G]); }
  };
})();
