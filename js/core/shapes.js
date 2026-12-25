// Small helpers for building models from simple solids.
(function () {
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), v3(sx, sy, sz));
  const limb = (a, b, r0, r1, seg = 7) => { const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, seg, 1, seg < 5), q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize()); return [g, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, v3(1, 1, 1))]; };
  const ball = (x, y, z, r, sx = 1, sy = 1, sz = 1, far = false) => [far ? new THREE.SphereGeometry(r, 5, 3) : new THREE.SphereGeometry(r, r > .07 ? 10 : r > .03 ? 6 : 5, r > .07 ? 7 : r > .03 ? 4 : 3), at(x, y, z, sx, sy, sz)];
  NR.shapes = { v3, at, limb, ball };
})();
