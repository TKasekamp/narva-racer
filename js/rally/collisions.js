// Collisions with Jolt Physics: straw bales, barrels, crates and milk churns that can be knocked about, and rollovers.
// Driving itself stays in car.js. Every step the car's motion is handed to Jolt, which returns what the contacts did to it.
// When the car tips too far for its springs, Jolt moves the whole car until it stands on its wheels again.
(function () {
  const U = NR.U, STATIC = 0, LOOSE = 1, CAR = 2, FREE = 3, TIP = .42;
  let J, world, bi, body, id, P, Q, V, A, loose = [], freed = false;
  const e = new THREE.Euler(0, 0, 0, 'YZX'), q = new THREE.Quaternion(), v = new THREE.Vector3(), m = new THREE.Matrix4(), inv = new THREE.Quaternion();
  const vec = (x, y, z) => new J.Vec3(x, y, z), quat = (o) => new J.Quat(o.x, o.y, o.z, o.w);
  const build = (s) => { const r = s.Create(), sh = r.Get(); sh.AddRef(); return sh; };
  const fixed = (shape, x, y, z, rot) => { const s = new J.BodyCreationSettings(shape, new J.RVec3(x, y, z), rot || new J.Quat(0, 0, 0, 1), J.EMotionType_Static, STATIC); s.mFriction = .8; const b = bi.CreateBody(s); bi.AddBody(b.GetID(), J.EActivation_DontActivate); J.destroy(s); };

  const X = NR.phys = {
    ready: false, hits: 0, thud: 0,
    async init() { if (typeof Jolt === 'undefined') return; J = await Jolt();
      const s = new J.JoltSettings(), pair = new J.ObjectLayerPairFilterTable(4); for (const [a, b] of [[LOOSE, STATIC], [LOOSE, LOOSE], [LOOSE, CAR], [LOOSE, FREE], [FREE, STATIC]]) pair.EnableCollision(a, b);
      const bp = new J.BroadPhaseLayerInterfaceTable(4, 2); for (const l of [STATIC, LOOSE, CAR, FREE]) bp.MapObjectToBroadPhaseLayer(l, new J.BroadPhaseLayer(l ? 1 : 0));
      s.mMaxBodies = 9000; s.mMaxWorkerThreads = 0; s.mObjectLayerPairFilter = pair; s.mBroadPhaseLayerInterface = bp; s.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(bp, 2, pair, 4); world = new J.JoltInterface(s); J.destroy(s);
      bi = world.GetPhysicsSystem().GetBodyInterface(); P = new J.RVec3(0, 0, 0); Q = new J.Quat(0, 0, 0, 1); V = vec(0, 0, 0); A = vec(0, 0, 0);
    },
    town(W) { // ground and houses
      if (!world) return; const field = (X0, Z0, size) => { const N = 512, d = size / (N - 1), h = new J.HeightFieldShapeSettings(); h.mSampleCount = N; h.mOffset = vec(X0, 0, Z0); h.mScale = vec(d, 1, d); h.mHeightSamples.resize(N * N);
      const f = new Float32Array(J.HEAPF32.buffer, J.getPointer(h.mHeightSamples.data()), N * N), y = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) y[j * N + i] = W.ground(X0 + i * d, Z0 + j * d); f.set(y); fixed(build(h), 0, 0, 0); };
      { const a = W.bounds, b = NR.south.bounds; field(a.X0, a.Z0, Math.max(a.WX, a.WZ)); for (let z = 0; z < b.WZ - 1; z += b.WX) field(b.X0, b.Z0 + z, b.WX); }
      for (const o of [...W.solidClaims, ...W.southClaims]) { q.setFromAxisAngle(v.set(0, 1, 0), -o.h); fixed(new J.BoxShape(vec(o.w / 2, 9, o.d / 2), .05), o.x, W.ground(o.x, o.z) + 6, o.z, quat(q)); }
      X.car(); world.GetPhysicsSystem().OptimizeBroadPhase(); X.ready = true;
    },
    car() { // the car: body, cabin and four wheels, with the centre of mass where car.js has it
      if (!world) return; if (body) { bi.RemoveBody(id); bi.DestroyBody(id); body = null; } freed = false; const h = NR.CAR.hull || { body: [0, .57, 1.98, .24, .76], cabin: [-.35, 1.10, .95, .30, .60], wheel: [.36, .09] }, [bx, by, ...bs] = h.body, [cx, cy, ...cs] = h.cabin;
      const c = new J.StaticCompoundShapeSettings(), I = new J.Quat(0, 0, 0, 1), side = quat(q.setFromAxisAngle(v.set(1, 0, 0), Math.PI / 2)); c.AddShapeShape(vec(bx, by, 0), I, new J.BoxShape(vec(...bs), .05), 0); c.AddShapeShape(vec(cx, cy, 0), I, new J.BoxShape(vec(...cs), .12), 0); for (const [x, z] of NR.CAR.wheels) c.AddShapeShape(vec(x, h.wheel[0], z), side, new J.CylinderShape(h.wheel[1], h.wheel[0], .03), 0);
      const sh = build(c), g = sh.GetCenterOfMass(), o = new J.OffsetCenterOfMassShape(sh, vec(-g.GetX(), NR.CAR.hcg - g.GetY(), 0)); const s = new J.BodyCreationSettings(o, P, Q, J.EMotionType_Dynamic, CAR); s.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; s.mMassPropertiesOverride.mMass = NR.CAR.m; s.mFriction = .45; s.mRestitution = .05; s.mAllowSleeping = false; s.mGravityFactor = 0; s.mLinearDamping = 0; s.mAngularDamping = .1;
      body = bi.CreateBody(s); id = body.GetID(); bi.AddBody(id, J.EActivation_Activate); J.destroy(s);
    },
    // list: instanced meshes with userData.loose = { shape: ['box', x, y, z] or ['drum', radius, half height], mass, at: [{ p, q, s }] }
    stage(list) {
      if (!X.ready) return; for (const o of loose) { const i = o.b.GetID(); bi.RemoveBody(i); bi.DestroyBody(i); } loose = [];
      for (const im of list) { const { shape: [k, ...a], mass, at } = im.userData.loose, sh = k === 'box' ? new J.BoxShape(vec(...a), .03) : new J.CylinderShape(a[1], a[0], .03); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = !!im.boundingSphere;
        at.forEach((t, i) => { const s = new J.BodyCreationSettings(sh, new J.RVec3(t.p.x, t.p.y, t.p.z), quat(t.q), J.EMotionType_Dynamic, LOOSE); s.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; s.mMassPropertiesOverride.mMass = mass; s.mFriction = .7; s.mRestitution = k === 'box' ? .05 : .25; s.mAngularDamping = .25; s.mMotionQuality = J.EMotionQuality_LinearCast; const b = bi.CreateBody(s); bi.AddBody(b.GetID(), J.EActivation_DontActivate); J.destroy(s); loose.push({ b, im, i, t, was: false }); }); }
    },
    reset() { // everything back in its place for a new run
      if (!X.ready) return; for (const o of loose) if (o.moved) { const { p, q: r } = o.t; P.Set(p.x, p.y, p.z); Q.Set(r.x, r.y, r.z, r.w); V.Set(0, 0, 0); bi.SetPositionRotationAndVelocity(o.b.GetID(), P, Q, V, V); bi.DeactivateBody(o.b.GetID()); o.im.setMatrixAt(o.i, m.compose(p, r, o.t.s)); o.im.instanceMatrix.needsUpdate = true; o.moved = o.was = false; }
    },
    step(dt, car, sd) {
      if (!X.ready) return; const c = Math.cos(car.h), s = Math.sin(car.h);
      if (!car.tumble && (Math.abs(car.roll - car.gRoll) > TIP || Math.abs(car.pitch - car.gPitch) > TIP)) car.tumble = true;
      if (car.tumble !== freed) { freed = !!car.tumble; bi.SetObjectLayer(id, freed ? FREE : CAR); bi.SetGravityFactor(id, freed ? 1 : 0); }
      let wx = car.vx * c - car.vy * s, wz = car.vx * s + car.vy * c; const wy = car.vyb, push = () => { q.setFromEuler(e.set(car.roll, -car.h, car.pitch)); P.Set(car.x, car.y, car.z); Q.Set(q.x, q.y, q.z, q.w); v.set(car.wr, 0, car.wp).applyQuaternion(q); v.y -= car.r; V.Set(wx, car.vyb, wz); A.Set(v.x, v.y, v.z); bi.SetPositionRotationAndVelocity(id, P, Q, V, A); };
      if (!freed) { push(); } else if (car.placed) { push(); car.placed = false; } const ax = v.x, ay = v.y, az = v.z;
      world.Step(dt, 1); const lv = body.GetLinearVelocity(), lx = lv.GetX(), ly = lv.GetY(), lz = lv.GetZ(), av = body.GetAngularVelocity(), rx = av.GetX(), ry = av.GetY(), rz = av.GetZ();
      if (!freed) { const dx = lx - wx, dy = ly - wy, dz = lz - wz, d = Math.hypot(dx, dy, dz); if (d < 1e-4) return;
        wx += dx; wz += dz; car.vx = wx * c + wz * s; car.vy = -wx * s + wz * c; car.vyb += U.clamp(dy, -.6, .6); car.r = U.clamp(car.r - (ry - ay), -3.5, 3.5); v.set(rx - ax, 0, rz - az).applyQuaternion(inv.copy(q).invert()); car.wr += U.clamp(v.x, -.5, .5); car.wp += U.clamp(v.z, -.5, .5); X.thud = Math.max(X.thud, d); return; }
      // Jolt has the car
      const p = body.GetPosition(), r = body.GetRotation(); q.set(r.GetX(), r.GetY(), r.GetZ(), r.GetW()); e.setFromQuaternion(q, 'YZX'); car.x = p.GetX(); car.y = p.GetY(); car.z = p.GetZ(); car.h = -e.y; car.roll = e.x; car.pitch = e.z; car.vyb = ly; const C = Math.cos(car.h), S = Math.sin(car.h);
      const jump = Math.hypot(lx - wx, lz - wz, ly - wy); if (jump > 1) car.impact = Math.max(car.impact, jump); car.vx = lx * C + lz * S; car.vy = -lx * S + lz * C; car.r = -ry; v.set(rx, ry, rz).applyQuaternion(inv.copy(q).invert()); car.wr = v.x; car.wp = v.z; for (const w of car.wheels) { w.w *= 1 - dt; w.spin += w.w * dt; w.up = -.05; w.N = 0; }
      const ox = car.x, oz = car.z, ov = car.vx + car.vy; car.walls(sd); if (car.x !== ox || car.z !== oz || car.vx + car.vy !== ov) { const k = Math.cos(car.h), n = Math.sin(car.h); wx = car.vx * k - car.vy * n; wz = car.vx * n + car.vy * k; push(); }
      const up = v.set(0, 1, 0).applyQuaternion(q).y; car.air = car.y - NR.world.height(car.x, car.z) > .4; car.up = up;
      if (up > .95 && car.y - NR.world.height(car.x, car.z) < .14 && Math.abs(car.wr) + Math.abs(car.wp) < 1.6) { car.tumble = false; car.still = 0; } else car.still = Math.hypot(lx, ly, lz) < .8 ? (car.still || 0) + dt : 0;
    },
    draw() { // moved things only
      for (const o of loose) { const a = o.b.IsActive(); if (!a && !o.was) continue; o.was = a; o.moved = true; const p = o.b.GetPosition(), r = o.b.GetRotation(); m.compose(v.set(p.GetX(), p.GetY(), p.GetZ()), q.set(r.GetX(), r.GetY(), r.GetZ(), r.GetW()), o.t.s); o.im.setMatrixAt(o.i, m); o.im.instanceMatrix.needsUpdate = true; }
    },
    get count() { return loose.length; }, get active() { return loose.filter(o => o.b.IsActive()).length; }, get moved() { return loose.filter(o => o.moved).length; }
  };

  // Barrels, crates and milk churns at the edge of the road, a little too close to the fast line
  let geo; NR.clutter = (group, st, W) => {
    const lathe = (p, n = 16) => new THREE.LatheGeometry(p.map(a => new THREE.Vector2(...a)), n), hoop = (y, r) => [new THREE.TorusGeometry(r, .012, 5, 20).rotateX(Math.PI / 2).translate(0, y, 0)];
    geo = geo || { crate: NR.merge([[new THREE.BoxGeometry(.60, .42, .46)], ...[-1, 1].flatMap(k => [-1, 1].map(n => [new THREE.BoxGeometry(.64, .07, .03).translate(0, k * .15, n * .235)])), ...[-1, 1].flatMap(k => [-1, 1].map(n => [new THREE.BoxGeometry(.05, .44, .03).translate(k * .28, 0, n * .245)]))]), barrel: lathe([[0, -.40], [.24, -.40], [.265, -.36], [.305, -.14], [.31, 0], [.305, .14], [.265, .36], [.25, .40], [.24, .37], [0, .37]], 20), hoops: NR.merge([hoop(-.33, .272), hoop(-.15, .305), hoop(.15, .305), hoop(.33, .272)]), churn: lathe([[0, -.31], [.16, -.31], [.17, -.29], [.17, .08], [.155, .14], [.105, .21], [.10, .27], [.125, .28], [.125, .31], [0, .32]], 20) };
    const S = { crate: { shape: ['box', .31, .21, .24], mass: 14, y: .21, at: [] }, barrel: { shape: ['drum', .30, .40], mass: 26, y: .40, at: [] }, churn: { shape: ['drum', .165, .31], mass: 11, y: .31, at: [] } }, r = U.rng(st.line.length * 7 + 5), Y = new THREE.Vector3(0, 1, 0);
    for (let s = st.start + 45; s < st.finish - 25; s += 24 + r() * 34) { const p = st.at(s), k = r() < .5 ? -1 : 1, nx = -Math.sin(p.h) * k, nz = Math.cos(p.h) * k; let u = 0; while (u < 9 && st.sd(p.x + nx * u, p.z + nz * u) > .42) u += .1; if (u < 2.7 || u >= 9 || W.surface(p.x, p.z) === W.SURFACE.plank) continue;
      const kind = ['crate', 'barrel', 'churn'][r() * 3 | 0], o = S[kind], n = 1 + (r() * 3.4 | 0); for (let i = 0; i < n; i++) { const top = kind === 'crate' && i === 2, a = top ? .35 : (i - (n - 1) / 2) * .72, x = p.x + nx * u + Math.cos(p.h) * a, z = p.z + nz * u + Math.sin(p.h) * a, y = W.height(x, z) + o.y + (top ? .43 : 0) + .005; if (st.sd(x, z) < .3) continue; o.at.push({ p: new THREE.Vector3(x, y, z), q: new THREE.Quaternion().setFromAxisAngle(Y, -p.h + (kind === 'crate' ? (r() - .5) * .5 : r() * 6)), s: new THREE.Vector3(1, 1, 1) }); } }
    const wood = new THREE.MeshStandardNodeMaterial({ ...NR.tex.set('wood'), color: 0xa58a66, roughness: 1, envMapIntensity: .8 }), oak = new THREE.MeshStandardNodeMaterial({ ...NR.tex.set('wood'), color: 0x7a5c3e, roughness: .9, envMapIntensity: .8 }), iron = new THREE.MeshStandardNodeMaterial({ color: 0x34302c, roughness: .55, metalness: .7 }), tin = new THREE.MeshStandardNodeMaterial({ color: 0x9a9c98, roughness: .42, metalness: .85 }), m4 = new THREE.Matrix4(), out = [];
    const mesh = (g, mat, o) => { if (!o.at.length) return; const im = new THREE.InstancedMesh(g, mat, o.at.length); o.at.forEach((t, i) => im.setMatrixAt(i, m4.compose(t.p, t.q, t.s))); im.castShadow = im.receiveShadow = im.userData.moves = true; group.add(im); return im; }, add = (g, mat, o) => { const im = mesh(g, mat, o); if (im) { im.userData.loose = o; out.push(im); } return im; };
    add(geo.crate, wood, S.crate); const b = add(geo.barrel, oak, S.barrel), h = mesh(geo.hoops, iron, S.barrel); if (b) h.instanceMatrix = b.instanceMatrix, h.frustumCulled = h.castShadow = false; add(geo.churn, tin, S.churn); return out;
  };
})();
