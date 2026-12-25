// Surface materials baked on the graphics card at start-up. Every surface gets colour, relief (normals), roughness and occlusion.
(function () {
  const LIB = `
  float h1(vec2 p){p=fract(p*vec2(.1031,.1030)+.37);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*17.17);}
  vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)+.21);q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
  vec2 wrap(vec2 p,float n){return mod(p,n);}
  float vn(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(wrap(i,n)),h1(wrap(i+vec2(1.,0.),n)),f.x),mix(h1(wrap(i+vec2(0.,1.),n)),h1(wrap(i+vec2(1.,1.),n)),f.x),f.y);}
  float fbm(vec2 u,float n){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(u*n,n);n*=2.;a*=.5;}return s;}
  // Voronoi: x = distance to the nearest border, y,z = id of the cell, w = distance to its centre
  vec4 vor(vec2 p,float n,float j){vec2 i=floor(p),f=fract(p),mg=vec2(0.),mr=vec2(0.);float md=9.;vec2 id=vec2(0.);
    for(int y=-1;y<=1;y++){for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=.5+(h2(wrap(i+g,n))-.5)*j,r=g+o-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;id=wrap(i+g,n);}}}
    float b=9.;for(int y=-2;y<=2;y++){for(int x=-2;x<=2;x++){vec2 g=mg+vec2(float(x),float(y)),o=.5+(h2(wrap(i+g,n))-.5)*j,r=g+o-f;if(dot(mr-r,mr-r)>.00001){b=min(b,dot(.5*(mr+r),normalize(r-mr)));}}}
    return vec4(b,id,sqrt(md));}
  vec3 granite(float k,float t){/*warm greys, some red and dark stones*/vec3 c=mix(vec3(.30,.29,.28),vec3(.43,.41,.385),t);if(k>.72)c=mix(c,vec3(.42,.32,.28),.6);else if(k>.5)c=mix(c,vec3(.41,.37,.30),.55);else if(k<.14)c*=.62;return c;}`;
  // Each body sets vec3 c (linear colour), float h (relief 0..1), float r (roughness)
  const SURF = {
    // Rounded fieldstones in sand
    cobble: [0.016, `vec2 q=u*20.+(vec2(fbm(u,6.),fbm(u+.37,6.))-.5)*.5;vec4 v=vor(q,20.,.72);float k=h1(v.yz+7.),t=h1(v.yz+19.),e=smoothstep(.02,.30,v.x);float g=fbm(u,90.);
      e=1.-pow(1.-e,2.2);h=e*sqrt(max(0.,1.-v.w*v.w*.95))*(.70+.30*t)+g*.05;vec3 sand=vec3(.25,.205,.15)*(.65+.7*fbm(u+.5,40.));float m=smoothstep(.055+.05*g,.15+.05*g,v.x);
      c=mix(sand,granite(k,t)*vec3(.88,.83,.77)*(.55+.9*g)*(.7+.6*t),m);c*=mix(.72,1.,smoothstep(.0,.7,h));r=mix(.95,.62-.12*t,m);`],
    // Squared granite setts laid in courses
    sett: [0.0085, `vec2 w=u+(vec2(vn(u*5.,5.),vn(u*5.+31.,5.))-.5)*.012;float ry=w.y*22.,ro=floor(ry);float cols=15.+floor(h1(vec2(ro,3.))*4.);float cx=w.x*cols+h1(vec2(mod(ro,22.),9.));float ci=floor(cx);
      float j0=(h1(vec2(mod(ci,cols),mod(ro,22.)))-.5)*.34,j1=(h1(vec2(mod(ci+1.,cols),mod(ro,22.)))-.5)*.34;float fx=(fract(cx)-j0)/(1.+j1-j0);if(fx<0.){ci-=1.;fx=.97;}if(fx>1.){ci+=1.;fx=.03;}
      vec2 id=vec2(mod(ci,cols),mod(ro,22.));float k=h1(id+5.),t=h1(id+11.),g=fbm(u,100.);vec2 d=min(vec2(fx,fract(ry)),1.-vec2(fx,fract(ry)))*vec2(1.2,1.);float e=min(d.x,d.y)-.04*g-.015*k;float cr=length(max(.2-d,0.));e=min(e,.2-cr+.02);
      float m=smoothstep(.022,.058,e);h=smoothstep(.02,.2,e)*(.8+.2*t)+g*.07+(fx-.5)*(k-.5)*.14;c=mix(vec3(.13,.115,.095)*(.6+.8*fbm(u+.2,60.)),granite(k,t)*vec3(.80,.765,.72)*(.6+.75*g),m);c*=mix(.7,1.,smoothstep(.1,.8,h));r=mix(.95,.5+.2*k,m);`],
    // Limestone pavement slabs
    slab: [0.004, `float ry=u.y*5.,ro=floor(ry),cx=u.x*4.+h1(vec2(ro,2.))*.9,ci=floor(cx);vec2 id=vec2(mod(ci,4.),ro);vec2 f=vec2(fract(cx),fract(ry));vec2 d=min(f,1.-f)*vec2(1.,.8);float g=fbm(u,24.),k=h1(id+3.),e=min(d.x,d.y)+(vn(u*60.,60.)-.5)*.012;
      vec4 v=vor(u*7.,7.,1.);float crack=(1.-smoothstep(.004,.016,v.x))*step(.62,h1(id+13.))*step(.45,fbm(u+.6,5.));float m=smoothstep(.008,.022,e)*(1.-crack*.8);
      h=m*(.72+.2*k)+g*.18-smoothstep(.62,.8,fbm(u+.3,30.))*.12;c=mix(vec3(.10,.10,.065),mix(vec3(.40,.385,.34),vec3(.50,.475,.41),k)*(.66+.62*g),m);c*=1.-.25*smoothstep(.5,.75,fbm(u+.8,7.));r=mix(.96,.78,m);`],
    // Packed gravel with loose stones
    gravel: [0.012, `float g=fbm(u,8.),f=fbm(u+.4,120.);vec3 d=mix(vec3(.17,.135,.095),vec3(.275,.225,.165),g)*(.72+.56*f);h=.2+.25*g+.12*f;c=d;r=.96;
      vec4 a=vor(u*70.,70.,.95);float s=step(.42,h1(a.yz+2.))*smoothstep(.05,.2,a.x);h+=s*.28*(1.-a.w);c=mix(c,granite(h1(a.yz),h1(a.yz+4.))*1.12,s*.85);
      vec4 b=vor(u*26.+.3,26.,1.);float q=step(.8,h1(b.yz+8.))*smoothstep(.12,.3,b.x);h+=q*.5*(1.-b.w);c=mix(c,granite(h1(b.yz+3.),h1(b.yz+6.))*1.2,q);`],
    // Split stone: small, sharp-edged pieces, wedged close, each face tilted its own way
    split: [0.013, `vec2 q=u*22.+(vec2(fbm(u,9.),fbm(u+.41,9.))-.5)*1.1;vec4 v=vor(q,22.,.98);float k=h1(v.yz+3.),t=h1(v.yz+29.),g=fbm(u,80.),e=v.x-.035*g;float m=smoothstep(.018,.06,e);float tl=h1(v.yz+61.);
      h=smoothstep(.01,.13,e)*(.52+.34*t+.22*(tl-.5))+g*.10;vec3 st=mix(granite(k,t),mix(vec3(.38,.36,.31),vec3(.50,.47,.40),t),step(.45,h1(v.yz+51.)));c=mix(vec3(.17,.145,.11)*(.6+.8*g),st*vec3(.88,.85,.80)*(.55+.85*g)*(.75+.5*k),m);c*=mix(.66,1.,smoothstep(.05,.6,h));r=mix(.96,.74+.1*k,m);`],
    // Crushed stone rolled hard, its gaps filled with stone dust
    macadam: [0.005, `float g=fbm(u,7.),f=fbm(u+.4,130.);vec3 d=mix(vec3(.25,.22,.17),vec3(.42,.38,.31),g)*(.72+.52*f);h=.35+.18*g+.10*f;c=d;r=.93;vec4 a=vor(u*62.,62.,1.);float k=h1(a.yz+5.),s=step(.30,k)*smoothstep(.03,.12,a.x)*smoothstep(.30,.62,fbm(u+.15,9.)+.12*f);
      h+=s*.22;c=mix(c,granite(k,h1(a.yz+4.))*1.05,s*.7);c*=1.-.22*smoothstep(.55,.75,fbm(u+.7,5.));`],
    // Cobbles set in cement and washed over with it: flat, pale, only the tops of the stones show
    grout: [0.005, `vec2 q=u*20.+(vec2(fbm(u,6.),fbm(u+.37,6.))-.5)*.5;vec4 v=vor(q,20.,.62);float k=h1(v.yz+7.),t=h1(v.yz+19.),g=fbm(u,90.),e=v.x-.05*g-.05*k;float m=smoothstep(.10,.15,e);vec3 cem=vec3(.47,.455,.42)*(.72+.5*fbm(u+.5,30.));
      h=.45+.35*smoothstep(.09,.3,e)+g*.10;c=mix(cem,granite(k,t)*vec3(.98,.95,.90)*(.62+.7*g),m);r=mix(.90,.66,m);`],
    // Loose pale sand, combed by wheels and wind
    sand: [0.010, `float g=fbm(u,5.),f=fbm(u+.3,110.),w=vn(vec2(u.x*12.+g*2.,u.y*48.+g*7.),12.);h=.45*g+.30*w+.16*f;c=mix(vec3(.33,.275,.19),vec3(.44,.38,.28),g)*(.70+.35*w+.28*f);vec4 a=vor(u*40.,40.,1.);float s=step(.93,h1(a.yz))*smoothstep(.1,.3,a.x);h+=s*.35;c=mix(c,vec3(.34,.32,.29),s*.8);r=.97;`],
    // Rough grass
    grass: [0.02, `float g=fbm(u,7.),f=0.,s=0.;for(int i=0;i<4;i++){float a=float(i);vec2 p=u*(60.+a*20.);float n=60.+a*20.;p.x+=2.*sin(6.2832*(u.y*3.+a*.3));float b=vn(vec2(p.x,p.y*.25),n);f=max(f,b*(.7+.1*a));s+=b;}
      h=f*.8+g*.2;c=mix(vec3(.050,.062,.020),vec3(.135,.145,.052),f);c=mix(c,vec3(.20,.165,.085),smoothstep(.45,.75,fbm(u+.2,12.))*.7);c*=.55+.75*f;r=.95;`],
    // Bare trodden earth
    dirt: [0.008, `float g=fbm(u,6.),f=fbm(u+.3,70.);h=.4*g+.35*f;c=mix(vec3(.15,.115,.08),vec3(.28,.225,.16),g)*(.65+.7*f);vec4 a=vor(u*48.,48.,1.);float s=step(.86,h1(a.yz))*smoothstep(.08,.25,a.x);h+=s*.35;c=mix(c,vec3(.36,.34,.31),s*.8);r=.94;`],
    // Lime plaster; near white so the wall colour comes from the house
    plaster: [0.0032, `float g=fbm(u,4.),f=fbm(u+.3,60.),z=fbm(u+.6,14.);h=.45*z+.3*f;vec4 v=vor(u*5.+vec2(g,z)*.6,5.,1.);float cr=(1.-smoothstep(.002,.010,v.x))*smoothstep(.52,.62,fbm(u+.13,3.));float fl=smoothstep(.71,.75,fbm(u+.77,8.))*.7;
      h-=cr*.5+fl*.45;c=vec3(.93,.92,.89)*(.72+.40*g)*(.90+.2*f);c=mix(c,vec3(.50,.40,.31)*(.8+.5*f),fl*.55);c*=1.-cr*.45;c*=1.-.22*smoothstep(.45,.75,vn(vec2(u.x*40.,u.y*3.),40.)*g*1.6);r=.92;`],
    // Clay pantiles, 10 x 8 to the repeat
    roof: [0.03, `float cx=u.x*10.,ry=u.y*8.,ro=floor(ry),ci=floor(cx),fy=fract(ry),fx=fract(cx);vec2 id=vec2(ci,ro);float k=h1(id+1.),t=h1(id+9.),g=fbm(u,50.);float s=.5+.5*sin(6.2832*(fx+.02*(k-.5)));h=s*.55+(1.-fy)*.34+g*.05+(t-.5)*.07;float lip=smoothstep(0.,.06,fy);
      c=vec3(.80,.74,.70)*(.52+.62*k)*(.7+.5*g);c=mix(c,vec3(.42,.40,.36),smoothstep(.5,.72,fbm(u+.4,9.))*.55);c=mix(c,vec3(.62,.62,.42),smoothstep(.62,.74,fbm(u+.7,34.))*.55);c*=.45+.55*smoothstep(0.,.45,s);c*=mix(.35,1.,lip)*mix(1.,.7,smoothstep(.93,1.,fy));r=.86;`],
    // Coursed limestone rubble
    stone: [0.012, `vec2 w=u+(vec2(vn(u*7.,7.),vn(u*7.+17.,7.))-.5)*.010;float ry=w.y*14.,ro=floor(ry),n=6.+floor(h1(vec2(ro,1.))*4.),cx=w.x*n+h1(vec2(ro,5.)),ci=floor(cx);vec2 id=vec2(mod(ci,n),ro);float j0=(h1(id+2.)-.5)*.4,j1=(h1(vec2(mod(ci+1.,n),ro)+2.)-.5)*.4,fx=(fract(cx)-j0)/(1.+j1-j0);if(fx<0.)fx=.98;if(fx>1.)fx=.02;
      vec2 d=min(vec2(fx,fract(ry)),1.-vec2(fx,fract(ry)))*vec2(2.,1.);float k=h1(id+7.),g=fbm(u,40.),e=min(d.x,d.y)-.07*g,m=smoothstep(.02,.09,e);h=smoothstep(0.,.22,e)*(.65+.35*k)+g*.25;c=mix(vec3(.55,.52,.45),mix(vec3(.60,.57,.50),vec3(.95,.90,.80),k),m)*(.58+.75*g);c*=1.-.3*smoothstep(.5,.75,fbm(u+.2,5.));c=mix(c,vec3(.35,.36,.27),smoothstep(.62,.8,fbm(u+.55,11.))*.5);r=.93;`],
    // Weathered planks, six to the repeat
    wood: [0.004, `float n=6.,x=u.x*n,i=floor(x),f=fract(x),k=h1(vec2(i,3.));float g=vn(vec2(u.x*90.+fbm(u,4.)*3.,u.y*5.+k*7.),90.)*.6+vn(vec2(u.x*240.,u.y*12.),240.)*.4;float e=smoothstep(0.,.05,min(f,1.-f));h=e*.7+g*.3;c=mix(vec3(.55,.48,.40),vec3(.95,.88,.76),g)*(.7+.45*k)*mix(.25,1.,e);r=.88;`],
    // Packed straw
    straw: [0.02, `float m=0.,t=0.;for(int i=0;i<7;i++){float a=float(i),n=26.+a*7.;vec2 p=vec2(u.x+mod(a,2.)*floor(a*.5)*u.y,u.y);float b=vn(vec2(p.x*n*.35,p.y*n*3.)+a*13.,n*3.);b=smoothstep(.45,.95,b);if(b>m){m=b;t=h1(floor(vec2(p.y*n*3.,a)));}}
      h=m;c=mix(vec3(.20,.13,.05),mix(vec3(.62,.46,.19),vec3(.86,.72,.40),t),smoothstep(.05,.7,m));r=.9;`],
  };
  let R; const cache = {}, fns = {}, { vec2, vec3, vec4, float, uv, texture, mix, smoothstep, normalize, clamp, sqrt, Fn } = TSL;
  // surf(u) gives a matrix: colour in the first column, relief and roughness in the second
  const surf = (n) => fns[n] || (fns[n] = NR.glsl(LIB + `mat3 surf(vec2 u){vec3 c=vec3(0.);float h=0.;float r=1.;${SURF[n][1]}return mat3(c,vec3(clamp(h,0.,1.),r,0.),vec3(0.));}`).surf);
  const get = (n, u) => { const m = surf(n)(u).toVar(); return { c: m.element(0), h: m.element(1).x, r: m.element(1).y }; };
  const bump = (n, size) => { const u = uv(), p = 1 / size, k = SURF[n][0] * size, s = get(n, u), a = get(n, u.add(vec2(p, 0))), b = get(n, u.add(vec2(0, p))); return { q: normalize(vec3(s.h.sub(a.h).mul(k), s.h.sub(b.h).mul(k), 1)), h: s.h, r: s.r, c: s.c }; };
  const target = (w, h, srgb, o = {}) => { const t = new THREE.RenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8, colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace, ...o }); return t; };
  const T = NR.tex = {
    init(renderer) { R = renderer; },
    // Ordinary set of maps for MeshStandardMaterial
    set(n, size = 1024) {
      if (cache[n]) return cache[n]; const t = target(size, size, false, { count: 3 }); t.textures[0].colorSpace = THREE.SRGBColorSpace;
      const b = bump(n, size); NR.fill(TSL.outputStruct(vec4(clamp(b.c, 0, 1), 1), vec4(b.q.mul(.5).add(.5), 1), vec4(mix(.45, 1, smoothstep(0, .55, b.h)), b.r, 0, 1)), t);
      return cache[n] = { map: t.textures[0], normalMap: t.textures[1], roughnessMap: t.textures[2] };
    },
    // Two texture arrays (colour + relief, normal + roughness + occlusion) for the ground
    arrays(names, size = 1024) {
      const A = target(size, size, false, { depth: names.length }), N = target(size, size, false, { depth: names.length });
      names.forEach((n, i) => { NR.fill(Fn(() => { const s = get(n, uv()); return vec4(sqrt(clamp(s.c, 0, 1)), s.h); })(), A, i); NR.fill(Fn(() => { const b = bump(n, size); return vec4(b.q.xy.mul(.5).add(.5), b.r, mix(.5, 1, smoothstep(0, .5, b.h))); })(), N, i); }); // colour kept as square root, decoded in the ground material
      return [A.texture, N.texture];
    },
    // Relief and roughness for painted façades: light parts stand proud, bluish dark parts are glass
    derive(tx, w, h, depth = 5) {
      const t = texture(tx), F = NR.glsl(`float L(vec2 u){vec4 a=textureLod(t,u,0.);return dot(a.rgb,vec3(.3,.6,.1))*a.a;}
        float H(vec2 u){vec2 s=vec2(${1.5 / w},${1.5 / h});return .5*L(u)+.125*(L(u+vec2(s.x,0.))+L(u-vec2(s.x,0.))+L(u+vec2(0.,s.y))+L(u-vec2(0.,s.y)));}
        float glass(vec3 q){vec3 c=pow(max(q,vec3(0.)),vec3(.4545));return smoothstep(.025,.05,c.b-c.r)*(1.-smoothstep(.35,.5,c.r));}
        vec4 rel(vec2 u){vec2 s=vec2(${1.5 / w},${1.5 / h});float k=1.-glass(textureLod(t,u,0.).rgb);vec2 g=vec2(H(u-vec2(s.x,0.))-H(u+vec2(s.x,0.)),H(u-vec2(0.,s.y))-H(u+vec2(0.,s.y)))*${depth.toFixed(1)}*k;g+=(1.-k)*.012*vec2(sin(u.x*${(w / 9).toFixed(1)}+u.y*90.),cos(u.y*${(h / 11).toFixed(1)}+u.x*70.));return vec4(normalize(vec3(g,1.))*.5+.5,1.);}
        vec4 rgh(vec2 u){float k=glass(textureLod(t,u,0.).rgb);return vec4(1.,mix(.9,.07,k),0.,1.);}`, { t }), a = target(w, h), b = target(w, h);
      NR.fill(F.rel(uv()), a); NR.fill(F.rgh(uv()), b); return { normalMap: a.texture, roughnessMap: b.texture };
    },
    noise: LIB,
  };
  // Large-scale weathering in world space, so that no two houses share the same stains
  const WN = T.wn = NR.glsl(`float wh(vec3 q){vec3 p=fract(q*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
    float wn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(wh(i),wh(i+vec3(1.,0.,0.)),f.x),mix(wh(i+vec3(0.,1.,0.)),wh(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(wh(i+vec3(0.,0.,1.)),wh(i+vec3(1.,0.,1.)),f.x),mix(wh(i+vec3(0.,1.,1.)),wh(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
    vec3 stain(vec3 c,vec3 p,float k){float a=wn(p*.35)*.6+wn(p*1.1)*.4,st=wn(vec3(p.x*2.6,p.y*.22,p.z*2.6)),fi=wn(p*vec3(9.,7.,9.)),gl=1.-smoothstep(.0,.03,c.b-c.r);
      return c*(1.+k*gl*(-.30*smoothstep(.42,.8,a)-.24*smoothstep(.52,.85,st)+.10*(fi-.5)));}`);
  // tint(base) may replace how the wall colour is applied; base is the map times the material's colour
  T.weather = (m, o = {}) => { const v = m.vertexColors, base = TSL.materialColor; m.vertexColors = false; const c = o.tint ? o.tint(base) : v ? base.rgb.mul(TSL.vertexColor().rgb) : base.rgb; m.colorNode = vec4(WN.stain(c, TSL.positionWorld, float(o.k ?? 1)), base.a); if (o.solid) m.colorNode = vec4(m.colorNode.rgb, 1); return m; };
  T.std = (n, o = {}, w) => T.weather(new THREE.MeshStandardNodeMaterial({ ...T.set(n), vertexColors: true, metalness: 0, roughness: 1, envMapIntensity: .75, ...o }), w);
})();
