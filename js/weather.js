// Weather and time of day. Each condition is a set of numbers: sun, sky and haze for sky.js, and a few levels shared by
// every material: how wet, how snowy, how bright the lamps are. Nothing is rebuilt when the weather changes: the
// materials read the levels, and the light is baked again.
(function () {
  const U = NR.U, { vec2, vec3, vec4, float, uniform, attribute, texture, positionWorld: P, If, Fn, mix, smoothstep } = TSL, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), un = (v) => uniform(v).setGroup(TSL.renderGroup);
  // wet, snow, rain, lamp (street lamps), win (lit windows), home (share of windows with somebody in), day (daylight on smoke, dust and birds)
  const X = NR.wx = { wet: un(0), snow: un(0), rain: un(0), lamp: un(0), win: un(0), home: un(0), day: un(V3(1, 1, 1)), t: un(0), shade: un(0), car: un(V3()), dir: un(V3(1, 0, 0)), beam: un(V3()), id: 'clear', level: 2 };

  // grip: share of the dry grip on each paving. road: times, ghosts and medals are kept apart only for dry, wet and snowy roads, so everything dry has exactly the dry grip.
  // medal: medal times against those on a dry road, from test runs.
  const C = X.list = {
    clear: { name: 'Clear day', air: {} },
    overcast: { name: 'Overcast', exposure: 1.75, colour: .74, shade: .8, day: [.80, .80, .80], air: { sun: [-.42, .84, .36], light: 0, haze: 1, sky: .55, cover: 1, base: 900, top: 2300, dense: 1.2, cirrus: 0, cloudLight: [.75, .75, .74], cloudShade: [1.32, 1.36, 1.40], fog: .00055, mist: .0004, mistTop: 14, veil: [.60, .62, .64, .94], street: .62 } },
    rain: { name: 'Rain', exposure: 1.85, colour: .78, shade: .8, wet: 1, rain: 1, win: .5, home: .16, day: [.55, .56, .58], grip: { sett: .66, cobble: .72, worn: .72, macadam: .82, gravel: .88, plank: .64 }, road: 'wet', medal: { forts: 1.14, town: 1.20, falls: 1.13, station: 1.18 },
      air: { sun: [-.42, .84, .36], light: 0, haze: 1, sky: .4, cover: 1, base: 600, top: 2300, dense: 1.6, cirrus: 0, cloudLight: [.5, .5, .5], cloudShade: [.92, .97, 1.03], fog: .0021, mist: .0008, mistTop: 16, veil: [.40, .425, .455, .97], street: .42 } },
    mist: { name: 'Morning mist', exposure: 1.7, colour: .86, shade: .3, wet: .22, day: [.85, .80, .74], win: .3, home: .10,
      air: { sun: [.90, .24, .30], light: 2.1, lightColor: [1, .72, .46], haze: 3.2, sky: .72, cover: .40, dense: .7, cirrus: .8, cloudLight: [1.8, 1.45, 1.1], cloudShade: [.42, .46, .54], fog: .0014, mist: .0080, mistTop: 13, veil: [.80, .755, .69, .55], street: .45 } },
    evening: { name: 'Evening', exposure: 2.3, colour: .97, lamp: .55, win: .55, home: .42, day: [.62, .46, .36], shade: .35,
      air: { sun: [-.985, .125, -.10], light: 2.5, lightColor: [1, .47, .17], haze: 1.5, sky: .62, cover: .46, dense: .8, cirrus: 1, cloudLight: [1.7, .85, .42], cloudShade: [.26, .24, .32], fog: .0004, mist: .0009, mistTop: 11, street: .30 } },
    night: { name: 'Summer night', exposure: 2.9, colour: .86, lamp: 1, win: .42, home: .30, day: [.075, .085, .115], shade: .7,
      air: { sun: [-.32, .035, -.95], light: 0, haze: .8, sky: .20, tint: [.72, .92, 1.5], cover: .38, dense: .8, cirrus: .7, cloudLight: [.06, .05, .06], cloudShade: [.050, .062, .105], fog: .0005, mist: .0011, mistTop: 12, street: .05 } },
    winter: { name: 'Winter', extra: true, exposure: 1.5, colour: .82, snow: 1, win: .55, home: .22, shade: .35, day: [.86, .88, .92], grip: { sett: .64, cobble: .66, worn: .65, macadam: .67, gravel: .69, plank: .62 }, road: 'snow', medal: { forts: 1.29, town: 1.27, falls: 1.25, station: 1.29 },
      air: { sun: [-.60, .30, .74], light: 2.0, lightColor: [1, .78, .58], haze: 1.6, sky: .80, cover: .62, dense: .7, cirrus: .9, cloudLight: [1.7, 1.55, 1.38], cloudShade: [.56, .60, .68], fog: .0009, mist: .0009, mistTop: 14, veil: [.80, .82, .86, .45], street: .75 } },
  };
  for (const k in C) C[k] = { wet: 0, snow: 0, rain: 0, lamp: 0, win: 0, home: 0, shade: 0, day: [1, 1, 1], exposure: 1.7, colour: .93, grip: {}, road: 'dry', id: k, ...C[k] };

  // Things that come and go with the weather ask to be told. owner: dropped together, like NR.lod
  let told = []; X.follow = (owner, f) => { told.push([owner, f]); f(C[X.id]); }; X.drop = (owner) => { told = told.filter(e => e[0] !== owner); };
  X.now = () => C[X.id]; X.airOf = (id) => ({ ...NR.airClear, ...C[id].air });
  X.use = (id) => { // the levels; game.js sets the air and bakes the light
    X.id = C[id] ? id : 'clear'; const c = C[X.id]; for (const k of ['wet', 'snow', 'rain', 'lamp', 'win', 'home', 'shade']) X[k].value = c[k]; X.day.value.set(...c.day); for (const [, f] of told) f(c);
    const S = NR.world.SURFACE; for (const k in S) { S[k].dry = S[k].dry || S[k].mu; S[k].mu = S[k].dry * (c.grip[k] ?? 1); } NR.thaw = 3;
  };
  X.key = (stage) => stage + { dry: '', wet: ':rain', snow: ':winter' }[C[X.id].road]; // dry roads keep the names they always had
  X.road = () => ({ dry: 'dry road', wet: 'wet road', snow: 'snow' })[C[X.id].road];

  X.slow = () => { const g = Object.values(C[X.id].grip); return g.length ? g.reduce((a, b) => a + b, 0) / g.length : 1; }; // how carefully the test driver takes corners

  // ---------- wet and snowy surfaces ----------
  // material.wx: { gloss: how shiny it gets when wet, snow: how much snow stays on it }; null: looks after itself
  const std = THREE.MeshStandardNodeMaterial.prototype, setup = std.setupVariants, N = TSL.normalWorldGeometry; std.wx = undefined;
  std.setupVariants = function (b) {
    const o = this.wx === undefined ? {} : this.wx; if (!o) return setup.call(this, b); const gloss = o.gloss ?? 1, keep = o.snow ?? 1, up = N.y.mul(this.side === THREE.DoubleSide ? TSL.faceDirection : 1).toVar(), sn = float(0).toVar(), c = TSL.diffuseColor;
    If(X.wet.greaterThan(0), () => { c.rgb.mulAssign(mix(1, .58, X.wet.mul(up.clamp(0, 1).mul(.55).add(.45)).mul(o.soak ?? 1))); });
    if (keep) If(X.snow.greaterThan(0), () => { const n = NR.tex.wn.wn(P.mul(1.7)).mul(.6).add(NR.tex.wn.wn(P.mul(6.1)).mul(.4)); sn.assign(smoothstep(.30, .62, up.add(n.sub(.5).mul(.55))).mul(X.snow).mul(keep)); c.rgb.assign(mix(c.rgb, vec3(.70, .735, .79).mul(n.mul(.25).add(.88)), sn)); });
    setup.call(this, b); const r = TSL.roughness;
    If(X.wet.greaterThan(0), () => { r.assign(mix(r, r.min(.30), X.wet.mul(smoothstep(-.1, .55, up).mul(.80).add(.10)).mul(gloss))); });
    if (keep) If(sn.greaterThan(0), () => { r.assign(mix(r, .82, sn)); TSL.metalness.mulAssign(sn.oneMinus()); });
  };

  // ---------- lit windows ----------
  X.windows = (m, panes) => { // panes: the picture marks window openings in its alpha; otherwise bluish dark parts are taken for glass
    m.seeds = true; m.emissiveNode = Fn(() => { const e = vec3(0).toVar(); If(X.win.greaterThan(0), () => {
      const q = TSL.materialColor, c = q.rgb, lum = c.dot(vec3(.3, .6, .1)), tile = panes ? 0 : TSL.uv().floor().dot(vec2(.37, .73)), s = attribute('seed', 'float').add(tile).fract().toVar(), s2 = s.mul(19.7).fract().toVar(), g = c.max(0).pow(vec3(.4545));
      const glass = panes ? smoothstep(.485, .468, q.a).mul(smoothstep(.62, .46, lum)) : smoothstep(.025, .05, g.b.sub(g.r)).mul(smoothstep(.5, .35, g.r));
      e.assign(mix(vec3(1, .44, .12), vec3(1, .60, .26), s2).mul(c.mul(1.5).add(.42)).mul(glass).mul(TSL.step(s, X.home)).mul(X.win).mul(s2.mul(.9).add(.45))); }); return e; })(); return m;
  };

  // ---------- lamp light ----------
  // One picture of the whole town from above, 2 m to a point: light falling on the ground, and sideways light at the height
  // of a person as a direction. Drawn from the list of lamps the first time they are lit.
  const CELL = 2, H = THREE.DataUtils.toHalfFloat, blank = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType), pool = texture(blank), box = un(new THREE.Vector4(0, 0, 1, 1)); blank.needsUpdate = true; let PX, nx, nz, x0, z0;
  const WARM = [1, .60, .27];
  X.lampLight = (irr) => If(X.lamp.greaterThan(0), () => {
    const n = TSL.normalWorld, q = P.xz.sub(box.xy).mul(box.zw), e = pool.sample(q).level(0).toVar(), h = P.y.sub(e.a), low = h.sub(3.6).max(0).mul(-.75).exp();
    irr.addAssign(vec3(...WARM).mul(e.r.mul(n.y.max(0).mul(.85).add(.15)).add(e.gb.dot(n.xz).max(0).mul(1.25))).mul(low).mul(X.lamp).mul(3.4));
    // the car's headlamps, as one beam
    const d = P.sub(X.car).toVar(), l = d.length().toVar(), v = d.div(l).toVar(), k = v.dot(X.dir), a = smoothstep(.80, .985, k).mul(.75).add(smoothstep(.35, .95, k).mul(.10)), f = l.max(2.2);
    irr.addAssign(X.beam.mul(a).mul(n.dot(v.negate()).max(0)).mul(f.mul(f).mul(.6).add(25).reciprocal()).mul(smoothstep(75, 30, l)));
  });
  // The shadow under the car on days without sun, when there is no other
  X.under = (p) => { const d = p.xz.sub(NR.carAt.xz), a = d.dot(X.dir.xz.normalize()), b = d.dot(vec2(X.dir.z.negate(), X.dir.x).normalize()), r = vec2(a.abs().sub(1.55).max(0), b.abs().sub(.55).max(0)).length(); return mix(1, .12, smoothstep(.75, .05, r).mul(X.shade)); };

  X.build = (scene, K) => { // K: { streets, houses, height, sd, lanterns, bounds }
    const B = K.bounds, lamps = []; x0 = B.X0; z0 = B.Z0; nx = Math.ceil(B.WX / CELL); nz = Math.ceil(B.WZ / CELL); PX = new Uint16Array(nx * nz * 4); const t = new THREE.DataTexture(PX, nx, nz, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; pool.value = t; box.value.set(x0, z0, 1 / (nx * CELL), 1 / (nz * CELL));
    // Street lamps: on a bracket where there is a house front, on a post where there is none. Where they really hung is not known.
    const place = () => { for (const s of K.streets) { if (s.bridge || !s.n) continue; let side = 1; for (const p of U.resample(s.pts, 31).slice(1)) { side = -side; for (const k of [side, -side]) {
      const nX = -Math.sin(p.h) * k, nZ = Math.cos(p.h) * k, at = (u) => [p.x + nX * u, p.z + nZ * u], e = at(s.w - .3); if (K.sd(...e) > .45 || lamps.some(l => (l.x - e[0]) ** 2 + (l.z - e[1]) ** 2 < 400)) continue;
      const w = at(s.w + .75), wall = K.houses.some(h => !h.res && !h.small && Math.abs((w[0] - h.x) * Math.cos(h.h) + (w[1] - h.z) * Math.sin(h.h)) < h.w / 2 && Math.abs((w[1] - h.z) * Math.cos(h.h) - (w[0] - h.x) * Math.sin(h.h)) < h.d / 2), r = at(s.w + (wall ? .12 : -.3)), y = K.height(...e), q = [r[0] - nX * 1.15, r[1] - nZ * 1.15];
      lamps.push({ x: r[0], z: r[1], y, a: Math.atan2(-nZ, -nX), wall, bulb: [q[0], y + 4.62, q[1]], v: 1 }); break; } } } for (const l of K.lanterns) lamps.push({ bulb: l, y: K.height(l[0], l[2]), v: .35, x: 1e9, z: 0 }); };
    const light = () => { const A = new Float32Array(nx * nz * 4); for (const l of lamps) { const [x, y, z] = l.bulb, R = 17, i0 = Math.max(0, (x - R - x0) / CELL | 0), i1 = Math.min(nx - 1, (x + R - x0) / CELL | 0), j0 = Math.max(0, (z - R - z0) / CELL | 0), j1 = Math.min(nz - 1, (z + R - z0) / CELL | 0), h = Math.max(2.4, y - l.y);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = x - x0 - (i + .5) * CELL, dz = z - z0 - (j + .5) * CELL, r2 = dx * dx + dz * dz, f = Math.max(0, 1 - r2 / (R * R)) ** 2 * l.v, k = (j * nx + i) * 4, r = Math.sqrt(r2) + .01, e = 22 * h / (h * h + r2) ** 1.5 * f, s = 22 / (Math.max(1, h - 1.6) ** 2 + r2) ** 1.5 * f; A[k] += e; A[k + 1] += dx * s; A[k + 2] += dz * s; A[k + 3] += 0; } }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 4; if (!A[k]) continue; PX[k] = H(A[k]); PX[k + 1] = H(A[k + 1]); PX[k + 2] = H(A[k + 2]); PX[k + 3] = H(K.height(x0 + (i + .5) * CELL, z0 + (j + .5) * CELL)); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 4; if (PX[k + 3]) continue; for (const o of [4, -4, nx * 4, -nx * 4]) if (PX[k + o] && PX[k + o + 3]) { PX[k + 3] = PX[k + o + 3]; break; } } t.needsUpdate = true; NR.renderer.initTexture(t); };
    const show = new THREE.Group(); scene.add(show); let made = false;
    const make = () => { made = true; place(); light(); X.lamps = lamps; const iron = [.05, .055, .05], g = [new NR.world.B(), new NR.world.B()], f = (x, y, z) => [x, y, z], W = NR.world;
      g.forEach((b, post) => { W.box(b, f, 0, 1.12, -.02, .02, 4.86, 4.90, iron); W.box(b, f, 0, .03, -.03, .03, 4.4, 5.0, iron); if (post) W.box(b, f, -.07, .07, -.07, .07, -.5, 5.3, [.30, .24, .18], 1); const n = 9, c = 1.15; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, d = (i + 1) / n * 6.2832, p = (a, r, y) => [c + Math.cos(a) * r, y, Math.sin(a) * r], q = [[0, 0], [1, 0], [1, 1], [0, 1]]; b.quad(p(a, .05, 4.88), p(d, .05, 4.88), p(d, .24, 4.70), p(a, .24, 4.70), q, [.16, .20, .17]); b.quad(p(a, .24, 4.70), p(d, .24, 4.70), p(d, .05, 4.86), p(a, .05, 4.86), q, [.8, .78, .7]); b.quad(p(a, .07, 4.60), p(d, .07, 4.60), p(d, .07, 4.76), p(a, .07, 4.76), q, [2, 2, 2]); b.tri(p(a, .07, 4.60), p(d, .07, 4.60), [c, 4.53, 0], [q[0], q[1], q[2]], [2, 2, 2]); } });
      const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide }), vc = TSL.vertexColor().rgb; m.emissiveNode = vec3(...WARM).mul(TSL.step(1.5, vc.r)).mul(X.lamp).mul(9).add(vec3(...WARM).mul(smoothstep(.6, .8, vc.r)).mul(X.lamp).mul(.5));
      const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = V3(0, 1, 0), one = V3(1, 1, 1); g.forEach((b, post) => { const l = lamps.filter(e => e.v === 1 && !e.wall === !!post), im = new THREE.InstancedMesh(b.mesh(m).geometry, m, l.length); l.forEach((e, i) => im.setMatrixAt(i, M.compose(V3(e.x, e.y, e.z), q.setFromAxisAngle(Y, -e.a), one))); im.computeBoundingSphere(); im.userData.noBake = im.userData.noMirror = true; show.add(im); });
      // glow round every lamp, wider in damp air
      const hg = new THREE.InstancedBufferGeometry(), at = new Float32Array(lamps.length * 4); lamps.forEach((e, i) => at.set([...e.bulb, e.v], i * 4)); hg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); hg.setIndex([0, 1, 2, 0, 2, 3]); hg.setAttribute('lampAt', new THREE.InstancedBufferAttribute(at, 4)); hg.instanceCount = lamps.length;
      const hm = new THREE.NodeMaterial(), a = attribute('lampAt', 'vec4'), v = TSL.cameraViewMatrix.mul(vec4(a.xyz, 1)), c = TSL.positionGeometry.xy, far = v.z.negate(); Object.assign(hm, { transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }); hm.vertexNode = TSL.cameraProjectionMatrix.mul(v.mul(vec4(vec3(float(1).sub(float(.35).div(far.max(1)))), 1)).add(vec4(c.mul(a.w.mul(.65).add(.35)).mul(far.mul(.012).add(.95)), 0, 0)));
      const r = TSL.varying(c).length(), k = TSL.varying(a.w.mul(far.mul(-.006).exp())); hm.fragmentNode = vec4(vec3(...WARM).mul(r.oneMinus().max(0).pow(3).mul(.55).add(smoothstep(.16, .02, r).mul(2.2))).mul(k).mul(X.lamp), 1); const hq = new THREE.Mesh(hg, hm); hq.frustumCulled = false; hq.userData.noBake = hq.userData.moves = true; hq.renderOrder = 6; show.add(hq); show.traverse(o => { if (o.isMesh) o.castShadow = false; }); NR.still(show); };
    X.follow(scene, (c) => { if (c.lamp && !made) make(); show.visible = c.lamp > 0; });
  };

  // ---------- rain in the air, and on the windscreen in the bonnet view ----------
  let drops, pane, spray; const cam0 = V3(), vel = un(V3()), eye = un(V3());
  X.sky = (scene) => { // after NR.sky
    const n = 5200, g = new THREE.InstancedBufferGeometry(), r = U.rng(8), at = new Float32Array(n * 4).map(() => r()); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('dropAt', new THREE.InstancedBufferAttribute(at, 4)); g.instanceCount = n;
    const m = new THREE.NodeMaterial(), a = attribute('dropAt', 'vec4'), c = TSL.positionGeometry, B = vec3(24, 13, 24), fall = vec3(1.1, -8.6, .5), p0 = a.xyz.mul(B).add(fall.mul(a.w.mul(.25).add(.9)).mul(X.t)).sub(eye), p = p0.sub(p0.div(B).floor().mul(B)).sub(B.mul(.5)).toVar(), run = fall.sub(vel).mul(.019).toVar(); // each drop keeps to a box that moves with the camera
    const A = TSL.cameraViewMatrix.mul(vec4(p.add(eye), 1)).toVar(), Z = TSL.cameraViewMatrix.mul(vec4(p.add(eye).sub(run), 1)).toVar(), s = Z.xy.sub(A.xy), side = vec2(s.y.negate(), s.x).div(s.length().max(.001)); Object.assign(m, { transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
    m.vertexNode = TSL.cameraProjectionMatrix.mul(mix(A, Z, c.y).add(vec4(side.mul(c.x).mul(A.z.negate().mul(.00065).add(.0016)), 0, 0))); m.fragmentNode = vec4(NR.skyAt(vec3(0, 1, 0)).rgb.mul(.85).add(.06), TSL.varying(smoothstep(.7, 2, A.z.negate()).mul(smoothstep(12, 6, A.z.negate()))).mul(TSL.varying(c.y).mul(TSL.varying(c.y).oneMinus()).mul(4)).mul(.30).mul(X.rain));
    drops = new THREE.Mesh(g, m); drops.frustumCulled = false; drops.renderOrder = 8; drops.visible = false; drops.userData.noBake = drops.userData.moves = true; scene.add(drops);
    // Drops gather on the glass; two wipers clear them. How wet a spot is follows from how long ago a blade passed it.
    const F = NR.glsl(`float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      float since(vec2 q,float ph){float a=clamp(atan(q.x,q.y)/.92,-1.,1.),k=acos(a);return min(mod(ph-k,6.28318),mod(ph+k,6.28318));}
      vec4 bead(vec2 p,float n,float wet,float o){vec2 g=p*n,i=floor(g),f=fract(g)-.5;float k=h(i+o),b=h(i*1.7+o+4.);vec2 e=f-(vec2(k,b)-.5)*.55;e.y*=.82;float r=(.10+.26*fract(k*7.3))*step(fract(b*9.1),wet),d=length(e);return vec4(e/max(r,.01),smoothstep(r,r*.72,d)*step(.02,r),0.);}
      vec4 glass(vec2 v,float ar,float t){vec2 p=vec2((v.x-.5)*ar,v.y);float ph=t*4.6,sx=abs(p.x)-ar*.23;vec2 q=vec2((abs(p.x)-ar*.23)*sign(p.x),p.y+.10);float r=length(q),swept=smoothstep(.93,.90,r)*smoothstep(.16,.20,r)*step(abs(atan(q.x,q.y)),.90),age=since(q,ph)/4.6,wet=mix(.72,clamp(age*.24,0.,.34),swept);
        vec4 a=bead(p,46.,wet,0.),b=bead(p+.31,21.,wet*.55,9.);vec2 e=a.xy;float m=a.z;if(b.z>m){e=b.xy;m=b.z;}
        float ang=.90*cos(ph);vec2 u=vec2(sin(ang),cos(ang));float along=dot(q,u),off=abs(q.x*u.y-q.y*u.x),blade=smoothstep(.0055,.0035,off)*step(.0,along)*step(along,.92)*step(.12,along)+smoothstep(.0105,.0085,off)*step(.42,along)*step(along,.92);
        return vec4(e,m,clamp(blade,0.,1.));}`), gm = new THREE.NodeMaterial(); Object.assign(gm, { transparent: true, depthWrite: false, depthTest: false, fog: false }); gm.vertexNode = vec4(c.x, c.y.mul(2).sub(1), NR.webgpu ? .5 : 0, 1);
    gm.fragmentNode = Fn(() => { const v = TSL.varying(vec2(c.x.mul(.5).add(.5), c.y)), s = TSL.screenSize, g = F.glass(v, s.x.div(s.y), X.t).toVar(), sky = NR.skyAt(vec3(0, 1, 0)).rgb, rim = g.xy.length(), top = g.y.mul(-.5).add(.5).clamp(0, 1); // a drop shows the view upside down: bright below, dark above
      return mix(vec4(mix(sky.mul(.12), sky.mul(1.15), top.mul(top)).mul(smoothstep(1.15, .7, rim).mul(.45).add(.55)), g.z.mul(smoothstep(.1, .9, rim).mul(.45).add(.25))), vec4(.012, .012, .012, 1), g.w); })();
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); pg.setIndex([0, 1, 2, 0, 2, 3]); pane = new THREE.Mesh(pg, gm); pane.frustumCulled = false; pane.renderOrder = 9; pane.visible = false; pane.userData.noBake = pane.userData.moves = true; scene.add(pane);
    spray = NR.dust(scene, 220, { color: [.62, .65, .69], rise: .35, fade: 2.1, size: .35, grow: 1.9, alpha: .30 });
  };

  // ---------- every frame ----------
  X.tick = (dt, time, car, lit, cam, behindGlass) => {
    const wet = X.rain.value > 0; drops.visible = wet; pane.visible = wet && behindGlass; if (wet) { drops.geometry.instanceCount = [900, 2600, 5200][X.level]; if (dt > 0) { vel.value.copy(cam.position).sub(cam0).divideScalar(dt); if (vel.value.length() > 60) vel.value.set(0, 0, 0); } cam0.copy(cam.position); eye.value.copy(cam.position); }
    if ((wet || X.snow.value) && lit && dt && car.speed > 5 && !car.air) { const c = Math.cos(car.h), s = Math.sin(car.h), k = Math.min(1, (car.speed - 5) / 16); for (const w of [[-1.55, .7], [-1.55, -.7], [1.05, .82], [1.05, -.82]]) if (Math.random() < k * (w[0] < 0 ? .9 : .3) * dt * 60) spray.puff(car.x + c * w[0] - s * w[1], car.y + .02, car.z + s * w[0] + c * w[1], .3 + k * .7); } spray.tick(dt);
    X.t.value = time % 3600; const c = Math.cos(car.h), s = Math.sin(car.h), p = Math.sin(car.pitch) - .055; X.car.value.set(car.x + c * 1.6, car.y + .97, car.z + s * 1.6); X.dir.value.set(c, p, s).normalize(); const b = lit && X.lamp.value ? 640 : 0; X.beam.value.set(b, b * .80, b * .52); };
})();
