// 1930s rear-wheel-drive saloon: a two-axle slip model, tuned for simcade handling.
(function () {
  const U = NR.U, g = 9.81;
  const P = { m: 1180, a: 1.28, b: 1.32, Iz: 1750, hcg: .62, power: 74000, maxDrive: 6900, brake: 9800, cda: .62, roll: 210 };
  const GEARS = [0, 11, 21, 40]; // upper speed of each gear, m/s
  const PTS = [[2.05, .78], [2.05, -.78], [-2.0, .8], [-2.0, -.8], [0, .84], [0, -.84]];
  class Car {
    constructor() { this.reset(0, 0, 0); }
    reset(x, z, h) { Object.assign(this, { x, z, h, vx: 0, vy: 0, r: 0, y: NR.world.height ? 0 : 0, vz: 0, steer: 0, ax: 0, ay: 0, air: false, pitch: 0, roll: 0, gear: 1, rpm: .2, slip: 0, hit: 0, thr: 0, spin: 0, grav: false }); if (NR.world.bounds) this.y = NR.world.height(x, z); }
    get speed() { return Math.hypot(this.vx, this.vy); }
    step(dt, inp, sd) {
      const W = NR.world, c = Math.cos(this.h), s = Math.sin(this.h);
      const gx = (W.height(this.x + c * 1.3, this.z + s * 1.3) - W.height(this.x - c * 1.3, this.z - s * 1.3)) / 2.6;
      const gy = (W.height(this.x - s * .7, this.z + c * .7) - W.height(this.x + s * .7, this.z - c * .7)) / 1.4;
      const mu = this.grav ? .66 : .82, av = Math.abs(this.vx);
      // Steering: slower and narrower at speed, with a little help catching slides
      const beta = av > 4 && this.vx > 0 ? Math.atan2(this.vy, av) : 0, lim = U.lerp(.62, .16, U.smooth(3, 34, av));
      const want = U.clamp(inp.steer * lim + beta * .55, -.68, .68), rate = (inp.steer ? 2.6 : 3.6) * dt;
      this.steer += U.clamp(want - this.steer, -rate, rate);
      this.thr += U.clamp(inp.gas - this.thr, -6 * dt, 4 * dt);
      const L = P.a + P.b, wt = U.clamp(P.m * this.ax * P.hcg / L, -3200, 3200);
      const Nf = this.air ? 0 : P.m * g * P.b / L - wt, Nr = this.air ? 0 : P.m * g * P.a / L + wt;
      // Longitudinal demand
      let fr = 0, ff = 0; const sgn = Math.sign(this.vx) || 1;
      if (inp.gas > 0) fr += this.thr * Math.min(P.maxDrive * (this.vx < 0 ? 1 : 1), P.power / Math.max(3, av)) ;
      if (inp.brake > 0) { if (this.vx > .6) { ff -= inp.brake * P.brake * .6; fr -= inp.brake * P.brake * .4; } else if (inp.gas <= 0) fr -= inp.brake * (this.vx > -7 ? 3600 : 0); }
      if (!inp.gas && !inp.brake && av > .3) fr -= sgn * 420;
      const hb = inp.hand && av > .5; if (hb) fr = -sgn * mu * Nr * .75;
      const capR = mu * Nr, capF = mu * Nf; let wheelspin = 0;
      if (Math.abs(fr) > capR) { wheelspin = Math.abs(fr) - capR; fr = Math.sign(fr) * capR * .97; } ff = U.clamp(ff, -capF * .93, capF * .93);
      // Lateral slip
      const den = Math.max(av, 2.5), sf = Math.atan2(this.vy + P.a * this.r, den) - this.steer * sgn, sr = Math.atan2(this.vy - P.b * this.r, den);
      const curve = (q, B) => Math.sin(1.45 * Math.atan(B * q));
      let yf = -curve(sf, 8.5) * capF * Math.sqrt(Math.max(.12, 1 - (ff / (capF || 1)) ** 2));
      let yr = -curve(sr, 10) * capR * 1.04 * Math.sqrt(Math.max(.2, 1 - (.85 * fr / (capR || 1)) ** 2)); if (hb) yr *= .5;
      const cs = Math.cos(this.steer), ss = Math.sin(this.steer), sl = this.air ? 0 : 1;
      const drag = P.cda * this.vx * av + (av > .2 ? sgn * P.roll * sl : 0);
      const Fx = fr + ff * cs - yf * ss - drag - P.m * g * gx * sl * .9, Fy = yf * cs + ff * ss + yr - P.m * g * gy * sl * .55;
      const ax = Fx / P.m, ay = Fy / P.m; this.ax += (ax - this.ax) * Math.min(1, dt * 9); this.ay += (ay - this.ay) * Math.min(1, dt * 9);
      this.vx += (ax + this.vy * this.r) * dt; this.vy += (ay - this.vx * this.r) * dt;
      this.r += (P.a * (yf * cs + ff * ss) - P.b * yr) / P.Iz * dt; this.r *= 1 - .55 * dt;
      if (av < 3.2 && !this.air) { const k = Math.min(1, dt * 14) * (1 - av / 3.2); this.r += (this.vx * Math.tan(this.steer) / L - this.r) * k; this.vy += (-this.vy) * k; }
      if (av < .35 && !inp.gas && !inp.brake) { this.vx *= .9; this.vy *= .9; this.r *= .9; }
      this.h += this.r * dt; this.x += (this.vx * c - this.vy * s) * dt; this.z += (this.vx * s + this.vy * c) * dt;
      // Vertical: leave the ground over sharp crests
      const gr = W.height(this.x, this.z), vzG = (gr - (this.gl ?? gr)) / dt; this.gl = gr;
      if (this.air) { this.vz -= g * dt; this.y += this.vz * dt; if (this.y <= gr) { this.landed = Math.min(1, -this.vz / 5); this.y = gr; this.air = false; this.vz = vzG; } }
      else if (this.vz - g * dt > vzG + .55 && av > 9 && Math.abs(vzG) < 8) { this.air = true; this.vz = Math.min(this.vz, 4); this.y += this.vz * dt; }
      else { this.vz += (U.clamp(vzG, -8, 8) - this.vz) * Math.min(1, dt * 25); this.y = gr; }
      // Walls
      const C = Math.cos(this.h), Q = Math.sin(this.h);
      if (sd) for (const p of PTS) {
        const rx = p[0] * C - p[1] * Q, rz = p[0] * Q + p[1] * C, X = this.x + rx, Z = this.z + rz, d = sd(X, Z); if (d >= 0) continue;
        let nx = sd(X + .15, Z) - sd(X - .15, Z), nz = sd(X, Z + .15) - sd(X, Z - .15); const l = Math.hypot(nx, nz); if (l < 1e-6) continue; nx /= l; nz /= l;
        this.x += nx * -d * .8; this.z += nz * -d * .8;
        let wx = this.vx * C - this.vy * Q, wz = this.vx * Q + this.vy * C; const vX = wx - this.r * rz, vZ = wz + this.r * rx, vn = vX * nx + vZ * nz; if (vn >= 0) continue;
        const cr = rx * nz - rz * nx, j = -1.22 * vn / (1 / P.m + cr * cr / P.Iz), tx = -nz, tz = nx, vt = vX * tx + vZ * tz, ct = rx * tz - rz * tx, jt = U.clamp(-vt / (1 / P.m + ct * ct / P.Iz), -.22 * j, .22 * j);
        wx += (nx * j + tx * jt) / P.m; wz += (nz * j + tz * jt) / P.m; this.r += (cr * j + ct * jt) / P.Iz; this.r = U.clamp(this.r, -3.5, 3.5);
        this.vx = wx * C + wz * Q; this.vy = -wx * Q + wz * C; this.hit = Math.max(this.hit, Math.min(1, -vn / 9)); this.impact = Math.max(this.impact || 0, -vn);
      }
      // Gearbox and engine note
      if (av > GEARS[this.gear] * .96 && this.gear < 3) this.gear++; else if (this.gear > 1 && av < GEARS[this.gear - 1] * .7) this.gear--;
      const tr = U.clamp(.18 + .82 * av / GEARS[this.gear] + (wheelspin > 0 ? .15 : 0), .18, 1.05); this.rpm += (tr - this.rpm) * Math.min(1, dt * 9);
      this.slip = this.air ? 0 : U.clamp((Math.abs(sr) - .1) * 3 * Math.min(1, av / 6) + (hb ? .5 : 0) + (wheelspin > 0 && av < 9 ? .3 : 0), 0, 1);
      this.pitch += ((this.air ? Math.atan(this.vz / Math.max(8, av)) * .5 : Math.atan(gx)) + U.clamp(this.ax * .008, -.06, .05) - this.pitch) * Math.min(1, dt * 11);
      this.roll += (Math.atan(gy) + U.clamp(-this.ay * .011, -.09, .09) - this.roll) * Math.min(1, dt * 9); // body leans out of the corner
      this.spin += this.vx * dt / .36; this.hit *= 1 - 3 * dt;
    }
  }
  NR.Car = Car;

  // ---------- model (forward = +x) ----------
  NR.carModel = (ghost) => {
    const G = new THREE.Group(), body = new THREE.Group(); G.add(body);
    const mk = (c, o = {}) => ghost ? new THREE.MeshBasicMaterial({ color: 0xf3e6c4, transparent: true, opacity: .22, depthWrite: false }) : new THREE.MeshPhongMaterial({ color: c, shininess: 70, specular: 0x665544, ...o });
    const paint = mk(0x9c2a22, { emissive: 0x240605 }), black = mk(0x17150f), chrome = mk(0xcfc7b2, { shininess: 120, specular: 0xffffff }), glass = mk(0x27302f, { shininess: 140, specular: 0xaaaaaa }), tyre = mk(0x1b1a18, { shininess: 5 }), cream = mk(0xe6d6ab);
    const add = (geo, m, x, y, z, p = body) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = !ghost; p.add(q); return q; };
    const ext = (pts, w, bev = .07) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 4 ? s.quadraticCurveTo(...p) : s.lineTo(...p); const e = new THREE.ExtrudeGeometry(s, { depth: w - bev * 2, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 10 }); e.translate(0, 0, -w / 2 + bev); return e; };
    add(ext([[-1.75, .5], [1.55, .5], [1.6, 1.02], [.55, 1.12], [-1.55, 1.12], [-1.95, 1.0, -1.92, .5]], 1.12), paint, 0, 0, 0); // tub
    add(ext([[-1.72, 1.08], [.52, 1.08], [.3, 1.6], [.18, 1.72, -.1, 1.73], [-1.0, 1.72], [-1.6, 1.66, -1.72, 1.08]], 1.2, .1), paint, 0, 0, 0); // cabin
    add(ext([[.55, .62], [1.62, .62], [1.62, 1.04], [1.5, 1.12, 1.3, 1.13], [.55, 1.16]], .78, .1), paint, .02, 0, 0); // bonnet
    const wn = (x, w) => { for (const s of [-1, 1]) add(new THREE.BoxGeometry(w, .32, .02), glass, x, 1.4, s * .607); }; wn(-.12, .52); wn(-.78, .58);
    const ws = add(new THREE.BoxGeometry(.03, .38, .96), glass, .47, 1.37, 0); ws.rotation.z = .4; const rw = add(new THREE.BoxGeometry(.03, .24, .6), glass, -1.72, 1.4, 0); rw.rotation.z = -.2;
    add(new THREE.BoxGeometry(.08, .56, .52), chrome, 1.7, .86, 0); add(new THREE.BoxGeometry(.09, .46, .4), black, 1.71, .85, 0); for (let i = -3; i <= 3; i++) add(new THREE.BoxGeometry(.1, .46, .012), chrome, 1.715, .85, i * .055);
    for (const s of [-1, 1]) {
      const L = add(new THREE.SphereGeometry(.15, 14, 10), chrome, 1.56, .95, s * .52); L.scale.x = .8; add(new THREE.CircleGeometry(.125, 16).rotateY(Math.PI / 2), ghost ? cream : new THREE.MeshBasicMaterial({ color: 0xfff0c0 }), 1.69, .95, s * .52);
      const arc = (x, a0, a1) => { const sh = new THREE.Shape(); sh.absarc(0, 0, .54, a0, a1, false); sh.absarc(0, 0, .43, a1, a0, true); const e = new THREE.ExtrudeGeometry(sh, { depth: .28, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 14 }); add(e, black, x, .37, s * .7 - .14); };
      arc(1.28, .15, 2.75); arc(-1.32, .3, 2.95); add(new THREE.BoxGeometry(1.75, .05, .26), black, -.03, .4, s * .72);
      const n = document.createElement('canvas'); n.width = n.height = 128; const c = n.getContext('2d'); c.fillStyle = '#efe3c0'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.fillStyle = '#17150f'; c.font = 'bold 84px Georgia'; c.textAlign = 'center'; c.fillText('29', 64, 94); const t = new THREE.CanvasTexture(n); t.colorSpace = THREE.SRGBColorSpace;
      if (!ghost) add(new THREE.CircleGeometry(.24, 24).rotateY(s > 0 ? 0 : Math.PI), new THREE.MeshLambertMaterial({ map: t }), -.45, .86, s * .572);
      if (!ghost) add(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xb8180c }), -1.88, .78, s * .5);
    }
    add(new THREE.CylinderGeometry(.33, .33, .17, 20).rotateZ(Math.PI / 2), tyre, -1.98, .92, 0); add(new THREE.CylinderGeometry(.2, .2, .19, 16).rotateZ(Math.PI / 2), cream, -1.98, .92, 0);
    for (const x of [1.92, -2.16]) add(new THREE.BoxGeometry(.06, .1, 1.5), chrome, x, .48, 0);
    const wheels = []; for (const [x, z] of [[1.28, .7], [1.28, -.7], [-1.32, .7], [-1.32, -.7]]) { const piv = new THREE.Group(), w = new THREE.Group(); piv.position.set(x, .36, z); piv.add(w); G.add(piv); add(new THREE.CylinderGeometry(.36, .36, .16, 22).rotateX(Math.PI / 2), tyre, 0, 0, 0, w); add(new THREE.CylinderGeometry(.24, .24, .175, 18).rotateX(Math.PI / 2), cream, 0, 0, 0, w); for (let i = 0; i < 5; i++) { const b = add(new THREE.BoxGeometry(.42, .035, .185), black, 0, 0, 0, w); b.rotation.z = i * Math.PI / 5; } add(new THREE.CylinderGeometry(.075, .075, .2, 12).rotateX(Math.PI / 2), chrome, 0, 0, 0, w); wheels.push([piv, w]); }
    G.userData = { body, wheels }; return G;
  };
  NR.poseCar = (G, o) => { // o: x y z h pitch roll steer spin
    G.position.set(o.x, o.y, o.z); G.rotation.set(o.roll || 0, -o.h, o.pitch || 0, 'YZX');
    const u = G.userData; u.wheels.forEach(([p, w], i) => { if (i < 2) p.rotation.y = -(o.steer || 0); w.rotation.z = -(o.spin || 0); });
  };
})();
