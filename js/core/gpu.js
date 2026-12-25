// The graphics card. three.js draws with WebGPU and falls back to WebGL 2 by itself where a browser has no WebGPU.
// Shader maths is written as GLSL functions here and turned into three.js nodes, which work on both.
(function () {
  const T = TSL, { GLSLDecoder, TSLEncoder, Transpiler } = { GLSLDecoder: __M.GLSLDecoder.default, TSLEncoder: __M.TSLEncoder.default, Transpiler: __M.Transpiler.default };
  // NR.glsl('float f(vec2 p){...}', { t: node }) gives { f }. Names in the second argument can be used inside the code.
  // Not supported: out parameters, `a=1,b=2;` statements, for(..)for(..) without braces, bool variables.
  NR.glsl = (src, scope = {}) => {
    const e = new TSLEncoder(); e.iife = true; const code = new Transpiler(new GLSLDecoder(), e).parse(src).replace(/- (\d+\.\d*|\.\d+|\d+)(?=\.[a-zA-Z])/g, "TSL.float( -$1 )"), names = Object.keys(scope).filter(k => /^\w+$/.test(k));
    const body = code.slice(code.indexOf('( function')).trim().replace(/;$/, '').replace(/const \{([^}]*)\} = TSL;/, (_, l) => 'const { ' + l.split(',').map(s => s.trim()).filter(s => s && !names.includes(s)).join(', ') + ' } = TSL;');
    try { return new Function(...names, 'TSL', 'return ' + body + '(TSL,{})')(...names.map(k => scope[k]), T); } catch (x) { console.error('shader', x.message, body); throw x; }
  };
  // Read a depth map texel by texel, with the interface NR.glsl expects from textureLod
  NR.texels = (t, size) => ({ sample: (uv) => ({ level: () => ({ r: t.load(T.ivec2(T.clamp(uv.mul(size), T.vec2(0), size.sub(1)))).r }) }) });
  // Fill a render target from a formula: node(uv) gives the colour. uv runs the same way as when the result is sampled.
  let R; const quad = new THREE.QuadMesh();
  NR.fill = (node, target, layer = 0, keep) => { const m = node.isMaterial ? node : NR.filler(node); quad.material = m; R.setRenderTarget(target, layer); quad.render(R); R.setRenderTarget(null); if (!keep && !node.isMaterial) m.dispose(); };
  NR.filler = (node) => { const m = new THREE.NodeMaterial(); m.fragmentNode = node; m.depthTest = m.depthWrite = false; m.fog = false; m.lights = false; return m; };
  const T0 = performance.now(), marks = NR.marks = []; NR.mark = (n) => marks.push(n + " " + Math.round(performance.now() - T0));
  NR.gpu = async (canvas) => {
    const q = new URLSearchParams(location.search); R = new THREE.WebGPURenderer({ canvas, antialias: false, powerPreference: 'high-performance', forceWebGL: q.has('webgl') }); await R.init();
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.BasicShadowMap; /* unfiltered depth, light.js softens it */ R.toneMapping = THREE.NoToneMapping; NR.webgpu = !!R.backend.isWebGPUBackend; return NR.renderer = R;
  };
})();
