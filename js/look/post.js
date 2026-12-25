// Camera effects: ambient occlusion, bloom, motion blur, film tone curve.
(function () {
  const { vec2, vec3, vec4, float, uniform, uv, texture } = TSL;
  NR.Post = function (R) {
    const V2 = () => uniform(new THREE.Vector2()), M4 = () => uniform(new THREE.Matrix4()), blank = new THREE.DataTexture(new Uint8Array(4), 1, 1), tx = () => texture(blank); blank.needsUpdate = true;
    const nf = V2(), px = V2(), px2 = V2(), pk = V2(), dt = tx(), LIN = 'float lin(vec2 p){float z=textureLod(dt,p,0.).r;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}'; // metres from the depth buffer
    const aoF = NR.glsl(LIN + `vec3 P(vec2 p){float z=lin(p);return vec3((p.x*2.-1.)*pk.x*z,(1.-p.y*2.)*pk.y*z,-z);}
      float ao(vec2 v,vec2 fc){float z=lin(v);if(z>140.){return 1.;}vec3 p=P(v),a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=p-P(v+vec2(0.,px.y)),e=P(v-vec2(0.,px.y))-p,u=b,w=e;if(abs(a.z)<abs(b.z)){u=a;}if(abs(c.z)<abs(e.z)){w=c;}vec3 n=normalize(cross(u,w));
      float an=fract(52.98*fract(dot(fc,vec2(.0671,.00584))))*6.283,s=0.;for(int k=0;k<2;k++){float rad=mix(1.7,.476,float(k)),rr=min(.16,rad/(z*pk.y*2.));for(int i=0;i<8;i++){float t=(float(i)+.6)/8.,q=an+float(i)*2.4;vec2 o=vec2(cos(q),sin(q)*pk.x/pk.y)*rr*t;vec3 g=P(v+o)-p;float l=length(g);s+=max(0.,dot(g,n)/max(l,.001)-.10)*smoothstep(1.,.3,l/(rad*1.6));}}
      return clamp(1.-s/16.*2.1,0.,1.);}`, { dt, nf, px, pk });
    const aoT = tx(), blurF = NR.glsl(LIN + `float blur(vec2 v){float z=lin(v),s=0.,w=0.;for(int y=-2;y<=2;y++){for(int x=-2;x<=2;x++){vec2 q=v+vec2(float(x),float(y))*px2;float k=max(.001,1.-abs(lin(q)-z)/(z*.03+.05));s+=k*textureLod(t,q,0.).r;w+=k;}}return s/w;}`, { dt, nf, px2, t: aoT });
    const aoM = NR.filler(vec4(vec3(aoF.ao(uv(), TSL.screenCoordinate.xy)), 1)), blurM = NR.filler(vec4(vec3(blurF.blur(uv())), 1));
    const downM = (first) => { const t = tx(), p = V2(), f = NR.glsl(`vec3 S(vec2 u){return min(textureLod(t,u,0.).rgb,vec3(24.));}vec3 down(vec2 v){vec3 c=S(v)*.25+(S(v+p)+S(v+vec2(-p.x,p.y))+S(v+vec2(p.x,-p.y))+S(v-p))*.125+(S(v+vec2(2.*p.x,0.))+S(v-vec2(2.*p.x,0.))+S(v+vec2(0.,2.*p.y))+S(v-vec2(0.,2.*p.y)))*.0625;float l=max(c.r,max(c.g,c.b));return c*max(0.,l-${first ? '1.1' : '0.'})/max(l,.001);}`, { t, p }); return { t, p, m: NR.filler(vec4(f.down(uv()), 1)) }; };
    const upM = () => { const t = tx(), b = tx(), p = V2(), f = NR.glsl(`vec3 up(vec2 v){vec3 c=textureLod(t,v,0.).rgb*4.+(textureLod(t,v+vec2(p.x,0.),0.).rgb+textureLod(t,v-vec2(p.x,0.),0.).rgb+textureLod(t,v+vec2(0.,p.y),0.).rgb+textureLod(t,v-vec2(0.,p.y),0.).rgb)*2.+textureLod(t,v+p,0.).rgb+textureLod(t,v-p,0.).rgb+textureLod(t,v+vec2(-p.x,p.y),0.).rgb+textureLod(t,v+vec2(p.x,-p.y),0.).rgb;return c/16.*.85+textureLod(b,v,0.).rgb;}`, { t, b, p }); return { t, b, p, m: NR.filler(vec4(f.up(uv()), 1)) }; };
    const col = tx(), ao = tx(), bl = tx(), inv = M4(), prev = M4(), car = uniform(new THREE.Vector3()), mb = uniform(.5), tm = uniform(0), ex = uniform(1.7), gs = uniform(.93), zk = uniform(NR.webgpu ? new THREE.Vector2(1, 0) : new THREE.Vector2(2, -1));
    const outF = NR.glsl(`vec3 aces(vec3 a){vec3 x=vec3(dot(a,vec3(.59719,.35458,.04823)),dot(a,vec3(.076,.90834,.01566)),dot(a,vec3(.0284,.13383,.83777)));x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(vec3(dot(x,vec3(1.60475,-.53108,-.07367)),dot(x,vec3(-.10208,1.10813,-.00605)),dot(x,vec3(-.00327,-.07276,1.07602))),0.,1.);}
      vec3 blurred(vec2 v,vec2 fc){float d=textureLod(dt,v,0.).r;vec4 w=inv*vec4(v.x*2.-1.,1.-v.y*2.,d*zk.x+zk.y,1.);w=w/w.w;vec4 q=prev*w;vec2 m=(v-vec2(q.x/q.w*.5+.5,.5-q.y/q.w*.5))*mb;m*=smoothstep(2.6,4.5,length(w.xyz-car));float l=length(m);if(l>.035){m*=.035/l;}
        vec3 c=textureLod(t,v,0.).rgb;if(l>.0008){c=vec3(0.);float j=fract(sin(dot(fc,vec2(12.98,78.23)))*43758.5)-.5;for(int i=0;i<9;i++){c+=min(textureLod(t,v-m*((float(i)+j)/8.-.5),0.).rgb,vec3(30.));}c/=9.;}return c;}
      vec4 film(vec3 a,vec2 v,vec2 fc,float fx){vec3 c=aces(a*ex);c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,gs);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.38);vec2 e=v-.5;c*=1.-dot(e,e)*.42;c+=(fract(sin(dot(fc+tm*61.,vec2(12.9898,78.233)))*43758.5)-.5)*.022*fx;return vec4(c,1.);}
      vec4 full(vec2 v,vec2 fc){vec3 c=blurred(v,fc);float a=textureLod(ao,v,0.).r;c*=mix(a,1.,.35*smoothstep(.4,1.6,dot(c,vec3(.33))));c+=textureLod(bl,v,0.).rgb*.055;return film(c,v,fc,1.);}`, { t: col, ao, bl, dt, inv, prev, car, mb, tm, ex, gs, zk });
    const fullM = NR.filler(outF.full(uv(), TSL.screenCoordinate.xy)), plainM = NR.filler(outF.film(col.sample(uv()).level(0).rgb, uv(), TSL.screenCoordinate.xy, float(0)));
    let main, a1, a2, ds = [], us = [], W = 0, H = 0, first = true, dn = [], up = []; const vp = new THREE.Matrix4(), HF = { type: THREE.HalfFloatType, depthBuffer: false };
    this.quality = 2; this.samples = 4; this.car = car.value; this.exposure = ex; this.colour = gs; R.outputColorSpace = THREE.LinearSRGBColorSpace; // film() already gives screen values
    this.size = (w, h) => { for (const t of [main, a1, a2, ...ds, ...us]) t && t.dispose(); W = w; H = h; main = new THREE.RenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.samples, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) }); a1 = new THREE.RenderTarget(w >> 1, h >> 1, { depthBuffer: false }); a2 = a1.clone(); ds = []; us = []; let x = w >> 1, y = h >> 1; for (let i = 0; i < 6 && y > 8; i++) { ds.push(new THREE.RenderTarget(x, y, HF)); us.push(new THREE.RenderTarget(x, y, HF)); x >>= 1; y >>= 1; dn[i] = dn[i] || downM(!i); up[i] = up[i] || upM(); } first = true; this.main = main; };
    this.cut = () => { first = true; };
    this.render = (scene, cam, t, moving) => {
      NR.mirror(R, scene, cam, first); const fx = this.quality > 0; R.setRenderTarget(main); R.render(scene, cam); R.setRenderTarget(null); const tan = Math.tan(cam.fov * Math.PI / 360); dt.value = main.depthTexture; col.value = main.texture; nf.value.set(cam.near, cam.far); pk.value.set(tan * cam.aspect, tan);
      if (fx) {
        px.value.set(1 / W, 1 / H); NR.fill(aoM, a1); aoT.value = a1.texture; px2.value.set(2 / W, 2 / H); NR.fill(blurM, a2);
        let s = main; ds.forEach((d, i) => { const q = dn[i]; q.t.value = s.texture; q.p.value.set(1 / s.width, 1 / s.height); NR.fill(q.m, d); s = d; }); let b = ds[ds.length - 1]; for (let i = ds.length - 2; i >= 0; i--) { const q = up[i]; q.t.value = b.texture; q.b.value = ds[i].texture; q.p.value.set(1 / b.width, 1 / b.height); NR.fill(q.m, us[i]); b = us[i]; }
        ao.value = a2.texture; bl.value = b.texture;
      }
      vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); inv.value.copy(vp).invert(); if (first) { prev.value.copy(vp); first = false; } mb.value = moving ? .55 : 0; tm.value = t % 10; NR.fill(fx ? fullM : plainM, null); prev.value.copy(vp);
    };
  };
})();
