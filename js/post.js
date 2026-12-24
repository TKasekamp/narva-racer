// Sky, image-based lighting and the camera effects: ambient occlusion, bloom, motion blur, film tone curve.
(function () {
  const SKY = `varying vec3 d;uniform vec3 s;uniform float disc;
    float h(vec2 p){p=fract(p*vec2(.1031,.1030)+.37);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*17.17);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float F(vec2 p){float a=.5,r=0.;for(int i=0;i<7;i++){r+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return r;}
    vec3 sky(vec3 v){float y=max(v.y,0.),m=max(dot(v,s),0.);vec3 c=mix(vec3(.78,.80,.82),vec3(.13,.27,.56),pow(y,.42));c=mix(c,vec3(1.35,1.02,.68),pow(m,5.)*(1.-y)*.55);
      vec2 p=v.xz/(y+.09)*.85;float w=F(p*.7+4.),k=F(p+w*1.3),lit=F(p+w*1.3+s.xz*.16);float cov=smoothstep(.47,.74,k)*smoothstep(.0,.16,y);
      vec3 cl=mix(vec3(.50,.53,.60),vec3(1.65,1.52,1.36),clamp(.62+(k-lit)*3.4-(k-.55)*.9,0.,1.));cl+=vec3(1.3,1.,.7)*pow(m,10.)*(1.-cov*.7)*.7;c=mix(c,cl,cov*.93);
      c+=vec3(1.,.82,.58)*(pow(m,90.)*.9+pow(m,900.)*3.)*(1.-cov*.75);c+=disc*vec3(1.,.9,.72)*smoothstep(.99985,.99995,m)*60.*(1.-cov*.9);return c;}`;
  NR.SKY = SKY; const SV = 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  NR.sky = (SUN) => {
    const mat = (disc, extra) => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: SUN }, disc: { value: disc } }, vertexShader: SV, fragmentShader: SKY + (extra || 'void main(){gl_FragColor=vec4(sky(normalize(d)),1.);}') });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(2500, 32, 20), mat(1)); mesh.renderOrder = -1;
    // What paint, chrome and window glass reflect: sky above a skyline of house fronts and wet stone
    const env = new THREE.Scene(); env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), mat(0, `void main(){vec3 v=normalize(d);float a=atan(v.z,v.x),i=floor(a*5.5),top=.10+.16*h(vec2(i,3.)),k=h(vec2(i,8.));vec3 c=min(sky(v),vec3(3.));c=mix(vec3(dot(c,vec3(.33))),c,.55);float sun=.45+.75*max(0.,-dot(normalize(vec2(v.x,v.z)),normalize(s.xz)));
      vec3 w=mix(vec3(.40,.34,.25),vec3(.50,.46,.40),k)*sun;vec2 g=fract(vec2(a*22.,v.y*17.));w*=1.-.6*step(.3,g.x)*step(g.x,.62)*step(.25,g.y)*step(g.y,.75);if(v.y>top*.72)w=vec3(.24,.115,.07)*sun;c=mix(c,w,1.-smoothstep(top-.012,top+.012,v.y));vec3 gr=vec3(.17,.155,.135)*(.7+.6*n(v.xz/max(.02,-v.y)*3.));c=mix(c,gr,1.-smoothstep(-.03,.0,v.y));gl_FragColor=vec4(c*1.2,1.);}`)));
    return { mesh, env: (r) => { const p = new THREE.PMREMGenerator(r), t = p.fromScene(env, 0, .1, 100).texture; p.dispose(); return t; } };
  };

  const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  NR.Post = function (R) {
    const scn = new THREE.Scene(), oc = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scn.add(quad);
    const mk = (f, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'precision highp float;varying vec2 v;' + f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }), V2 = () => ({ value: new THREE.Vector2() }), TX = () => ({ value: null }), M4 = () => ({ value: new THREE.Matrix4() });
    const LIN = 'uniform sampler2D dt;uniform vec2 nf;float lin(vec2 p){float z=texture2D(dt,p).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}';
    const ao = mk(LIN + `uniform vec2 px,pk;uniform float R;vec3 P(vec2 p){float z=lin(p);return vec3((p*2.-1.)*pk*z,-z);}
      void main(){float z=lin(v);if(z>140.){gl_FragColor=vec4(1.);return;}vec3 p=P(v),a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,e=p-P(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
      float an=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,s=0.;for(int k=0;k<2;k++){float rad=k==0?R:R*.28;float rr=min(.16,rad/(z*pk.y*2.));for(int i=0;i<8;i++){float t=(float(i)+.6)/8.,q=an+float(i)*2.4;vec2 o=vec2(cos(q),sin(q)*pk.x/pk.y)*rr*t;o.x*=1.;vec3 w=P(v+o)-p;float l=length(w);s+=max(0.,dot(w,n)/max(l,.001)-.10)*smoothstep(1.,.3,l/(rad*1.6));}}
      gl_FragColor=vec4(vec3(clamp(1.-s/16.*2.1,0.,1.)),1.);}`, { dt: TX(), nf: V2(), px: V2(), pk: V2(), R: { value: 1.7 } });
    const blur = mk(LIN + `uniform sampler2D t;uniform vec2 px;void main(){float z=lin(v),s=0.,w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 q=v+vec2(x,y)*px;float k=max(.001,1.-abs(lin(q)-z)/(z*.03+.05));s+=k*texture2D(t,q).r;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`, { dt: TX(), nf: V2(), t: TX(), px: V2() });
    const down = mk(`uniform sampler2D t;uniform vec2 px;uniform float th;vec3 S(vec2 o){return min(texture2D(t,v+o*px).rgb,vec3(24.));}void main(){vec3 c=S(vec2(0))*.25+(S(vec2(1,1))+S(vec2(-1,1))+S(vec2(1,-1))+S(vec2(-1,-1)))*.125+(S(vec2(2,0))+S(vec2(-2,0))+S(vec2(0,2))+S(vec2(0,-2)))*.0625;float l=max(c.r,max(c.g,c.b));c*=max(0.,l-th)/max(l,.001);gl_FragColor=vec4(c,1.);}`, { t: TX(), px: V2(), th: { value: 0 } });
    const up = mk(`uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture2D(t,v+vec2(x,y)*px).rgb*(x==0?2.:1.)*(y==0?2.:1.)/16.;gl_FragColor=vec4(c*.85+texture2D(b,v).rgb,1.);}`, { t: TX(), b: TX(), px: V2() });
    const out = mk(LIN + `uniform sampler2D t,ao,bl;uniform mat4 inv,prev;uniform vec3 car;uniform float mb,tm,fx,ex;
      vec3 aces(vec3 x){x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);}
      void main(){vec3 c;if(fx>.5){float d=texture2D(dt,v).r;vec4 w=inv*vec4(vec3(v,d)*2.-1.,1.);w/=w.w;vec4 q=prev*w;vec2 m=(v-(q.xy/q.w*.5+.5))*mb;m*=smoothstep(2.6,4.5,length(w.xyz-car));float l=length(m);if(l>.035)m*=.035/l;
        if(l>.0008){c=vec3(0.);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5;for(int i=0;i<9;i++)c+=min(texture2D(t,v-m*((float(i)+j)/8.-.5)).rgb,vec3(30.));c/=9.;}else c=texture2D(t,v).rgb;
        float a=texture2D(ao,v).r;c*=mix(a,1.,.35*smoothstep(.4,1.6,dot(c,vec3(.33))));c+=texture2D(bl,v).rgb*.055;}else c=texture2D(t,v).rgb;
        c=aces(c*ex);c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.93);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.38);vec2 e=v-.5;c*=1.-dot(e,e)*.42;c+=(fract(sin(dot(gl_FragCoord.xy+tm*61.,vec2(12.9898,78.233)))*43758.5)-.5)*.022*fx;gl_FragColor=vec4(c,1.);}`,
      { t: TX(), ao: TX(), bl: TX(), dt: TX(), nf: V2(), inv: M4(), prev: M4(), car: { value: new THREE.Vector3() }, mb: { value: .5 }, tm: { value: 0 }, fx: { value: 1 }, ex: { value: 1.7 } });
    let main, a1, a2, ds = [], us = [], W = 0, H = 0, first = true; const vp = new THREE.Matrix4(), pass = (m, t) => { quad.material = m; R.setRenderTarget(t); R.render(scn, oc); }, HF = { type: THREE.HalfFloatType, depthBuffer: false };
    this.quality = 2; this.car = out.uniforms.car.value; this.exposure = out.uniforms.ex;
    this.size = (w, h) => { for (const t of [main, a1, a2, ...ds, ...us]) t && t.dispose(); W = w; H = h; main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); a1 = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false }); a2 = a1.clone(); ds = []; us = []; let x = w >> 1, y = h >> 1; for (let i = 0; i < 6 && y > 8; i++) { ds.push(new THREE.WebGLRenderTarget(x, y, HF)); us.push(new THREE.WebGLRenderTarget(x, y, HF)); x >>= 1; y >>= 1; } first = true; };
    this.cut = () => { first = true; };
    this.render = (scene, cam, t, moving) => {
      const fx = this.quality > 0; R.setRenderTarget(main); R.render(scene, cam); const nf = [cam.near, cam.far], pk = [Math.tan(cam.fov * Math.PI / 360) * cam.aspect, Math.tan(cam.fov * Math.PI / 360)], dt = main.depthTexture;
      if (fx) {
        ao.uniforms.dt.value = blur.uniforms.dt.value = dt; ao.uniforms.nf.value.set(...nf); blur.uniforms.nf.value.set(...nf); ao.uniforms.px.value.set(1 / W, 1 / H); ao.uniforms.pk.value.set(...pk); pass(ao, a1); blur.uniforms.t.value = a1.texture; blur.uniforms.px.value.set(2 / W, 2 / H); pass(blur, a2);
        let src = main; ds.forEach((d, i) => { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); down.uniforms.th.value = i ? 0 : 1.1; pass(down, d); src = d; }); let b = ds[ds.length - 1]; for (let i = ds.length - 2; i >= 0; i--) { up.uniforms.t.value = b.texture; up.uniforms.b.value = ds[i].texture; up.uniforms.px.value.set(1 / b.width, 1 / b.height); pass(up, us[i]); b = us[i]; }
        out.uniforms.ao.value = a2.texture; out.uniforms.bl.value = b.texture;
      }
      const u = out.uniforms; u.t.value = main.texture; u.dt.value = dt; u.nf.value.set(...nf); vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); u.inv.value.copy(vp).invert(); if (first) { u.prev.value.copy(vp); first = false; } u.mb.value = moving ? .55 : 0; u.tm.value = t % 10; u.fx.value = fx ? 1 : 0; pass(out, null); u.prev.value.copy(vp);
    };
  };
})();
