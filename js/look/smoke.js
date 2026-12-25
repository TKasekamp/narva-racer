// Chimney smoke, birds and dust.
(function () {
  const U = NR.U, { at } = NR.shapes;

  // Chimney smoke and jackdaws, both moved on the graphics card
  NR.ambient = (scene, stacks, towers, water, more = []) => { // more: stoves lit in winter only
    const { vec2, vec3, vec4, attribute, varying, cameraProjectionMatrix: PM, cameraViewMatrix: VM } = TSL, r = U.rng(12), t = TSL.uniform(0), mesh = (at, n, mat) => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, new THREE.Float32BufferAttribute(at[k], n[k])); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.userData.moves = true; scene.add(m); return m; };
    const Q = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, -.5], [.5, .5], [-.5, .5]], N = 12; const smoke = (stacks) => { const p = [], s = [], cn = []; for (const c of stacks) { const k = r(); for (let i = 0; i < N; i++) { const z = r(); for (const q of Q) { p.push(...c); s.push(i / N, k, z); cn.push(...q); } } } return mesh({ position: p, s, cn }, { position: 3, s: 3, cn: 2 }, sm); };
    const F = NR.glsl(`vec4 rise(vec3 o,vec3 s){float l=fract(s.x+t*(.055+.02*s.y)+s.y);vec3 p=o;p.y+=l*7.+.3;p.x+=l*l*9.+sin(t*.5+s.z*6.+l*4.)*.35*l;p.z+=l*l*4.+cos(t*.4+s.z*9.+l*3.)*.35*l;return vec4(p,l);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
      vec4 puff(vec2 c,float a,float q){float d=length(c)*2.,k=n(c*5.+q*40.)*.6+n(c*11.+q*70.)*.4;return vec4(mix(vec3(.50,.50,.52),vec3(.85,.81,.75),k)*DAY,a*smoothstep(1.,.15,d+k*.55-.15)*(1.+SNW*1.3));}
      vec3 fly(vec3 v,vec3 c,vec3 o){float w=t*(9./o.y+.12)*o.z+o.x,R=o.y+sin(t*.3+o.x*3.)*3.;vec3 p=v*.36;float gl=step(.0,sin(t*.7+o.x*5.)+.35);p.y+=abs(v.x)*sin(t*13.+o.x*7.)*.20*gl+abs(v.x)*.06;vec2 f=vec2(-sin(w),cos(w))*o.z,s=vec2(f.y,-f.x),e=s*p.x-f*p.z;return c+vec3(cos(w)*R+e.x,sin(t*.5+o.x)*1.5+p.y,sin(w)*R+e.y);}`, { t, DAY: NR.wx.day, SNW: NR.wx.snow });
    const sm = new THREE.NodeMaterial(), S = attribute('s', 'vec3'), C = attribute('cn', 'vec2'), R = F.rise(TSL.positionGeometry, S).toVar(), V = VM.mul(vec4(R.xyz, 1)).toVar(); sm.transparent = true; sm.depthWrite = false; sm.fog = false;
    sm.vertexNode = PM.mul(V.add(vec4(C.mul(R.w.mul(3.1).add(.45)), 0, 0))); sm.fragmentNode = F.puff(varying(C), varying(TSL.smoothstep(0, .08, R.w).mul(R.w.oneMinus().pow(1.6)).mul(S.y.mul(.20).add(.18)).mul(V.xyz.length().mul(-.0025).exp())), varying(S.z)); smoke(stacks); let cold = null; NR.wx.follow(scene, (w) => { if (w.snow && !cold && more.length) cold = smoke(more); if (cold) cold.visible = w.snow > 0; });
    const birds = (at, M, col, turn, wide, size) => { const bp = [], bc = [], bo = []; for (let i = 0; i < M; i++) { const c = at[i % at.length], a = [r() * 6.3, turn + r() * wide, r() * 9 - 2]; for (const v0 of [[-.02, 0, -.16], [-.02, 0, .16], [1, 0, .02], [-.02, 0, .16], [-.02, 0, -.16], [-1, 0, .02], [0, .02, -.3], [-.07, .02, .2], [.07, .02, .2]]) { const v = v0.map(q => q * size); bp.push(...v); bc.push(c[0], c[1] + a[2], c[2]); bo.push(a[0], a[1], i % 2 ? 1 : -1); } }
    const bm = new THREE.NodeMaterial(); bm.side = THREE.DoubleSide; bm.fog = false; bm.vertexNode = PM.mul(VM.mul(vec4(F.fly(TSL.positionGeometry, attribute('c', 'vec3'), attribute('o', 'vec3')), 1))); bm.fragmentNode = vec4(vec3(...col).mul(NR.wx.day), 1); mesh({ position: bp, c: bc, o: bo }, { position: 3, c: 3, o: 3 }, bm); }; birds(towers, 34, [.025, .025, .03], 7, 17, 1); birds(water, 26, [.52, .54, .56], 9, 26, 1.5); // jackdaws, gulls
    return (v) => { t.value = v; };
  };

  // Dust: soft round puffs in one draw call
  NR.dust = (scene, n, { color = [.539, .434, .262], rise = .8, fade = 1.1, size = .6, grow = 3.4, alpha = .5 } = {}) => {
    const { vec4, attribute, varying } = TSL, dyn = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; }, P = dyn(4), A = dyn(1), L = Array.from({ length: n }, () => ({ l: 0 })), g = new THREE.InstancedBufferGeometry(); let k = 0, live = false;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('puffAt', P); g.setAttribute('puffA', A); g.instanceCount = n;
    const m = new THREE.NodeMaterial(), a = attribute('puffAt', 'vec4'), c = TSL.positionGeometry.xy; m.transparent = true; m.depthWrite = false; m.fog = false; m.vertexNode = TSL.cameraProjectionMatrix.mul(TSL.cameraViewMatrix.mul(vec4(a.xyz, 1)).add(vec4(c.mul(a.w), 0, 0)));
    m.fragmentNode = vec4(TSL.vec3(...color).mul(NR.wx.day), varying(attribute('puffA', 'float')).mul(varying(c).length().mul(2).oneMinus().clamp(0, 1)).mul(alpha)); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.visible = false; q.userData.moves = true; scene.add(q);
    return {
      puff(x, y, z, a) { const p = L[k = (k + 1) % n]; p.l = 1; p.a = a; p.x = x + (Math.random() - .5) * .4; p.y = y + .2; p.z = z + (Math.random() - .5) * .4; live = true; },
      tick(dt) { if (!live) { q.visible = false; return; } live = false; L.forEach((p, i) => { if (p.l > 0) { p.l -= dt * fade; p.y += dt * rise; live = true; } const f = Math.max(0, p.l); P.setXYZW(i, p.x || 0, p.y || 0, p.z || 0, f ? size + (1 - f) * grow : 0); A.setX(i, f * (p.a || 0)); }); P.needsUpdate = A.needsUpdate = true; q.visible = live; } };
  };
})();
