// The racing roadster: long bonnet, open cockpit with the crew in it, swept wings with the headlamps let in beside the bonnet.
// Late 1930s in general, no maker's marks. Forward = +x, up = +y, right = +z.
(function () {
  const U = NR.U, { V, skin, grid, tube, wing, dirty, roundel, plate, cut } = NR.carKit, NOSE = 1.66, TAIL = -2.04;
  const S = skin([TAIL, -1.96, -1.72, -1.30, -.90, -.50, -.05, .20, .60, 1.0, 1.4, NOSE], {
    yt: [.60, .72, .86, .98, 1.035, 1.02, 1.0, .995, .97, .94, .90, .86], yr: [.55, .66, .79, .90, .95, .90, .90, .93, .90, .87, .83, .80],
    hr: [.10, .25, .38, .47, .52, .54, .54, .50, .42, .35, .28, .235], yb: [.50, .56, .63, .69, .71, .71, .71, .71, .70, .69, .68, .67],
    hb: [.15, .36, .51, .60, .64, .65, .64, .60, .51, .42, .33, .265], ys: [.44, .41, .37, .33, .32, .32, .32, .32, .34, .37, .42, .48], hs: [.12, .32, .45, .53, .58, .60, .60, .56, .48, .38, .29, .23] }, TAIL, NOSE);
  const path = (f, r, off, n = 24) => tube(Array.from({ length: n + 1 }, (_, i) => { const q = f(i / n); return S(q[0], q[1], off); }), r, n * 2);
  const C0 = -.86, C1 = .13, hole = (x) => { const u = (x - (C0 + C1) / 2) / ((C1 - C0) / 2); return .47 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 5)), .4); }; // the cockpit: open between -hole and +hole

  NR.roadster = (ghost) => {
    NR.carKit.detail(ghost ? .36 : 1); const G = new THREE.Group(), body = new THREE.Group(); G.add(body); const gm = ghost && new THREE.MeshBasicMaterial({ color: 0xf3e6c4, transparent: true, opacity: .16, depthWrite: false });
    const own = (m) => { m.wx = { snow: 0, soak: .6 }; return m; }, P = (o) => gm || own(new THREE.MeshPhysicalNodeMaterial(o)), M = (o) => gm || own(new THREE.MeshStandardNodeMaterial(o)), mud = (m, k) => gm || dirty(m, k), two = { side: THREE.DoubleSide };
    const paint = mud(P({ color: 0x0d3566, roughness: .36, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.1, ...two })), chrome = mud(M({ color: 0xd2d2cf, roughness: .16, metalness: 1, envMapIntensity: 1.15 }), .5), rubber = mud(M({ color: 0x121213, roughness: .82 }), .75), rim = mud(M({ color: 0xa9abad, roughness: .34, metalness: .85 }), .7), dark = M({ color: 0x0a0908, roughness: .95, ...two }), seam = M({ color: 0x050404, roughness: .9 }), hide = M({ color: 0x5a2f16, roughness: .62 });
    const add = (g, m, p = body, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = !ghost; p.add(q); return q; }, at = (g, x, y, z) => [g, new THREE.Matrix4().makeTranslation(x, y, z)];
    const shell = (x0, x1, nu) => grid(nu, 64, (u, v) => S(U.lerp(x0, x1, u), v * 2 - 1));

    // Body: tail, sides of the cockpit, bonnet
    add(shell(TAIL, C0, 60), paint); add(shell(C1, NOSE, 60), paint);
    for (const s of [-1, 1]) add(grid(60, 24, (u, v) => { const x = (C0 + C1) / 2 - Math.cos(u * Math.PI) * (C1 - C0) / 2; return S(x, s * U.lerp(hole(x), 1, v)); }), paint);
    { const e = Array.from({ length: 41 }, (_, i) => S(TAIL, i / 20 - 1)), c = V(TAIL - .015, .53, 0); add(grid(1, 40, (r, v) => r ? e[Math.round(v * 40)] : c), paint); }
    { const edge = []; for (let i = 0; i < 80; i++) { const w = i / 80 * 2 * Math.PI, x = (C0 + C1) / 2 + Math.cos(w) * (C1 - C0) / 2 * .999; edge.push(S(x, Math.sign(Math.sin(w)) * hole(x), .004)); } add(tube(edge, .015, 160, true, 8), hide); } // padded edge
    add(new THREE.BoxGeometry(3.2, .08, .74), dark, body, -.15, .34, 0); add(new THREE.BoxGeometry(1.05, .03, 1.08), dark, body, -.37, .40, 0); add(new THREE.BoxGeometry(.02, .50, .98), dark, body, -.86, .64, 0); add(new THREE.BoxGeometry(.02, .48, .92), dark, body, .16, .62, 0);

    // Wings, swept back into the sills
    const front = wing([[1.80, .40], [1.755, .59], [1.56, .755], [1.24, .80], [.94, .74], [.66, .585], [.42, .42], [.24, .345]], [1.22, .33], .600, .160, .19), rear = wing([[-.46, .345], [-.60, .50], [-.82, .69], [-1.17, .785], [-1.52, .735], [-1.80, .57], [-1.97, .39]], [-1.18, .33], .615, .165, .24);
    for (const s of [-1, 1]) {
      add(front(s), paint); add(rear(s), paint); add(new THREE.CapsuleGeometry(.045, .78, 4, 12).rotateZ(Math.PI / 2).scale(1, .9, 2.1), paint, body, -.10, .355, s * .63);
      // Headlamp in a long pod between wing and bonnet
      const L = new THREE.Group(); L.position.set(1.50, .70, s * .395); body.add(L); add(new THREE.LatheGeometry([[0, -.62], [.035, -.56], [.075, -.42], [.105, -.24], [.12, -.08], [.122, .02]].map(p => new THREE.Vector2(...p)), cut(28)).rotateZ(-Math.PI / 2), paint, L); add(new THREE.TorusGeometry(.120, .011, 8, 32).rotateY(Math.PI / 2), chrome, L, .02, 0, 0);
      if (!ghost) {
        const lens = add(new THREE.SphereGeometry(.17, 28, 10, 0, 6.3, 0, .76).rotateZ(-Math.PI / 2), new THREE.MeshPhysicalNodeMaterial({ color: 0xcfd3cc, roughness: .12, clearcoat: 1, clearcoatRoughness: .03, emissive: 0xffd9a0, emissiveIntensity: .25 }), L, -.105, 0, 0); NR.wx.follow(G, (c) => { lens.material.emissiveIntensity = c.lamp ? 7 : c.rain || c.id === 'mist' ? 1.5 : .25; });
        for (const a of [0, Math.PI / 2]) add(new THREE.CylinderGeometry(.0035, .0035, .235, 6).rotateX(a), seam, L, .062, 0, 0); // tape across the glass
        const t = add(new THREE.SphereGeometry(.032, 16, 10), new THREE.MeshStandardNodeMaterial({ color: 0x5a0604, emissive: 0xff1a08, emissiveIntensity: .5, roughness: .18 }), body, -1.90, .53, s * .60); t.scale.x = .7; add(new THREE.CylinderGeometry(.037, .04, .05, 18).rotateZ(Math.PI / 2), chrome, body, -1.875, .53, s * .60); (G.userData.brake = G.userData.brake || []).push(t.material);
        // louvres, bonnet and door seams, door handle, leather straps
        const slit = [], lip = []; for (let i = 0; i < 16; i++) { const x = .42 + i * .046, p = S(x, s * .69, .002), q = S(x - .010, s * .69, .006); slit.push(at(new THREE.BoxGeometry(.013, .115, .012), p.x, p.y, p.z)); lip.push(at(new THREE.CylinderGeometry(.006, .006, .118, 5), q.x, q.y, q.z)); } add(NR.merge(slit), dark); add(NR.merge(lip), paint);
        add(path((t) => [U.lerp(.27, 1.60, t), s * .84], .0035, 0, 30), seam); add(path((t) => [.27, s * U.lerp(0, .84, t)], .0035, 0, 26), seam); add(path((t) => [U.lerp(-.02, .04, t), s * U.lerp(.50, .93, t)], .004, -.001, 20), seam); add(path((t) => [U.lerp(-.62, -.58, t), s * U.lerp(.50, .93, t)], .004, -.001, 20), seam); add(path((t) => [U.lerp(-.58, .04, t), s * .93], .0035, 0, 14), seam);
        for (const x of [.52, 1.12]) { add(grid(2, 26, (u, v) => S(x + (u - .5) * .034, s * U.lerp(0, .83, v), .007)), hide); const p = S(x, s * .72, .012); add(new THREE.BoxGeometry(.05, .034, .008), chrome, body, p.x, p.y, p.z); }
      }
    }
    if (!ghost) { add(path((t) => [U.lerp(.28, NOSE, t), 0], .005, .002, 40), chrome); { const p = S(-1.42, .10, .01); add(new THREE.CylinderGeometry(.055, .06, .035, 24).rotateZ(.32), chrome, body, p.x, p.y, p.z); } } // hinge of the bonnet, filler cap

    // One upright oval grille, leaning back a little
    { const g = new THREE.Group(); g.position.set(NOSE - .005, .665, 0); g.rotation.z = .12; body.add(g); const oval = (k) => { const q = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const w = i / 40 * 2 * Math.PI, c = Math.cos(w), s = Math.sin(w), x = .245 * k * Math.sign(c) * Math.pow(Math.abs(c), .8) * (1 + .12 * s), y = .215 * k * Math.sign(s) * Math.pow(Math.abs(s), .8); i ? q.lineTo(x, y) : q.moveTo(x, y); } return q; };
      const o = oval(1); o.holes.push(new THREE.Path(oval(.87).getPoints())); add(new THREE.ExtrudeGeometry(o, { depth: .05, bevelSize: .010, bevelThickness: .012, bevelSegments: 4 }).rotateY(Math.PI / 2), chrome, g, -.02, 0, 0); add(new THREE.ShapeGeometry(oval(.92)).rotateY(Math.PI / 2), dark, g, .006, 0, 0);
      if (!ghost) { const bars = []; for (let i = -10; i <= 10; i++) { const z = i * .0195, h = .37 * Math.pow(Math.max(.05, 1 - Math.pow(Math.abs(z) / .225, 2.5)), .4); bars.push(at(new THREE.CylinderGeometry(.0036, .0036, h, 6), .022, 0, z)); } add(NR.merge(bars), chrome, g); add(new THREE.BoxGeometry(.012, .38, .016), paint, g, .026, 0, 0); } }

    // Low folding screen in two panes, the crew, the wheel
    if (!ghost) {
      const glass = own(new THREE.MeshPhysicalNodeMaterial({ color: 0x9fb0ae, roughness: .03, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .20, depthWrite: false, ...two }));
      for (const s of [-1, 1]) { const q = (u, v) => { const z = s * U.lerp(.02, .49, u), b = S(.20 - u * .07, s * U.lerp(.02, .47, u), .004); return V(b.x - v * .085, U.lerp(b.y, 1.205 - u * u * .035, v), z * (1 - .06 * v)); }; const pane = add(grid(10, 6, q), glass); pane.castShadow = false; pane.renderOrder = 3; const e = []; for (let i = 0; i < 12; i++) e.push(q(i / 12, 0)); for (let i = 0; i < 6; i++) e.push(q(1, i / 6)); for (let i = 0; i < 12; i++) e.push(q(1 - i / 12, 1)); for (let i = 0; i < 6; i++) e.push(q(0, 1 - i / 6)); add(tube(e, .0075, 110, true), chrome); }
      const pad = (l, h, w) => new THREE.CapsuleGeometry(l / 2, h, 4, 12).scale(1, 1, w / l), skn = M({ color: 0xb98a68, roughness: .7 }), cap = M({ color: 0x2b1a0d, roughness: .55 }), coat = [M({ color: 0xc9c2ad, roughness: .95 }), M({ color: 0x3a3f36, roughness: .95 })];
      for (const s of [-1, 1]) { const z = s * .255, c = coat[s > 0 ? 1 : 0]; add(pad(.13, .34, .43).rotateZ(.22), hide, body, -.70, .74, z); add(pad(.14, .30, .43).rotateZ(Math.PI / 2 + .1), hide, body, -.47, .49, z);
        add(new THREE.CapsuleGeometry(.12, .27, 6, 14).scale(1, 1, 1.5).rotateZ(.16), c, body, -.56, .80, z); add(new THREE.CylinderGeometry(.05, .055, .10, 12), skn, body, -.525, 1.045, z); add(new THREE.SphereGeometry(.084, 18, 14).scale(1, 1.2, .88), skn, body, -.51, 1.150, z); add(new THREE.SphereGeometry(.093, 18, 12, 0, 6.3, 0, 1.75).scale(1.02, 1.14, .94).rotateZ(.35), cap, body, -.52, 1.165, z);
        add(new THREE.TorusGeometry(.088, .009, 6, 24).scale(1, .93, 1).rotateX(Math.PI / 2).rotateZ(.08), cap, body, -.513, 1.172, z); for (const k of [-1, 1]) add(new THREE.SphereGeometry(.027, 12, 8).scale(.55, .9, 1), chrome, body, -.432, 1.172, z + k * .034); // goggles
        for (const k of [-1, 1]) add(tube(s < 0 ? [V(-.55, .97, z + k * .165), V(-.40, .84, z + k * .20), V(-.20, .92, z + k * .15)] : [V(-.55, .97, z + k * .165), V(-.42, .80, z + k * .17), V(-.28, .82, z + k * .05)], .036, 10), c); }
      add(new THREE.BoxGeometry(.012, .14, .20).rotateZ(-.9), M({ color: 0xcfc6ac, roughness: .9 }), body, -.25, .86, .255); // the co-driver's notes
      { const h = new THREE.Group(); h.position.set(-.18, .90, -.255); h.rotation.z = -.38; body.add(h); add(new THREE.TorusGeometry(.19, .012, 8, 36).rotateY(Math.PI / 2), seam, h); for (const a of [0, 2.09, 4.19]) add(new THREE.CylinderGeometry(.006, .006, .18, 6).translate(0, .09, 0).rotateX(a), chrome, h); add(tube([V(0, 0, 0), V(.32, -.03, 0)], .014, 4), dark, h); }
      add(new THREE.BoxGeometry(.03, .13, .90), rim, body, .085, .87, 0); for (const z of [-.36, -.20, -.02, .10]) add(new THREE.CylinderGeometry(z < -.1 ? .052 : .034, z < -.1 ? .052 : .034, .02, 20).rotateZ(Math.PI / 2), seam, body, .068, .87, z);
      add(new THREE.SphereGeometry(.05, 16, 10).scale(.4, .8, 1.1), chrome, body, .10, 1.09, -.60); add(tube([S(.12, -.56, 0), V(.105, 1.03, -.58), V(.10, 1.07, -.60)], .006, 8), chrome);
      // Exhaust along the left side, roundels, plates, lifting handles at the tail
      add(tube([V(.55, .50, -.50), V(.40, .335, -.70), V(.0, .30, -.735), V(-.70, .30, -.735)], .030, 40, false, 12), rim); add(new THREE.CylinderGeometry(.026, .026, .02, 14).rotateZ(Math.PI / 2), dark, body, -.705, .30, -.735);
      const nm = new THREE.MeshStandardNodeMaterial({ map: roundel('7'), transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }); for (const s of [-1, 1]) add(grid(14, 14, (u, v) => { const x = -.29 + (u - .5) * .42 * s, y = .655 + (v - .5) * .42; let lo = .47, hi = 1; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; S(x, m).y > y ? lo = m : hi = m; } return S(x, lo * s, .005); }, true), nm);
      const pm = dirty(new THREE.MeshStandardNodeMaterial({ map: plate('7'), roughness: .5 }), .5); add(new THREE.PlaneGeometry(.40, .10).rotateY(Math.PI / 2), pm, body, 1.76, .37, 0); add(new THREE.BoxGeometry(.012, .11, .41), dark, body, 1.752, .37, 0); add(new THREE.PlaneGeometry(.40, .10).rotateY(-Math.PI / 2), pm, body, -2.085, .40, 0); add(new THREE.BoxGeometry(.012, .11, .41), dark, body, -2.077, .40, 0);
      for (const s of [-1, 1]) { add(tube([V(1.40, .42, s * .22), V(1.75, .40, s * .20)], .014, 6), dark); add(tube([V(-1.80, .42, s * .2), V(-2.08, .40, s * .17)], .012, 6), dark); }
    }

    // Wheels: narrow racing tyre, pierced light-metal disc, single winged nut
    const lat = (p, n = 44) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), cut(n)).rotateX(Math.PI / 2), tyre = lat([[.212, -.050], [.226, -.062], [.262, -.072], [.296, -.070], [.318, -.060], [.3245, -.049], [.319, -.042], [.3275, -.039], [.329, -.021], [.323, -.019], [.323, -.012], [.330, -.010], [.330, .010], [.323, .012], [.323, .019], [.329, .021], [.3275, .039], [.319, .042], [.3245, .049], [.318, .060], [.296, .070], [.262, .072], [.226, .062], [.212, .050]], 56);
    const disc = lat([[.216, .054], [.220, .061], [.212, .063], [.203, .046], [.188, .026], [.165, .024], [.120, .040], [.070, .050], [0, .052]], 48), back = lat([[.21, -.045], [.18, -.028], [0, -.028]], 28), drum = lat([[.145, -.07], [.15, -.02], [0, -.018]], 28);
    const wheel = (w, s) => { const q = new THREE.Group(); if (s < 0) q.rotation.y = Math.PI; w.add(q); add(tyre, rubber, q); add(disc, rim, q); add(new THREE.CylinderGeometry(.030, .040, .05, 16).rotateX(Math.PI / 2), chrome, q, 0, 0, .072);
      if (!ghost) { add(back, dark, q); add(drum, dark, q); const h = []; for (let i = 0; i < 16; i++) h.push([new THREE.CylinderGeometry(.0125, .0125, .006, 12).rotateX(Math.PI / 2), new THREE.Matrix4().makeRotationZ(i / 16 * 6.2832).multiply(new THREE.Matrix4().makeTranslation(.176, 0, .0255))]); add(NR.merge(h), dark, q); add(new THREE.BoxGeometry(.15, .024, .016), chrome, q, 0, 0, .088); } };
    const wheels = []; for (const [x, z] of NR.cars.list.racer.drive.wheels) { const piv = new THREE.Group(), w = new THREE.Group(); piv.position.set(x, .33, z); piv.add(w); G.add(piv); wheel(w, Math.sign(z)); wheels.push([piv, w]); }
    const big = (k) => k === paint || k === rubber || k === rim || k === dark || k === chrome || k === hide; for (const [, w] of wheels) NR.join(w, (k) => k === rubber || k === rim); NR.join(body, big);
    Object.assign(G.userData, { body, wheels, R: .33 }); return G;
  };
})();
