// Draw less: join small parts, cut big meshes into blocks that can be skipped when out of view, and swap in simple models far away.
(function () {
  const v = new THREE.Vector3();
  // Join geometries (each [geometry, matrix]) into one, keeping shared corners shared
  NR.merge = (list) => {
    let nv = 0, ni = 0; const L = list.map(([g, m]) => { const c = g.attributes.position.count, i = g.index ? g.index.count : c; nv += c; ni += i; return [g, m, c, i]; });
    const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), u = new Float32Array(nv * 2), x = new Uint32Array(ni), N = new THREE.Matrix3(); let a = 0, b = 0;
    for (const [g, m, c, k] of L) {
      const P = g.attributes.position, Q = g.attributes.normal, T = g.attributes.uv, flip = m && m.determinant() < 0; if (m) N.getNormalMatrix(m);
      for (let i = 0; i < c; i++) { v.fromBufferAttribute(P, i); if (m) v.applyMatrix4(m); v.toArray(p, (a + i) * 3); v.fromBufferAttribute(Q, i); if (m) v.applyNormalMatrix(N); v.toArray(n, (a + i) * 3); if (T) { u[(a + i) * 2] = T.getX(i); u[(a + i) * 2 + 1] = T.getY(i); } }
      for (let i = 0; i < k; i++) { const j = flip ? i - i % 3 + (2 - i % 3) : i; x[b + i] = a + (g.index ? g.index.getX(j) : j); } a += c; b += k;
    }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(n, 3)); o.setAttribute('uv', new THREE.BufferAttribute(u, 2)); o.setIndex(new THREE.BufferAttribute(x, 1)); return o;
  };
  // three.js refreshes every object that has custom shading on every frame. Houses, trees and people never move, and what
  // changes for them (camera, sun, the car's position) is shared by all, so for objects marked `static` skip that work.
  // Uniforms they read must be in the shared render group. NR.thaw = n: refresh everything in sight for n frames.
  NR.thaw = 0; const observe = THREE.NodeMaterial.prototype.setupObserver; THREE.NodeMaterial.prototype.setupObserver = function (b) { const o = observe.call(this, b), f = o.needsRefresh, custom = o.hasNode; o.needsRefresh = function (r, n) { this.hasNode = NR.thaw > 0 || custom && r.object.static !== true; return f.call(this, r, n); }; return o; };
  NR.still = (root) => { root.updateMatrixWorld(true); const go = (o) => { if (o.userData.moves) return; if (o.isMesh || o.isLine) o.static = true; o.matrixAutoUpdate = false; for (const c of o.children) go(c); }; go(root); };
  // Replace all meshes below `root` by one per material
  NR.join = (root, shadows) => {
    root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), gone = []; root.traverse(o => { if (!o.isMesh || o.userData.apart) return; const k = o.material; if (!by.has(k)) by.set(k, []); by.get(k).push([o.geometry, inv.clone().multiply(o.matrixWorld), o.castShadow]); gone.push(o); });
    gone.forEach(o => o.removeFromParent()); for (const [k, l] of by) { const m = new THREE.Mesh(NR.merge(l), k); m.castShadow = l.some(e => e[2]) && (!shadows || shadows(k)); m.receiveShadow = m.castShadow || l.some(e => e[2]); root.add(m); } return root;
  };
  // Cut a mesh into square blocks of `size` metres
  NR.chunk = (mesh, size, ox = 0, oz = 0) => {
    const g = mesh.geometry, P = g.attributes.position, I = g.index, n = I ? I.count : P.count, at = (i) => I ? I.getX(i) : i, cells = new Map(), out = new THREE.Group();
    for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2), k = Math.floor(((P.getX(a) + P.getX(b) + P.getX(c)) / 3 - ox) / size) * 4096 + Math.floor(((P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3 - oz) / size); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(a, b, c); }
    const map = new Int32Array(P.count).fill(-1); for (const l of cells.values()) {
      const used = [], ix = l.length > 65535 ? new Uint32Array(l.length) : new Uint16Array(l.length); l.forEach((a, i) => { if (map[a] < 0) { map[a] = used.length; used.push(a); } ix[i] = map[a]; }); const h = new THREE.BufferGeometry();
      for (const k in g.attributes) { const A = g.attributes[k], s = A.itemSize, src = A.array, d = new Float32Array(used.length * s); used.forEach((a, i) => { for (let j = 0; j < s; j++) d[i * s + j] = src[a * s + j]; }); h.setAttribute(k, new THREE.BufferAttribute(d, s)); } used.forEach(a => { map[a] = -1; });
      h.setIndex(new THREE.BufferAttribute(ix, 1)); h.computeBoundingSphere(); const m = new THREE.Mesh(h, mesh.material); m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; m.matrixAutoUpdate = false; out.add(m); }
    g.dispose(); return out;
  };
  // near: shown closer than `d` metres; far: beyond that and up to `end`
  let list = []; NR.lod = (owner, x, z, d, end, near, far) => { list.push({ owner, x, z, d, end, near, far, s: -1 }); };
  NR.lodDrop = (owner) => { list = list.filter(o => o.owner !== owner); };
  NR.lodScale = 1; NR.lodTick = (cam) => { const { x, z } = cam.position, zoom = NR.lodScale * 62 / Math.min(62, cam.fov); for (const o of list) { const e = Math.hypot(o.x - x, o.z - z), h = o.s === 0 ? 4 : 0, s = e < o.d * zoom + h ? 0 : e < o.end * zoom ? 1 : 2; if (s === o.s) continue; o.s = s; for (const m of o.near) m.visible = s === 0 || s === 1 && !o.far; if (o.far) for (const m of o.far) m.visible = s === 1; } };
})();
