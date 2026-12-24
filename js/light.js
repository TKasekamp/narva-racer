// Light in the streets. The sun stands still, so sky light and light bounced off walls and ground are worked out
// once at start-up, on the graphics card, for a grid of points through the whole town. Materials then read the grid.
// Sun shadows: a sharp map near the car whose edges soften with distance, and one map of "how high does the shade
// reach here" for everything further away.
(function () {
  const DX = 3, DY = 2.3, HR = .5; // grid spacing across and up, height map cell; metres
  const u = { nrA: { value: null }, nrB: { value: null }, nrC: { value: null }, nrS: { value: null }, nrO: { value: new THREE.Vector3() }, nrI: { value: new THREE.Vector3(1, 1, 1) }, nrH: { value: new THREE.Vector4() }, nrOn: { value: 0 }, nrSun: { value: new THREE.Vector3(0, 1, 0) } };
  NR.lightUniforms = u;

  // Every standard material gets the light uniforms, whatever else its own onBeforeCompile does
  const P = THREE.MeshStandardMaterial.prototype;
  Object.defineProperty(P, 'onBeforeCompile', { configurable: true, get() { const f = this._obc, w = (s, r) => { Object.assign(s.uniforms, u); if (f) f(s, r); }; w.toString = () => f ? f.toString() : ''; return w; }, set(f) { this._obc = f; } });
  P.customProgramCacheKey = function () { return this._obc ? this._obc.toString() : ''; };

  // Grid: A = mean radiance + "is this point in open air"; B, C = its direction, per colour (blue of z is rebuilt from red and green)
  const GRID = `uniform highp sampler3D nrA,nrB,nrC;uniform vec3 nrO,nrI;
    struct Nr{vec4 a,b,c;};
    Nr nrAt(vec3 p){vec3 q=((p-nrO)*nrI).xzy;return Nr(texture(nrA,q),texture(nrB,q),texture(nrC,q));}
    // Points inside houses are empty; near walls the filter mixes them in, so divide by the share that is open air
    Nr nrGet(vec3 p,vec3 g){Nr r=nrAt(p+g*1.3);if(r.a.a<.12){Nr e=nrAt(p+g*2.6+vec3(0.,1.8,0.));if(e.a.a>.02)r=e;else if(r.a.a<.02)r=Nr(vec4(.10,.11,.12,1.),vec4(0.),vec4(0.));}float k=1./r.a.a;r.a*=k;r.b*=k;r.c*=k;return r;}
    vec3 nrRad(Nr r,vec3 n){vec3 z=vec3(r.b.a,r.c.a,2.*r.c.a-r.b.a);return max(r.a.rgb*.12,r.a.rgb+2.*(r.b.rgb*n.x+r.c.rgb*n.y+z*n.z));}`; // irradiance / pi

  const C = THREE.ShaderChunk;
  C.envmap_physical_pars_fragment += `
#if defined(USE_ENVMAP) && defined(STANDARD)
#define NR_LIGHT
${GRID}
uniform sampler2D nrS;uniform vec4 nrH;uniform float nrOn;uniform vec3 nrSun;
vec3 nrWorld(){return cameraPosition+inverseTransformDirection(-vViewPosition,viewMatrix)*length(vViewPosition);}
float nrInside(vec3 p){vec2 q=(p.xz-nrO.xz)*nrI.xz;vec2 e=min(q,1.-q);return nrOn*smoothstep(0.,.03,min(e.x,e.y));}
float nrFar(vec3 p,vec3 g){vec3 q=p+g*.9;vec2 c=(q.xz-nrH.xy)*nrH.zw;if(min(min(c.x,c.y),min(1.-c.x,1.-c.y))<0.||nrOn<.5)return 1.;
  float s=0.;for(int i=0;i<4;i++){vec2 o=vec2(i==0?-.35:i==1?.35:0.,i==2?-.35:i==3?.35:0.);s+=smoothstep(-.35,.45,q.y-texture2D(nrS,c+o*nrH.zw).r);}return s*.25;}
#endif`;
  C.lights_fragment_maps = C.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', `
#ifdef NR_LIGHT
  vec3 nrP=nrWorld(),nrG=inverseTransformDirection(normalize(nonPerturbedNormal),viewMatrix),nrN=inverseTransformDirection(geometryNormal,viewMatrix);float nrW=nrInside(nrP);Nr nrL=nrGet(nrP,nrG);
  iblIrradiance+=mix(getIBLIrradiance(geometryNormal),PI*nrRad(nrL,nrN)*envMapIntensity,nrW);
#else
  iblIrradiance+=getIBLIrradiance(geometryNormal);
#endif`) + `
#if defined(NR_LIGHT) && defined(RE_IndirectSpecular)
  { vec3 r=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix),l=nrRad(nrL,r),e=textureCubeUV(envMap,r,1.).rgb;
    vec3 k=clamp(l/max(e,vec3(.01)),.04,1.5);k=mix(vec3(1.),mix(vec3(dot(k,vec3(.33))),k,.6),nrW);radiance*=k;
#ifdef USE_CLEARCOAT
    clearcoatRadiance*=k;
#endif
  }
#endif`;
  // Near shadows: find what blocks the sun and how far away it is, then blur by that distance
  const at = C.shadowmap_pars_fragment.indexOf('float getShadow('), stop = C.shadowmap_pars_fragment.indexOf('vec2 cubeToUV');
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.slice(0, at) + `
float getShadow(sampler2D shadowMap,vec2 size,float bias,float radius,vec4 sc){
  vec3 c=sc.xyz/sc.w;c.z+=bias;float edge=max(abs(c.x-.5),abs(c.y-.5)),far=1.;
#ifdef NR_LIGHT
  vec3 g=inverseTransformDirection(normalize(vNormal),viewMatrix);
#ifdef DOUBLE_SIDED
  g*=gl_FrontFacing?1.:-1.;
#endif
  if(dot(g,nrSun)<-.25)return 0.; // turned well away from the sun
  float w=smoothstep(.43,.495,edge);if(w>0.)far=nrFar(nrWorld(),g);if(w>=1.||c.z>1.)return far;
#else
  float w=0.;if(edge>.5||c.z>1.)return 1.;
#endif
  float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,cs=cos(an),sn=sin(an);mat2 R=mat2(cs,sn,-sn,cs);
  float WIDE=radius,b=0.,n=0.; // radius carries the shadow map's width in metres; its depth range is 399 m
  for(int i=0;i<8;i++){float r=sqrt((float(i)+.5)/8.),t=float(i)*2.39996;float d=unpackRGBAToDepth(texture2D(shadowMap,c.xy+R*vec2(cos(t),sin(t))*r*.55/WIDE));if(d<c.z){b+=d;n+=1.;}}
  if(n<.5)return mix(1.,far,w);if(n>7.5)return far*w;
  float gap=(c.z-b/n)*399.,rad=clamp(gap*.020,.030,.55)/WIDE,s=0.;
  for(int i=0;i<14;i++){float r=sqrt((float(i)+.5)/14.),t=float(i)*2.39996;s+=step(c.z,unpackRGBAToDepth(texture2D(shadowMap,c.xy+R*vec2(cos(t),sin(t))*r*rad)));}
  return mix(s/14.,far,w);
}
` + (stop > 0 ? C.shadowmap_pars_fragment.slice(stop) : '\n#endif');

  // ---------- the bake ----------
  NR.bakeLight = (R, W, SUN, sunE) => {
    const hs = W.solidClaims, m = 34, x0 = Math.min(...hs.map(h => h.x)) - m, x1 = Math.max(...hs.map(h => h.x)) + m, z0 = Math.min(...hs.map(h => h.z)) - m, z1 = Math.max(...hs.map(h => h.z)) + m, sx = x1 - x0, sz = z1 - z0;
    let lo = 1e9, hi = -1e9; for (const h of hs) { const y = W.ground(h.x, h.z); lo = Math.min(lo, y); hi = Math.max(hi, y); } lo = Math.max(-1, lo - 5);
    const nx = Math.ceil(sx / DX), nz = Math.ceil(sz / DX), ny = Math.min(28, Math.ceil((hi + 20 - lo) / DY)), hw = Math.min(4096, Math.ceil(sx / HR)), hh = Math.min(4096, Math.ceil(sz / HR)), box = new THREE.Vector4(x0, z0, 1 / sx, 1 / sz), HF = THREE.HalfFloatType, keep = R.getRenderTarget(), ac = R.autoClear, sh = R.shadowMap.enabled; R.autoClear = true; R.shadowMap.enabled = false;
    const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: HF, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
    // 1. The town seen from straight above, as heights: once without and once with trees
    const top = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { box: { value: box } }, vertexShader: 'uniform vec4 box;varying float y;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;y=p.y;gl_Position=vec4((p.xz-box.xy)*box.zw*2.-1.,1.-2.*(p.y+60.)/300.,1.);}', fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(y,0.,0.,1.);}' });
    const cam = new THREE.Camera(), heights = (list) => { const s = new THREE.Scene(), t = rt(hw, hh, { depthBuffer: true }); for (const o of list) { o.updateMatrixWorld(true); o.traverse(q => { if (!q.isMesh || q.material.isShaderMaterial) return; let k; if (q.isInstancedMesh) { k = new THREE.InstancedMesh(q.geometry, top, 1); k.instanceMatrix = q.instanceMatrix; k.count = q.count; } else k = new THREE.Mesh(q.geometry, top); k.matrixAutoUpdate = false; k.matrix.copy(q.matrixWorld); k.frustumCulled = false; s.add(k); }); } const cc = R.getClearColor(new THREE.Color()).clone(), ca = R.getClearAlpha(); R.setClearColor(0, 1); R.setRenderTarget(t); R.render(s, cam); R.setClearColor(cc, ca); return t; };
    const Hs = heights(W.solids), Ht = heights([...W.solids, ...W.treeMeshes]);
    const scn = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scn.add(quad);
    const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', mat = (f, un, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'precision highp float;varying vec2 v;' + f, uniforms: un, depthTest: false, depthWrite: false, ...o }), gl = R.getContext();
    // drawn in strips, so that a slow graphics card is never blocked for long by a single call
    const draw = (mt, t, layer = 0, strips = 1) => { quad.material = mt; const h = t.height; for (let i = 0; i < strips; i++) { const a = Math.floor(h * i / strips), b = Math.floor(h * (i + 1) / strips); t.scissorTest = strips > 1; t.scissor.set(0, a, t.width, b - a); R.setRenderTarget(t, layer); R.render(scn, cam); if (strips > 1) gl.flush(); } t.scissorTest = false; };
    // 2. How high the shade reaches above every spot
    const flat = Math.hypot(SUN.x, SUN.z), S = rt(hw, hh); draw(mat('uniform sampler2D H;uniform vec4 box;uniform vec3 k;void main(){float m=-60.,t=1.;for(int i=0;i<190;i++){vec2 c=v+k.xy*t*box.zw;if(min(min(c.x,c.y),min(1.-c.x,1.-c.y))<0.)break;m=max(m,texture2D(H,c).r-t*k.z);t+=t<25.?.45:.8;}gl_FragColor=vec4(m,0.,0.,1.);}', { H: { value: Ht.texture }, box: { value: box }, k: { value: new THREE.Vector3(SUN.x / flat, SUN.z / flat, SUN.y / flat) } }), S, 0, 6);
    // 3. Wall and ground colours, for tinting the bounced light
    const c = document.createElement('canvas'), q = c.width = 1024; c.height = 1024; const g = c.getContext('2d'), css = (a) => `rgb(${a.map(v => Math.round(Math.min(1, v) * 255)).join()})`; g.fillStyle = css([.105, .115, .055]); g.fillRect(0, 0, q, q); g.scale(q / sx, q / sz); g.translate(-x0, -z0); g.lineCap = g.lineJoin = 'round';
    for (const h of hs) if (!h.wall) { g.fillStyle = css([.17, .15, .12]); g.save(); g.translate(h.x, h.z); g.rotate(h.h); g.fillRect(-h.w / 2 - 4, -h.d / 2 - 4, h.w + 8, h.d + 8); g.restore(); } for (const s of W.streets) { g.strokeStyle = css(s.pave === 'plank' ? [.20, .17, .13] : [.21, .19, .165]); g.lineWidth = s.w * 2 + 1; g.beginPath(); s.pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); }
    for (const h of hs) { const k = h.col || (h.wall ? [.42, .40, .34] : [.55, .50, .41]); g.fillStyle = css(k.map(v => v * .82)); g.save(); g.translate(h.x, h.z); g.rotate(h.h); g.fillRect(-h.w / 2 - .6, -h.d / 2 - .6, h.w + 1.2, h.d + 1.2); g.restore(); }
    const col = new THREE.CanvasTexture(c); col.flipY = false; col.generateMipmaps = false; col.minFilter = THREE.LinearFilter;
    // 4. From every grid point look in 60 directions: sky, or a wall or ground lit by the sun and by the previous round
    const vol = () => [0, 1, 2].map(() => { const t = new THREE.WebGL3DRenderTarget(nx, nz, ny); Object.assign(t.texture, { type: HF, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); t.depthBuffer = false; return t; });
    const O = new THREE.Vector3(x0, lo, z0), I = new THREE.Vector3(1 / (nx * DX), 1 / (ny * DY), 1 / (nz * DX)), un = { nrA: { value: null }, nrB: { value: null }, nrC: { value: null }, nrO: { value: O }, nrI: { value: I }, H: { value: Hs.texture }, S: { value: S.texture }, K: { value: col }, box: { value: box }, s: { value: SUN }, sunE: { value: sunE }, y: { value: 0 }, second: { value: 0 } };
    const look = mat(`layout(location=0) out vec4 oA;layout(location=1) out vec4 oB;layout(location=2) out vec4 oC;uniform vec3 s,sunE;uniform sampler2D H,S,K;uniform vec4 box;uniform float y,second;const float disc=0.;
      ${NR.SKY.slice(NR.SKY.indexOf('float h('))}${GRID}
      vec2 uvOf(vec3 p){return (p.xz-box.xy)*box.zw;}float ht(vec3 p){return texture(H,uvOf(p)).r;}
      vec3 sk(vec3 d){d.y=max(d.y,.02);vec3 c=min(sky(normalize(d)),vec3(3.));return mix(vec3(dot(c,vec3(.33))),c,.6)*1.2;}
      void main(){vec3 p=vec3(nrO.x+gl_FragCoord.x*${DX.toFixed(1)},y,nrO.z+gl_FragCoord.y*${DX.toFixed(1)});oA=oB=oC=vec4(0.);if(p.y<ht(p)+.12)return;vec3 A=vec3(0.),X=A,Y=A,Z=A;
        for(int j=0;j<5;j++){float e=j==0?-.70:j==1?-.20:j==2?.15:j==3?.45:.80,w=(j==0?.30:j==1?.20:j==4?.20:.15)/12.,r=sqrt(1.-e*e);
          for(int i=0;i<12;i++){float a=(float(i)+.5*float(j%2)+.25)*.5235988;vec3 d=vec3(cos(a)*r,e,sin(a)*r),L;float t0=0.,t=.7;bool hit=false;
            for(int k=0;k<20;k++){vec3 q=p+d*t;vec2 c=uvOf(q);if(min(min(c.x,c.y),min(1.-c.x,1.-c.y))<0.||q.y>75.)break;if(q.y<ht(q)){hit=true;break;}t0=t;t*=1.31;}
            if(!hit)L=d.y>0.?sk(d):vec3(.20,.19,.16);
            else{for(int k=0;k<5;k++){float m=.5*(t0+t);vec3 q=p+d*m;if(q.y<ht(q))t=m;else t0=m;}
              vec3 q=p+d*t0,b=p+d*t;vec2 g=vec2(ht(b-vec3(.8,0.,0.))-ht(b+vec3(.8,0.,0.)),ht(b-vec3(0.,0.,.8))-ht(b+vec3(0.,0.,.8)))/1.6;vec3 n=normalize(vec3(g.x,1.,g.y));
              float lit=smoothstep(-.3,.5,q.y-texture(S,uvOf(q+vec3(n.x,0.,n.z)*.7)).r);vec3 E=sunE*max(0.,dot(n,s))*lit/3.14159;
              E+=second>.5?nrRad(nrGet(q,n),n):vec3(.34,.37,.42)*(.55+.45*n.y);L=texture(K,uvOf(b)).rgb*E;}
            A+=L*w;X+=L*d.x*w;Y+=L*d.y*w;Z+=L*d.z*w;}}
        oA=vec4(A,1.);oB=vec4(X,Z.r);oC=vec4(Y,Z.g);}`, un, { glslVersion: THREE.GLSL3 });
    const slice = new THREE.WebGLMultipleRenderTargets(nx, nz, 3, { type: HF, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), copy = mat('uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v);}', { t: { value: null } });
    let prev = null; for (let round = 0; round < 2; round++) { const now = vol(); if (prev) { un.second.value = 1; un.nrA.value = prev[0].texture; un.nrB.value = prev[1].texture; un.nrC.value = prev[2].texture; } else { const e = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); e.needsUpdate = true; un.nrA.value = un.nrB.value = un.nrC.value = e; }
      for (let k = 0; k < ny; k++) { un.y.value = lo + (k + .5) * DY; draw(look, slice, 0, 3); for (let i = 0; i < 3; i++) { copy.uniforms.t.value = slice.texture[i]; draw(copy, now[i], k); } } if (prev) prev.forEach(t => t.dispose()); prev = now; }
    u.nrA.value = prev[0].texture; u.nrB.value = prev[1].texture; u.nrC.value = prev[2].texture; u.nrS.value = S.texture; u.nrO.value.copy(O); u.nrI.value.copy(I); u.nrH.value.copy(box); u.nrOn.value = 1; u.nrSun.value.copy(SUN);
    Hs.dispose(); Ht.dispose(); slice.dispose(); col.dispose(); R.setRenderTarget(keep); R.autoClear = ac; R.shadowMap.enabled = sh;
  };
})();
