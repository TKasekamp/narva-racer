// Driving physics: a sprung body on four independent wheels, combined-slip tyres, a side-valve V8 with a three-speed box.
// The second car (js/cars.js) brings its own set of numbers; NR.useCar swaps them.
// Frame: x forward, z right, h = heading (clockwise from above). pitch + = nose up, roll + = right side down.
(function () {
  const U = NR.U, g = 9.81, RPM = 60 / (2 * Math.PI);
  const V8 = NR.V8 = {
    m: 1180, a: 1.28, b: 1.32, t: .70, hcg: .60, Iz: 2050, Ix: 420, Iy: 1650, // a, b: axle distances; t: half track
    R: .36, Iw: 1.15, Ie: .17, cda: .62, roll: .017,
    k: [29000, 27500], bump: 2100, reb: 3300, arb: [9000, 2500], // springs, dampers, anti-roll bars (front, rear)
    gears: [2.82, 1.60, 1.0], rev: 3.4, final: 4.1, shift: .30, idle: 620, red: 4500,
    brake: 2350, bias: .60, hand: 1900, C: 1.45, B: 1.885, load: .09, grip: 1, // C, B: tyre curve shape, peak at slip 1
    up: [2700, 4150], down: [1900, 3150], launch: 1500, drag: [14, .011], lsd: 90, // revs for changing up and down (light, full throttle), clutch slip at the start, engine braking
  };
  V8.wheels = [[V8.a, V8.t], [V8.a, -V8.t], [-V8.b, V8.t], [-V8.b, -V8.t]];
  V8.torque = [[0, 90], [600, 165], [1200, 216], [2000, 234], [2800, 226], [3600, 196], [4200, 160], [4600, 100], [5200, 0]]; // Nm at full throttle
  let P, TQ, PTS, N0; const torque = (r) => { for (let i = 1; i < TQ.length; i++) if (r < TQ[i][0]) return U.lerp(TQ[i - 1][1], TQ[i][1], (r - TQ[i - 1][0]) / (TQ[i][0] - TQ[i - 1][0])); return 0; };
  V8.points = [[2.02, .78], [2.02, -.78], [-2.1, .78], [-2.1, -.78], [0, .84], [0, -.84]]; // where walls are felt
  NR.useCar = (c) => { P = NR.CAR = c; NR.WHEELS = P.wheels; TQ = P.torque; PTS = P.points; N0 = P.m * g / 4; }; NR.useCar(V8);
  // Unevenness of the paving itself, below what the height map resolves
  const hs = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
  const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hs(i, j) * (1 - a) + hs(i + 1, j) * a) * (1 - b) + (hs(i, j + 1) * (1 - a) + hs(i + 1, j + 1) * a) * b - .5; };

  class Car {
    constructor() { this.reset(0, 0, 0); }
    reset(x, z, h) {
      Object.assign(this, { x, z, h, vx: 0, vy: 0, r: 0, y: 0, vyb: 0, steer: 0, ax: 0, ay: 0, az: 0, air: false, pitch: 0, roll: 0, wp: 0, wr: 0, gear: 1, rpm: P.idle, slip: 0, spinning: 0, locked: 0, hit: 0, impact: 0, landed: 0, thr: 0, spin: 0, cut: 0, shifted: 0, clutch: 0, jolt: 0, tick: 0, load: 0, surf: null, tumble: false, placed: true, still: 0, gPitch: 0, gRoll: 0 });
      this.wheels = NR.WHEELS.map(() => ({ w: 0, spin: 0, up: 0, c: 0, N: N0, s: 0, surf: null, lock: false }));
      if (NR.world.bounds) { const W = NR.world, c = Math.cos(h), s = Math.sin(h), H = (a, b) => W.height(x + a * c - b * s, z + a * s + b * c); this.y = W.height(x, z); this.pitch = Math.atan((H(1.3, 0) - H(-1.3, 0)) / 2.6); this.roll = -Math.atan((H(0, .7) - H(0, -.7)) / 1.4); this.surfaces(); }
    }
    get speed() { return Math.hypot(this.vx, this.vy); }
    surfaces() { const c = Math.cos(this.h), s = Math.sin(this.h); this.wheels.forEach((w, i) => { const [a, b] = NR.WHEELS[i]; w.surf = NR.world.surface(this.x + a * c - b * s, this.z + a * s + b * c); }); this.surf = this.wheels[2].surf; this.grav = this.surf.soft > .4; }

    step(dt, inp, sd) {
      const av = Math.abs(this.vx); if (this.tick++ % 6 === 0) this.surfaces();
      // A key is all or nothing, a driver is not: full steer means "front tyres at their peak", and with no key
      // the wheels point where the car is actually going, which is most of what counter-steering is.
      const sf0 = this.surf, ap = U.lerp(.135, .215, sf0.soft), lim = U.lerp(.62, .30, U.smooth(3, 22, av)), dirF = av > 2.5 && this.vx > 0 ? Math.atan2(this.vy + this.r * P.a, this.vx) : 0, bl = U.smooth(4, 9, av) * (this.vx > 0 ? 1 : 0);
      const want = U.clamp(U.lerp(inp.steer * lim, dirF * .9 + inp.steer * ap * 1.12, bl), -.64, .64), rate = (inp.steer ? 2.8 : 4) * dt;
      this.steer += U.clamp(want - this.steer, -rate, rate);
      const back = inp.brake > 0 && inp.gas <= 0 && this.vx < .6; const dw = P.fwd ? 0 : 2, rs = Math.max(this.wheels[dw].s, this.wheels[dw + 1].s), feather = inp.hand ? 1 : U.clamp(1.75 - rs * .55, .25, 1); this.thr += U.clamp((back ? inp.brake * .6 : inp.gas * feather) - this.thr, -7 * dt, 3.6 * dt); this.braking = back ? 0 : inp.brake;
      // Automatic changes on a manual box: power is cut while the lever moves
      if (this.cut > 0) this.cut -= dt; else if (back) this.gear = -1; else {
        if (this.gear < 0) { if (inp.gas > 0 || this.vx > -.1) this.gear = 1; } else {
          const r = av / P.R * P.final * RPM, up = r * P.gears[this.gear - 1], thr = U.lerp(P.up[0], P.up[1], this.thr); if (this.gear < 3 && up > thr && !this.wheels.some(w => w.lock)) { this.gear++; this.cut = P.shift; this.shifted = 1; } else if (this.gear > 1 && r * P.gears[this.gear - 2] < U.lerp(P.down[0], P.down[1], this.thr)) { this.gear--; this.cut = P.shift * .8; this.shifted = 1; }
        }
      }
      for (let k = 0; k < 2; k++) this.sub(dt / 2, inp, back);
      this.walls(sd);
      const sr = Math.max(this.wheels[2].s, this.wheels[3].s), sf = Math.max(this.wheels[0].s, this.wheels[1].s); this.slip = this.air ? 0 : U.clamp((Math.max(sr, sf * .8) - .85) * .75, 0, 1) * Math.min(1, (av + Math.abs(this.vy) + Math.abs(this.wheels[2].w * P.R - this.vx)) / 5); this.spin = this.wheels[2].spin; this.hit *= 1 - 3 * dt;
    }

    sub(dt, inp, back) {
      const W = NR.world, c = Math.cos(this.h), s = Math.sin(this.h), sp = Math.sin(this.pitch), sr = Math.sin(this.roll), WH = NR.WHEELS, w = this.wheels, gH = [], cs = [0, 0, 0, 0]; let Fx = 0, Fz = 0, My = 0, Tp = 0, Tr = 0, Ny = 0, down = 0;
      // Springs and dampers
      for (let i = 0; i < 4; i++) {
        const [a, b] = WH[i], X = this.x + a * c - b * s, Z = this.z + a * s + b * c, q = w[i].surf || W.SURFACE.cobble, r = q.amp * (vn(X / q.len, Z / q.len) * 1.5 + vn(X / (q.len * 3.7) + 9, Z / (q.len * 3.7)) * 2.2); gH[i] = W.height(X, Z); const f = i < 2 ? 0 : 1, c0 = N0 * (i < 2 ? P.b : P.a) * 2 / (P.a + P.b) / P.k[f]; cs[i] = c0 + gH[i] + r - (this.y + a * sp - b * sr);
      }
      for (let i = 0; i < 4; i++) {
        const [a, b] = WH[i], f = i < 2 ? 0 : 1, q = w[i], C = Math.max(0, cs[i]), cd = U.clamp((C - q.c) / dt, -4, 4); q.c = C; let N = 0;
        if (C > 0) { N = P.k[f] * C + cd * (cd > 0 ? P.bump : P.reb) + P.arb[f] * (C - Math.max(0, cs[i ^ 1])); if (C > .19) N += (C - .19) * 160000; N = U.clamp(N, 0, 26000); down++; if (cd > 1.1) this.landed = Math.max(this.landed, Math.min(1, (cd - 1.1) / 2.6)); }
        q.N = N; q.up = U.clamp(C, .0, .22) - N0 / P.k[f]; Ny += N; Tp += N * a; Tr -= N * b;
      }
      this.air = down === 0; const mean = Ny / (P.m * g);
      // Drive: engine, clutch, gearbox, slightly limited differential
      const G = (this.gear < 0 ? -P.rev : P.gears[this.gear - 1]) * P.final, dw = P.fwd ? 0 : 2, wr = (w[dw].w + w[dw + 1].w) / 2, er = Math.abs(wr * G) * RPM, open = this.cut > 0;
      // A freewheel lets the car run on when the throttle is closed. On snow its lever is locked, which is what the lever is for.
      const roll = P.free && !NR.wx.snow.value && this.gear > 0 && (this.thr < .06 || this.rpm < er - 250), launch = P.idle + this.thr * P.launch, target = roll && this.thr < .06 ? P.idle : open ? Math.max(P.idle, er) : Math.max(er, launch); this.rpm += (target - this.rpm) * Math.min(1, dt * (roll ? this.thr < .06 ? 4 : 11 : open ? 9 : 16)); this.clutch = open ? 0 : er < launch ? .6 : 1;
      let Te = this.thr * torque(this.rpm) - (1 - this.thr) * (er > P.idle ? P.drag[0] + this.rpm * P.drag[1] : 0); if (this.rpm > P.red) Te = Math.min(Te, -20); if (open || roll) Te = 0; this.load += (this.thr * (open ? .25 : 1) - this.load) * Math.min(1, dt * 14);
      const Td = Te * G * .9, lsd = U.clamp((w[dw].w - w[dw + 1].w) * 40, -P.lsd, P.lsd), hold = !inp.gas && !inp.brake && this.speed < .5;
      // Tyres
      for (let i = 0; i < 4; i++) {
        const [a, b] = WH[i], q = w[i], S = q.surf || W.SURFACE.cobble, d = i < 2 ? this.steer : 0, cd = Math.cos(d), sd = Math.sin(d), vX = this.vx - this.r * b, vZ = this.vy + this.r * a, vl = vX * cd + vZ * sd, vt = -vX * sd + vZ * cd, N = q.N;
        const mu = (i > 1 ? 1.05 : 1) * S.mu * P.grip * Math.max(.6, 1 - P.load * (N / N0 - 1)), kp = U.lerp(.10, .20, S.soft), ap = U.lerp(.135, .215, S.soft), den = Math.max(Math.abs(vl), 3), kx = (q.w * P.R - vl) / den / kp, ky = vt / den / ap, sl = Math.hypot(kx, ky), D = mu * N * Math.sin(P.C * Math.atan(P.B * sl)), z = sl > 1e-5 ? 1 / sl : 0, fl = D * kx * z * (P.chains && NR.wx.snow.value && kx > 0 && (P.fwd ? i < 2 : i > 1) ? P.chains : 1), ft = -D * ky * z; q.s = N > 0 ? sl : 0;
        // Wheel spin. The tyre's own stiffness is taken implicitly, or light wheels would oscillate
        const dr = P.fwd ? i < 2 : i > 1, I = P.Iw + (dr && !open && !roll ? P.Ie * G * G / 2 : 0), stiff = P.R * P.R * mu * N * P.B * P.C / (kp * den); let bt = this.braking * P.brake * (i > 1 ? 1 - P.bias : P.bias); bt = Math.min(bt, (N * mu * .97 + 60) * P.R + 40); if (i > 1 && inp.hand) bt = P.hand; if (hold) bt = 300; bt += P.roll * N * P.R * (1 + S.soft * .7);
        const T = (dr ? Td / 2 + (i === dw ? -lsd : lsd) : 0) - fl * P.R; let nw = q.w + dt * T / I / (1 + dt * stiff / I); const br = dt * bt / I / (1 + dt * stiff / I); q.lock = Math.abs(nw) <= br && bt > 200; nw = Math.abs(nw) <= br ? 0 : nw - Math.sign(nw) * br; q.w = nw; q.spin += nw * dt;
        const fx = fl * cd - ft * sd, fz = fl * sd + ft * cd; Fx += fx; Fz += fz; My += a * fz - b * fx;
      }
      // Slope of the ground under the car carries part of the weight sideways
      const gx = ((gH[0] + gH[1]) - (gH[2] + gH[3])) / 2 / (P.a + P.b), gz = ((gH[0] + gH[2]) - (gH[1] + gH[3])) / 2 / (2 * P.t), sp2 = this.speed; Fx -= Ny * gx + P.cda * this.vx * sp2; Fz -= Ny * gz + P.cda * 1.6 * this.vy * sp2;
      this.gPitch = Math.atan(gx); this.gRoll = -Math.atan(gz);
      const ax = Fx / P.m, ay = Fz / P.m, f = Math.min(1, dt * 12); this.ax += (ax - this.ax) * f; this.ay += (ay - this.ay) * f;
      this.vx += (ax + this.vy * this.r) * dt; this.vy += (ay - this.vx * this.r) * dt; this.r += My / P.Iz * dt; if (hold) { const k = 1 - Math.min(1, dt * 10); this.vx *= k; this.vy *= k; this.r *= k; }
      const az = Ny / P.m - g; this.jolt = Math.max(this.jolt * (1 - 6 * dt), Math.min(3, Math.abs(az - this.az) * .4)); this.az = az; this.vyb += az * dt; this.y += this.vyb * dt;
      this.wp += (Tp + (Fx + Ny * gx) * P.hcg) / P.Iy * dt; this.wr += (Tr - (Fz + Ny * gz) * P.hcg) / P.Ix * dt; this.pitch = U.clamp(this.pitch + this.wp * dt, -.5, .5); this.roll = U.clamp(this.roll + this.wr * dt, -.5, .5); this.wp *= 1 - .4 * dt; this.wr *= 1 - .4 * dt;
      const gr = (gH[0] + gH[1] + gH[2] + gH[3]) / 4; if (this.y < gr - .16) { this.y = gr - .16; this.vyb = Math.max(this.vyb, 0); }
      this.h += this.r * dt; this.x += (this.vx * c - this.vy * s) * dt; this.z += (this.vx * s + this.vy * c) * dt;
    }

    walls(sd) {
      if (!sd) return; const C = Math.cos(this.h), Q = Math.sin(this.h);
      for (const p of PTS) {
        const rx = p[0] * C - p[1] * Q, rz = p[0] * Q + p[1] * C, X = this.x + rx, Z = this.z + rz, d = sd(X, Z); if (d >= 0) continue;
        let nx = sd(X + .15, Z) - sd(X - .15, Z), nz = sd(X, Z + .15) - sd(X, Z - .15); const l = Math.hypot(nx, nz); if (l < 1e-6) continue; nx /= l; nz /= l;
        this.x += nx * -d * .8; this.z += nz * -d * .8;
        let wx = this.vx * C - this.vy * Q, wz = this.vx * Q + this.vy * C; const vX = wx - this.r * rz, vZ = wz + this.r * rx, vn = vX * nx + vZ * nz; if (vn >= 0) continue;
        const cr = rx * nz - rz * nx, j = -1.15 * vn / (1 / P.m + cr * cr / P.Iz), tx = -nz, tz = nx, vt = vX * tx + vZ * tz, ct = rx * tz - rz * tx, jt = U.clamp(-vt / (1 / P.m + ct * ct / P.Iz), -.30 * j, .30 * j);
        wx += (nx * j + tx * jt) / P.m; wz += (nz * j + tz * jt) / P.m; this.r += (cr * j + ct * jt) / P.Iz; this.r = U.clamp(this.r, -3.5, 3.5);
        this.vx = wx * C + wz * Q; this.vy = -wx * Q + wz * C; this.wr += U.clamp(-this.vy * .02, -.5, .5); this.hit = Math.max(this.hit, Math.min(1, -vn / 9)); this.scrape = Math.abs(vt); this.impact = Math.max(this.impact, -vn);
      }
    }
  }
  NR.Car = Car;
})();
