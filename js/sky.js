// The air: sun, sky, clouds and haze. Everything that depends on weather or time of day starts from the one set of
// numbers below. NR.air.set({...}) changes any of them and redraws what follows from it: the sky picture, the haze
// colour and the reflections. (Baked sky light and shadows follow the sun too: see setAir in game.js.)
// The sky is worked out as a panorama, a strip at a time while the game runs, so that clouds can have real volume.
// The dome, the river, the baked light, paint and glass all read that same picture.
(function () {
  const { vec2, vec3, vec4, float, uniform, uv, texture, texture3D, positionWorld, positionLocal, cameraPosition, Fn } = TSL, V3 = (...a) => new THREE.Vector3(...a);
  const now = { // a dry afternoon in summer
    sun: [-.62, .56, .55],                       // direction to the sun: x east, y up, z south
    light: 5.6, lightColor: [1, .716, .423],     // direct sunlight on the ground
    haze: .62, sky: .92, tint: [1, 1, 1],          // dust and damp in the air, brightness and colour of the sky
    cover: .54, base: 1250, top: 2650, dense: 1, // clouds: share of the sky, height of foot and top in metres, thickness
    cloudLight: [2.25, 2.05, 1.78], cloudShade: [.40, .46, .57], cirrus: .5,
    wind: [11, 4],                               // metres a second at cloud height
    fog: .00012, mist: .00022, mistTop: 9,        // share lost per metre everywhere, extra low over the river, height of that layer
    veil: [0, 0, 0, 0],                          // a grey sheet over the whole sky: colour, and how much of the blue it hides
    street: null,                                // brightness of the street in reflections; from the sunlight if not given
  };
  const clear = NR.airClear = { ...now }, all = (v) => uniform(v).setGroup(TSL.renderGroup); // read by things that are not refreshed one by one, see lod.js
  const dir = V3(0, 1, 0), u = { S: all(V3(0, 1, 0)), CL: uniform(new THREE.Vector4()), CX: uniform(new THREE.Vector4()), HZ: uniform(new THREE.Vector2()), TN: uniform(V3()), SC: uniform(V3()), AC: uniform(V3()), VL: uniform(new THREE.Vector4()), dr: uniform(new THREE.Vector2()), FG: all(V3()), sd: uniform(0) };

  // Tiling noise for the clouds: x billows, y and z finer billows, w soft noise
  const NOISE = `float h3(vec3 a){vec3 p=fract(a*vec3(.1031,.1030,.0973)+.13);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z*13.7);}
    float vn(vec3 a,float n){vec3 q=a*n,i=floor(q),f=fract(q);f=f*f*(3.-2.*f);vec3 e=mod(i+1.,vec3(n));i=mod(i,vec3(n));
      return mix(mix(mix(h3(i),h3(vec3(e.x,i.y,i.z)),f.x),mix(h3(vec3(i.x,e.y,i.z)),h3(vec3(e.x,e.y,i.z)),f.x),f.y),mix(mix(h3(vec3(i.x,i.y,e.z)),h3(vec3(e.x,i.y,e.z)),f.x),mix(h3(vec3(i.x,e.y,e.z)),h3(e),f.x),f.y),f.z);}
    float wo(vec3 a,float n){vec3 q=a*n,i=floor(q),f=fract(q);float m=9.;for(int x=-1;x<=1;x++){for(int y=-1;y<=1;y++){for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z)),c=mod(i+g,vec3(n)),r=g+vec3(h3(c+1.7),h3(c+31.1),h3(c+57.3))-f;m=min(m,dot(r,r));}}}return 1.-clamp(sqrt(m),0.,1.);}
    vec4 cell(vec3 p){float s=vn(p,4.)*.5+vn(p,8.)*.28+vn(p,16.)*.14+vn(p,32.)*.08,w=wo(p,4.)*.6+wo(p,8.)*.27+wo(p,16.)*.13;return vec4(clamp((s-.32)/.42,0.,1.)*.42+w*.62,wo(p,12.)*.62+wo(p,24.)*.38,wo(p,28.),s);}`;

  const PANO = `vec3 dirOf(vec2 q){float e=q.y*q.y*1.5708,a=(q.x-.5)*6.283185;return vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a));}
    float reach(float y,float H){float q=6371000.*y;return sqrt(q*q+12742000.*H)-q;}
    float slant(float h,float c,float H){float z=acos(clamp(c,-1.,1.))*57.2958;return H*exp(-h/H)/(max(c,0.)+.15*pow(max(93.885-z,.6),-1.253));}
    float hg(float m,float g){return .0796*(1.-g*g)/pow(max(1.+g*g-2.*g*m,.001),1.5);}
    vec3 atm(vec3 v){float y=max(v.y,0.),L=reach(y,60000.),oR=0.,oM=0.,m=dot(v,S);vec3 bR=vec3(.0000058,.0000135,.0000331),bO=vec3(.0000013,.0000038,.0000002),sR=vec3(0.),sM=vec3(0.);float bM=HZ.x*.00001;
      for(int i=0;i<18;i++){float a=(float(i)+.5)/18.,t=L*a*a,dl=L*2.*a/18.,h=t*y+t*t/12742000.,dR=exp(-h/8000.)*dl,dM=exp(-h/1200.)*dl;oR+=dR*.5;oM+=dM*.5;
        vec3 tr=exp(-(bR*(oR+slant(h,S.y,8000.))+bO*(oR+slant(h,S.y,8000.))+vec3(bM*1.1*(oM+slant(h,S.y,1200.)))));sR+=tr*dR;sM+=tr*dM;oR+=dR*.5;oM+=dM*.5;}
      return mix((sR*bR*(.0597*(1.+m*m)+.055)+sM*bM*(hg(m,.74)*.8+.045))*HZ.y*TN,VL.xyz,VL.w);}`;
  const CLOUD = `float dens(vec3 p,float fine){float h=(p.y-CL.x)/(CL.y-CL.x);if(h<0.||h>1.){return 0.;}vec2 q=p.xz+dr;
      float w=textureLod(V,vec3(q.x/31000.,.31,q.y/31000.),0.).w,b=textureLod(V,vec3(q.x/6000.,p.y/5200.,q.y/6000.),0.).x;
      float c=clamp(CL.z+(w-.5)*1.5*(1.-CL.z*.6),0.,1.),top=smoothstep(1.,.25,h/(.35+.65*c)),d=b*smoothstep(0.,.10,h)*(.35+.65*top)-(1.-c*.86);if(top<=0.||d<=0.){return 0.;}
      if(fine>.5){float e=textureLod(V,vec3(q.x/1500.,p.y/1300.,q.y/1500.),0.).y,f=textureLod(V,vec3(q.y/520.,p.y/480.,q.x/520.),0.).y;d-=(1.-(e*.65+f*.35))*.30*(1.-clamp(d*2.2,0.,1.));}
      return clamp(d*6.5,0.,1.)*CL.w;}
    vec4 paint(vec2 q,vec2 fc){vec3 v=dirOf(q);float y=max(v.y,.0015),m=dot(v,S);vec3 sky=atm(v),c=sky;float T=1.;
      if(CX.x>.01){float t=reach(y,8600.);vec2 a=v.xz*t+dr*1.4;float s=textureLod(V,vec3(a.x/46000.,.7,a.y/30000.),0.).w,f=textureLod(V,vec3((a.x+a.y*.5)/21000.,.2,(a.y*.9-a.x*.3)/5200.+s*.35),0.).w,g=textureLod(V,vec3(a.x/9000.,.5,a.y/2600.),0.).w;
        float k=smoothstep(.43,.80,s*.55+f*.45+(g-.5)*.22)*CX.x*exp(-t/90000.)*.75;c=mix(c,SC*(.52+hg(m,.6)*1.5)+AC*.25,k);T*=1.-k*.8;}
      float ta=reach(y,CL.x),tb=min(reach(y,CL.y),ta+10000.),st=(tb-ta)/40.,j=fract(52.98*fract(dot(fc,vec2(.0671,.00584)))+sd),K=1.;vec3 L=vec3(0.);float ph=.55+hg(m,.70)*2.6+hg(m,-.25)*2.2,first=ta;
      for(int i=0;i<40;i++){float t=ta+(float(i)+j)*st;vec3 p=vec3(v.x*t,t*v.y+t*t/12742000.,v.z*t);float d=dens(p,1.);
        if(d>.003){float o=dens(p+S*70.,1.)*110.+dens(p+S*210.,0.)*190.+dens(p+S*480.,0.)*330.+dens(p+S*980.,0.)*600.;
          float lit=exp(-o*.0085)*.72+exp(-o*.0017)*.28,h=(p.y-CL.x)/(CL.y-CL.x),pw=1.-.45*exp(-d*7.),a=1.-exp(-d*.0105*min(st,260.));L+=K*a*(SC*lit*ph*pw+AC*(.42+.75*h));if(K>.98){first=t;}K*=1.-a;if(K<.02){break;}}}
      float far=exp(-first/42000.);c=c*mix(1.,K,far)+(L+0.)*far;T*=mix(1.,K,far);return vec4(min(c,vec3(12.)),T);}`;

  const HF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, W = 3072, H = 800, PARTS = 96;
  const blank = new THREE.DataTexture(new Uint8Array([140, 150, 165, 255]), 1, 1); blank.needsUpdate = true; const tA = texture(blank), tB = texture(blank), mixAB = uniform(0);
  // Radiance of the sky in a direction, with clouds; w = how much of the sun comes through
  const uvOf = (d) => vec2(TSL.atan(d.z, d.x).div(2 * Math.PI).add(.5), d.y.clamp(0, 1).asin().div(Math.PI / 2).sqrt());
  NR.skyAt = (d) => { const q = uvOf(d).toVar(); return TSL.mix(tA.sample(q).level(0), tB.sample(q).level(0), mixAB); };
  // Haze: colour of the horizon in the direction of view, kept as a small round map so that it costs one look-up
  const hazeRT = new THREE.RenderTarget(64, 64, HF), hazeT = texture(hazeRT.texture);
  NR.hazeIn = (d) => hazeT.sample(d.xz.div(d.xz.length().max(.001)).mul(.46).add(.5)).level(0).rgb;
  NR.hazeAt = (p) => { const r = p.sub(cameraPosition), l = r.length(), a = cameraPosition.y.max(0).div(u.FG.z).negate().exp(), b = p.y.max(0).div(u.FG.z).negate().exp(), dy = p.y.sub(cameraPosition.y).div(u.FG.z).toVar(), low = TSL.select(dy.abs().lessThan(.01), a, a.sub(b).div(dy)).abs(); return l.mul(u.FG.x.add(u.FG.y.mul(low))).negate().exp().oneMinus(); };
  NR.hazed = (c, p) => TSL.mix(c, NR.hazeIn(p.sub(cameraPosition)), NR.hazeAt(p));

  // What paint, chrome and window glass reflect: sky above a skyline of house fronts and wet stone
  const STREET = `float h(vec2 a){vec2 p=fract(a*vec2(.1031,.1030)+.37);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*17.17);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
    vec3 street(vec3 v,vec3 sk){float a=atan(v.z,v.x),i=floor(a*5.5),top=.10+.16*h(vec2(i,3.)),k=h(vec2(i,8.));vec3 c=min(sk,vec3(3.));c=mix(vec3(dot(c,vec3(.33))),c,.55);float sun=(.45+.75*max(0.,-dot(normalize(vec2(v.x,v.z)),normalize(S.xz))))*LV;
      vec3 w=mix(vec3(.40,.34,.25),vec3(.50,.46,.40),k)*sun;vec2 g=fract(vec2(a*22.,v.y*17.));w*=1.-.6*step(.3,g.x)*step(g.x,.62)*step(.25,g.y)*step(g.y,.75);if(v.y>top*.72){w=vec3(.24,.115,.07)*sun;}c=mix(c,w,1.-smoothstep(top-.012,top+.012,v.y));vec3 gr=vec3(.17,.155,.135)*(.7+.6*n(v.xz/max(.02,-v.y)*3.))*LV;c=mix(c,gr,1.-smoothstep(-.03,.0,v.y));return c*1.2;}`;

  NR.sky = (R, scene, first) => { // first: settings to start with, if not those above
    const N = 96, vol = new THREE.RenderTarget3D(N, N, N, { type: THREE.UnsignedByteType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }), z = uniform(0); vol.texture.wrapS = vol.texture.wrapT = vol.texture.wrapR = THREE.RepeatWrapping;
    { const m = NR.filler(NR.glsl(NOISE, {}).cell(vec3(uv(), z))); for (let i = 0; i < N; i++) { z.value = (i + .5) / N; NR.fill(m, vol, i); } m.dispose(); }
    const n3 = texture3D(vol.texture), F = NR.glsl(PANO + CLOUD, { ...u, V: { sample: (v) => ({ level: () => n3.sample(v).level(0) }) } }), G = NR.glsl(PANO, u), pic = () => { const t = new THREE.RenderTarget(W, H, HF); t.texture.wrapS = THREE.RepeatWrapping; return t; };
    let from = pic(), to = pic(), next = pic(), part = 0; const paint = NR.filler(F.paint(uv(), TSL.screenCoordinate.xy)), hz = NR.filler(Fn(() => { const p = uv().sub(.5).toVar(); return vec4(G.atm(vec3(p.x, p.length().mul(.05), p.y).normalize()), 1); })());
    const strip = (i) => { const a = R.autoClear, w = W / PARTS; next.scissor.set(i * w, 0, w, H); next.scissorTest = true; R.autoClear = false; NR.fill(paint, next); R.autoClear = a; next.scissorTest = false; }, wind = new THREE.Vector2(), off = new THREE.Vector2(); // off: how far the clouds have moved
    const mat = (node) => { const m = new THREE.NodeMaterial(); m.side = THREE.BackSide; m.depthWrite = false; m.fog = false; m.fragmentNode = node; return m; }, d = positionWorld.sub(cameraPosition).normalize();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 20), mat(Fn(() => { const c = NR.skyAt(d).toVar(), m = d.dot(u.S).max(0).toVar(); // disc and glow on top of the picture
      return vec4(c.rgb.add(vec3(1, .86, .64).mul(m.pow(1400).mul(3).add(TSL.smoothstep(.99988, .99994, m).mul(70))).mul(c.a.mul(c.a)).mul(sunK)), 1); })())), sunK = uniform(1);
    mesh.renderOrder = 5; /* after the town, so that hidden sky costs nothing */ mesh.frustumCulled = false; mesh.userData.noBake = mesh.userData.moves = true; mesh.layers.enable(1); scene.add(mesh);
    const LV = uniform(1), room = new THREE.Scene(), E = NR.glsl(STREET, { S: u.S, LV }); room.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), mat(Fn(() => { const v = positionLocal.normalize(); return vec4(E.street(v, NR.skyAt(v).rgb), 1); })())));
    const pm = new THREE.PMREMGenerator(R); let env = null; scene.fogNode = TSL.fog(NR.hazeIn(positionWorld.sub(cameraPosition)), NR.hazeAt(positionWorld));
    const swap = () => { const t = from; from = to; to = next; next = t; tA.value = from.texture; tB.value = to.texture; mixAB.value = 0; part = 0; u.sd.value = (u.sd.value + .618) % 1; u.dr.value.copy(off).negate(); };
    const air = NR.air = {
      now, dir, uniforms: u,
      set(o = {}) {
        Object.assign(now, o); dir.set(...now.sun).normalize(); u.S.value.copy(dir); u.CL.value.set(now.base, now.top, now.cover, now.dense); u.CX.value.set(now.cirrus, 0, 0, 0); u.HZ.value.set(now.haze, 15.5 * now.sky); u.TN.value.set(...now.tint); u.SC.value.set(...now.cloudLight); u.AC.value.set(...now.cloudShade); u.FG.value.set(now.fog, now.mist, now.mistTop); u.VL.value.set(...now.veil);
        wind.set(...now.wind); LV.value = now.street ?? Math.min(1.2, .25 + .134 * now.light); sunK.value = Math.min(1, now.light / 3); NR.fill(hz, hazeRT); for (let k = 0; k < 2; k++) { for (let i = 0; i < PARTS; i++) strip(i); swap(); }
        env = pm.fromScene(room, 0, .1, 100, env ? { renderTarget: env } : {}); NR.envMap = env.texture;
      },
      tick(dt) { off.addScaledVector(wind, dt); strip(part++); mixAB.value = part / PARTS; if (part === PARTS) swap(); },
    };
    air.set(first); return { mesh };
  };
})();
