// Light in the streets. The sun stands still, so sky light and light bounced off walls and ground are worked out
// once at start-up, on the graphics card, for a grid of points through the whole town. Materials then read the grid.
// NR.bakeLight may be called again for another sun or sky.
// Sun shadows: a sharp map near the car whose edges soften with distance, and one map of "how high does the shade
// reach here" for everything further away.
(function () {
  const DX = 3, DY = 2.3, HR = .5; // grid spacing across and up, height map cell; metres
  const { vec2, vec3, vec4, float, uniform, uv, texture, texture3D, positionWorld, normalWorld, normalWorldGeometry, faceDirection, mix, smoothstep, min, max, clamp, If, Fn, Loop, select } = TSL;
  const dummy = () => { const e = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); e.needsUpdate = true; return e; }, V = (...a) => new THREE.Vector3(...a);
  const O = uniform(V()), I = uniform(V(1, 1, 1)), H4 = uniform(new THREE.Vector4()), H5 = uniform(new THREE.Vector4()), AV = uniform(1), SUNU = uniform(V(0, 1, 0)).setGroup(TSL.renderGroup), SON = uniform(1).setGroup(TSL.renderGroup), DAY = NR.wx.day; let on = false; const mem = {};

  // Grid: A = mean radiance + "is this point in open air"; B, C = its direction, per colour (blue of z is rebuilt from red and green)
  const grid = (t) => {
    const at = (p) => { const q = p.sub(O).mul(I).xzy; return t.map(x => x.sample(q).level(0)); };
    return { // points inside houses are empty; near walls the filter mixes them in, so divide by the share that is open air
      get(p, g) { const r = at(p.add(g.mul(1.3))).map(x => x.toVar()); If(r[0].a.lessThan(.12), () => { const e = at(p.add(g.mul(2.6)).add(vec3(0, 1.8, 0))).map(x => x.toVar()); If(e[0].a.greaterThan(.02), () => r.forEach((x, i) => x.assign(e[i]))).ElseIf(r[0].a.lessThan(.02), () => { r[0].assign(vec4(vec3(.10, .11, .12).mul(DAY), 1)); r[1].assign(vec4(0)); r[2].assign(vec4(0)); }); }); const k = float(1).div(r[0].a).toVar(); return r.map(x => x.mul(k).toVar()); },
      rad(r, n) { const z = vec3(r[1].a, r[2].a, r[2].a.mul(2).sub(r[1].a)); return max(r[0].rgb.mul(.12), r[0].rgb.add(r[1].rgb.mul(n.x).add(r[2].rgb.mul(n.y)).add(z.mul(n.z)).mul(2))); } }; // irradiance / pi
  };
  const live = [0, 1, 2].map(() => texture3D(dummy())), G = grid(live), shade = texture(new THREE.DataTexture(new Uint8Array(4), 1, 1));

  // ---------- sky and bounce light on every standard material ----------
  class StreetLight extends THREE.LightingNode {
    static get type() { return 'StreetLight'; }
    setup(b) {
      const env = NR.envMap, k = TSL.materialReference('envMapIntensity', 'float'), cc = b.context.lightingModel.clearcoatRadiance, pm = (d, r) => TSL.pmremTexture(env, d, r);
      const view = TSL.positionViewDirection.negate(), refl = (n, r) => TSL.pow4(r).mix(view.reflect(n), n).normalize().transformDirection(TSL.cameraWorldMatrix).toVar();
      const rough = TSL.roughness, dir = refl(TSL.normalView, rough), R0 = pm(dir, rough).mul(k), C0 = cc && pm(refl(TSL.clearcoatNormalView, TSL.clearcoatRoughness), TSL.clearcoatRoughness).mul(k);
      const extra = () => NR.wx.lampLight(b.context.irradiance);
      if (!on) { b.context.irradiance.addAssign(pm(normalWorld, float(1)).mul(Math.PI).mul(k)); b.context.radiance.addAssign(R0); if (cc) cc.addAssign(C0); return; }
      const g = normalWorldGeometry.mul(faceDirection).normalize(), L = G.get(positionWorld, g), q = positionWorld.xz.sub(O.xz).mul(I.xz), e = min(q, q.oneMinus()), w = smoothstep(0, .03, min(e.x, e.y)).toVar();
      b.context.irradiance.addAssign(mix(pm(normalWorld, float(1)), G.rad(L, normalWorld), w).mul(Math.PI).mul(k));
      // reflections: as bright as the street is in that direction
      const s = clamp(G.rad(L, dir).div(max(pm(dir, float(1)).rgb, vec3(.01))), .04, 1.5).toVar(), f = mix(vec3(1), mix(vec3(s.dot(vec3(.33))), s, .6), w).toVar(); b.context.radiance.addAssign(R0.mul(f)); if (cc) cc.addAssign(C0.mul(f)); extra();
    }
  }
  THREE.MeshStandardNodeMaterial.prototype.setupEnvironment = function () { return new StreetLight(); };

  // ---------- sun shadows ----------
  // The height map holds two areas, one above the other: the Old Town (H4) and the south (H5), split at AV.
  const ATLAS = `vec4 atlas(vec2 w){vec2 c=(w-H4.xy)*H4.zw;if(min(min(c.x,c.y),min(1.-c.x,1.-c.y))>=0.){return vec4(c.x,c.y*AV,H4.z*.35,H4.w*AV*.35);}c=(w-H5.xy)*H5.zw;if(min(min(c.x,c.y),min(1.-c.x,1.-c.y))>=0.){return vec4(c.x,AV+c.y*(1.-AV),H5.z*.35,H5.w*(1.-AV)*.35);}return vec4(0.);}
      float one(vec3 p){vec4 c=atlas(p.xz);if(c.z<=0.){return 1.;}return smoothstep(-.35,.45,p.y-textureLod(S,c.xy,0.).r);}`;
  // Near the car: find what blocks the sun and how far away it is, then blur by that distance. The map is WIDE metres
  // across and 399 m deep. Further away: is this point above the height the shade reaches?
  const WIDE = 130, MB = 8, MS = 14, QB = TSL.uniform(MB), QS = TSL.uniform(MS); NR.shadowQ = (block, soft) => { QB.value = Math.min(MB, block); QS.value = Math.min(MS, soft); }; // number of shadow samples
  THREE.ShadowNode.prototype.setupRenderTarget = (f => function (s, b) { const r = f.call(this, s, b); r.depthTexture.compareFunction = null; return r; })(THREE.ShadowNode.prototype.setupRenderTarget);
  THREE.ShadowNode.prototype.setupShadowFilter = function (b, { depthTexture, shadowCoord }) {
    const D = NR.texels(texture(depthTexture), TSL.vec2(TSL.reference('mapSize', 'vec2', this.shadow))), F = NR.glsl(ATLAS + `
      float far(vec3 p,vec3 g){vec3 q=p+g*.9;vec4 A=atlas(q.xz);if(A.z<=0.){return 1.;}
        vec2 c=A.xy,o=A.zw;float s=smoothstep(-.35,.45,q.y-textureLod(S,c-vec2(o.x,0.),0.).r)+smoothstep(-.35,.45,q.y-textureLod(S,c+vec2(o.x,0.),0.).r)+smoothstep(-.35,.45,q.y-textureLod(S,c-vec2(0.,o.y),0.).r)+smoothstep(-.35,.45,q.y-textureLod(S,c+vec2(0.,o.y),0.).r);return s*.25;}
      float near(vec3 c,vec2 px){float an=fract(52.9829189*fract(dot(px,vec2(.06711056,.00583715))))*6.2832,b=0.,n=0.;
        for(int i=0;i<${MB};i++){if(float(i)>=QB){break;}float r=sqrt((float(i)+.5)/QB),t=float(i)*2.39996+an;float d=textureLod(D,c.xy+vec2(cos(t),sin(t))*r*${.55 / WIDE},0.).r;if(d<c.z){b+=d;n+=1.;}}
        if(n<.5){return 1.;}if(n>QB-.5){return 0.;}
        float rad=clamp((c.z-b/n)*399.*.020,.030,.55)/${WIDE}.,s=0.;
        for(int i=0;i<${MS};i++){if(float(i)>=QS){break;}float r=sqrt((float(i)+.5)/QS),t=float(i)*2.39996+an;s+=step(c.z,textureLod(D,c.xy+vec2(cos(t),sin(t))*r*rad,0.).r);}return s/QS;}`, { H4, H5, AV, S: shade, D, QB, QS });
    const g = normalWorldGeometry.mul(faceDirection).normalize(), p = positionWorld, edge = max(shadowCoord.x.sub(.5).abs(), shadowCoord.y.sub(.5).abs());
    return Fn(() => { const res = float(0).toVar(); // 0 when turned well away from the sun
      If(g.dot(SUNU).greaterThan(-.25).and(SON.greaterThan(0)), () => { const w = smoothstep(.43, .495, edge).toVar(), fa = float(1).toVar(); If(w.greaterThan(0), () => { fa.assign(F.far(p, g)); });
        If(w.greaterThanEqual(1).or(shadowCoord.z.greaterThan(1)), () => { res.assign(fa); }).Else(() => { res.assign(mix(F.near(shadowCoord, TSL.screenCoordinate.xy), fa, w)); }); }); return res; })();
  };

  // Share of direct sun at a point, from the height of the shade alone. For materials with their own shading.
  let SA; NR.sunAt = (p) => (SA = SA || NR.glsl(ATLAS, { H4, H5, AV, S: shade })).one(p);

  // ---------- the bake ----------
  NR.bakeLight = (R, W, SUN, sunE) => {
    const hs = W.solidClaims, m = 34, x0 = Math.min(...hs.map(h => h.x)) - m, x1 = Math.max(...hs.map(h => h.x)) + m, z0 = Math.min(...hs.map(h => h.z)) - m, z1 = Math.max(...hs.map(h => h.z)) + m, sx = x1 - x0, sz = z1 - z0;
    let lo = 1e9, hi = -1e9; for (const h of hs) { const y = W.ground(h.x, h.z); lo = Math.min(lo, y); hi = Math.max(hi, y); } lo = Math.max(-1, lo - 5);
    const nx = Math.ceil(sx / DX), nz = Math.ceil(sz / DX), ny = Math.min(28, Math.ceil((hi + 20 - lo) / DY)), hw = Math.min(4096, Math.ceil(sx / HR)), hh = Math.min(4096, Math.ceil(sz / HR)), s5 = W.southClaims, a0 = Math.min(...s5.map(h => h.x)) - m, a1 = Math.max(...s5.map(h => h.x)) + m, b0 = Math.min(...s5.map(h => h.z)) - m, b1 = Math.max(...s5.map(h => h.z)) + m, h5 = Math.min(8192 - hh, Math.ceil((b1 - b0) / 1)), HF = THREE.HalfFloatType, sh = R.shadowMap.enabled; R.shadowMap.enabled = false;
    H4.value.set(x0, z0, 1 / sx, 1 / sz); H5.value.set(a0, b0, 1 / (a1 - a0), 1 / (b1 - b0)); AV.value = hh / (hh + h5); O.value.set(x0, lo, z0); I.value.set(1 / (nx * DX), 1 / (ny * DY), 1 / (nz * DX)); SUNU.value.copy(SUN); SON.value = sunE.x > .02 ? 1 : 0; // no sun, no shadows to look up
    const rt = (w, h, o = {}) => new THREE.RenderTarget(w, h, { type: HF, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
    // 1. The town seen from straight above, as heights: once without and once with trees
    const top = new THREE.NodeMaterial(); top.side = THREE.DoubleSide; top.fog = false; top.fragmentNode = vec4(positionWorld.y, 0, 0, 1);
    const heights = (list, x0, x1, z0, z1, hh) => { const cam = new THREE.OrthographicCamera(-(x1 - x0) / 2, (x1 - x0) / 2, (z1 - z0) / 2, -(z1 - z0) / 2, 1, 400); cam.up.set(0, 0, -1); cam.position.set((x0 + x1) / 2, 250, (z0 + z1) / 2); cam.lookAt((x0 + x1) / 2, 0, (z0 + z1) / 2); cam.updateMatrixWorld(); const s = new THREE.Scene(), t = rt(hw, hh, { depthBuffer: true }); for (const o of list) { o.updateMatrixWorld(true); o.traverse(q => { if (!q.isMesh || q.userData.noBake) return; let k; if (q.isInstancedMesh) { k = new THREE.InstancedMesh(q.geometry, top, 1); k.instanceMatrix = q.instanceMatrix; k.count = q.count; } else k = new THREE.Mesh(q.geometry, top); k.matrixAutoUpdate = false; k.matrix.copy(q.matrixWorld); k.frustumCulled = false; s.add(k); }); } const cc = R.getClearColor(new THREE.Color()).clone(), ca = R.getClearAlpha(); R.setClearColor(0, 1); R.setRenderTarget(t); R.render(s, cam); R.setRenderTarget(null); R.setClearColor(cc, ca); return t; };
    const Hs = heights(W.solids, x0, x1, z0, z1, hh), Ht = heights([...W.solids, ...W.treeMeshes], x0, x1, z0, z1, hh), H2 = heights([...W.solids, ...NR.south.solids, ...NR.south.treeMeshes], a0, a1, b0, b1, h5);
    NR.mark(" heights");
    // 2. How high the shade reaches above every spot
    const flat = Math.hypot(SUN.x, SUN.z), S = mem.S = mem.S || rt(hw, hh + h5), k = uniform(V(SUN.x / flat, SUN.z / flat, SUN.y / flat));
    NR.fill(vec4(NR.glsl('float reach(vec2 u){float m=-60.,t=1.,s=step(AV,u.y);vec4 box=mix(H4,H5,s);vec2 v=vec2(u.x,mix(u.y/AV,(u.y-AV)/(1.-AV),s));for(int i=0;i<190;i++){vec2 c=v+k.xy*t*box.zw;if(min(min(c.x,c.y),min(1.-c.x,1.-c.y))<0.){break;}float h=0.;if(s<.5){h=textureLod(H,c,0.).r;}else{h=textureLod(J,c,0.).r;}m=max(m,h-t*k.z);if(t<25.){t+=.45;}else{t+=.8;}}return m;}', { H: texture(Ht.texture), J: texture(H2.texture), H4, H5, AV, k }).reach(uv()), 0, 0, 1), S);
    NR.mark(" shade");
    // 3. Wall and ground colours, for tinting the bounced light
    const c = document.createElement('canvas'), q = c.width = 1024; c.height = 1024; const g = c.getContext('2d'), css = (a) => `rgb(${a.map(v => Math.round(Math.min(1, v) * 255)).join()})`; g.fillStyle = css([.105, .115, .055]); g.fillRect(0, 0, q, q); g.scale(q / sx, q / sz); g.translate(-x0, -z0); g.lineCap = g.lineJoin = 'round';
    for (const h of hs) if (!h.wall) { g.fillStyle = css([.17, .15, .12]); g.save(); g.translate(h.x, h.z); g.rotate(h.h); g.fillRect(-h.w / 2 - 4, -h.d / 2 - 4, h.w + 8, h.d + 8); g.restore(); } for (const s of W.streets) { g.strokeStyle = css(s.pave === 'plank' ? [.20, .17, .13] : [.21, .19, .165]); g.lineWidth = s.w * 2 + 1; g.beginPath(); s.pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); }
    for (const h of hs) { const k = h.col || (h.wall ? [.42, .40, .34] : [.55, .50, .41]); g.fillStyle = css(k.map(v => v * .82)); g.save(); g.translate(h.x, h.z); g.rotate(h.h); g.fillRect(-h.w / 2 - .6, -h.d / 2 - .6, h.w + 1.2, h.d + 1.2); g.restore(); }
    const col = new THREE.CanvasTexture(c); col.flipY = false; col.colorSpace = THREE.NoColorSpace; col.generateMipmaps = false; col.minFilter = THREE.LinearFilter;
    NR.mark(" colours");
    // 4. From every grid point look in 60 directions: sky, or a wall or ground lit by the sun and by the previous round
    const vol = () => { const t = new THREE.RenderTarget3D(nx, nz, ny, { type: HF, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, count: 3 }); return t; };
    // The two programs are kept: compiling them again for every change of weather took seconds on WebGL 2
    const keep = mem.look || { old: [0, 1, 2].map(() => texture3D(dummy())), y: uniform(0), sunU: uniform(new THREE.Vector3()), H: texture(Hs.texture), S: texture(S.texture), K: texture(col) }, { old, y, sunU, K } = keep, g2 = grid(old); sunU.value.copy(sunE); keep.H.value = Hs.texture; keep.S.value = S.texture; K.value = col;
    const look = (second) => { const F = NR.glsl(`vec2 uvOf(vec3 p){return (p.xz-box.xy)*box.zw;}float ht(vec3 p){return textureLod(H,uvOf(p),0.).r;}
        vec4 trace(vec3 p,vec3 d){float t0=0.,t=.7,hit=0.;for(int k=0;k<20;k++){vec3 q=p+d*t;vec2 c=uvOf(q);if(min(min(c.x,c.y),min(1.-c.x,1.-c.y))<0.||q.y>75.){break;}if(q.y<ht(q)){hit=1.;break;}t0=t;t*=1.31;}
          if(hit>.5){for(int k=0;k<5;k++){float m=.5*(t0+t);vec3 q=p+d*m;if(q.y<ht(q)){t=m;}else{t0=m;}}}return vec4(t0,t,hit,0.);}
        vec3 nrm(vec3 b){vec2 g=vec2(ht(b-vec3(.8,0.,0.))-ht(b+vec3(.8,0.,0.)),ht(b-vec3(0.,0.,.8))-ht(b+vec3(0.,0.,.8)))/1.6;return normalize(vec3(g.x,1.,g.y));}
        float sunlit(vec3 q,vec3 n){return smoothstep(-.3,.5,q.y-textureLod(S,uvOf(q+vec3(n.x,0.,n.z)*.7)*vec2(1.,AV),0.).r);}`, { H: keep.H, S: keep.S, box: H4, AV });
      const skyOf = (d) => { const c = min(NR.skyAt(vec3(d.x, max(d.y, .02), d.z).normalize()).rgb, vec3(3)); return mix(vec3(c.dot(vec3(.33))), c, .6).mul(1.2); };
      const all = Fn(() => { const p = vec3(O.x.add(uv().x.mul(nx * DX)), y, O.z.add(uv().y.mul(nz * DX))).toVar(), A = vec3(0).toVar(), X = vec3(0).toVar(), Y = vec3(0).toVar(), Z = vec3(0).toVar(), open = float(0).toVar();
        If(p.y.greaterThanEqual(F.ht(p).add(.12)), () => { open.assign(1);
          [[-.70, .30], [-.20, .20], [.15, .15], [.45, .15], [.80, .20]].forEach(([e, w], j) => Loop(12, ({ i }) => { const r = Math.sqrt(1 - e * e), a = float(i).add(.5 * (j % 2) + .25).mul(.5235988), d = vec3(a.cos().mul(r), e, a.sin().mul(r)).toVar(), L = vec3(.20, .19, .16).mul(DAY).toVar(), h = F.trace(p, d).toVar();
            If(h.z.greaterThan(.5), () => { const q = p.add(d.mul(h.x)).toVar(), b = p.add(d.mul(h.y)).toVar(), n = F.nrm(b).toVar(), E = sunU.mul(max(0, n.dot(SUNU))).mul(F.sunlit(q, n)).div(3.14159).toVar();
              E.addAssign(second ? g2.rad(g2.get(q, n), n) : vec3(.34, .37, .42).mul(DAY).mul(n.y.mul(.45).add(.55))); L.assign(mix(K.sample(F.uvOf(b)).level(0).rgb, vec3(.70, .73, .78), NR.wx.snow.mul(smoothstep(.4, .75, n.y))).mul(E)); }).Else(() => { if (e > 0) L.assign(skyOf(d)); });
            const c = L.mul(w / 12).toVar(); A.addAssign(c); X.addAssign(c.mul(d.x)); Y.addAssign(c.mul(d.y)); Z.addAssign(c.mul(d.z)); })); });
        return TSL.mat4(vec4(A, open), vec4(X, Z.r), vec4(Y, Z.g), vec4(0)); })().toVar(); return TSL.outputStruct(all.element(0), all.element(1), all.element(2)); };
    if (!mem.look) { keep.mt = [NR.filler(look(0)), NR.filler(look(1))]; mem.look = keep; } let prev = null; for (let round = 0; round < 2; round++) { const now = round ? mem.G = mem.G || vol() : vol(), mt = keep.mt[round]; if (prev) old.forEach((t, i) => { t.value = prev.textures[i]; });
      for (let j = 0; j < ny; j++) { y.value = lo + (j + .5) * DY; NR.fill(mt, now, j); } if (prev) prev.dispose(); prev = now; }
    live.forEach((t, i) => { t.value = prev.textures[i]; }); shade.value = S.texture; on = true; NR.grid = prev; NR.shade = S; Hs.dispose(); Ht.dispose(); H2.dispose(); col.dispose(); R.shadowMap.enabled = sh;
  };
})();
