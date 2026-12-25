(async function () {
  const U = NR.U, W = NR.world, A = NR.audio, $ = (q) => document.querySelector(q);
  const STEP = 1 / 120, HZ = 20, store = { get: (k) => { try { return JSON.parse(localStorage.getItem('nr2:' + k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem('nr2:' + k, JSON.stringify(v)); } catch (e) { } } };
  const T = NR.t, loading = (k) => { $('#load').dataset.t = k; $('#load').textContent = T(k); };
  let renderer; try { renderer = await NR.gpu($('#view')); } catch (e) { console.error(e); loading('no_gpu'); return; } NR.tex.init(renderer); const joltReady = NR.phys.init().catch((e) => console.warn('No Jolt, loose objects stay put', e));
  const X = NR.wx, asked = new URLSearchParams(location.search).get('weather'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .2, 5600), post = new NR.Post(renderer), first = X.list[asked] ? asked : store.get('wx') || 'clear', sky = NR.sky(renderer, scene, X.airOf(X.list[first] ? first : 'clear')); X.sky(scene);
  const sun = new THREE.DirectionalLight(), SUN = NR.air.dir; sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072); Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, near: 1, far: 400 }); sun.shadow.bias = -.0003; sun.shadow.normalBias = .04; sun.userData.moves = sun.target.userData.moves = true; scene.add(sun, sun.target);
  const SX = [new THREE.Vector3(), new THREE.Vector3()]; // the two directions across the sunlight
  const setAir = (o) => { if (o) NR.air.set(o); const A = NR.air.now; SX[0].set(0, 1, 0).cross(SUN).normalize(); SX[1].copy(SUN).cross(SX[0]); sun.intensity = A.light; sun.color.setRGB(...A.lightColor); sun.shadow.autoUpdate = A.light > .02; { const c = X.now(); post.exposure.value = c.exposure; post.colour.value = c.colour; } if (W.solids) NR.bakeLight(renderer, W, SUN, new THREE.Vector3(...A.lightColor).multiplyScalar(A.light)); NR.thaw = 3; }; X.use(first); setAir(); // other weather or time of day: everything that follows from the sun and sky

  const car = new NR.Car(); const INTRO = 5; let mesh, warped = false, intro = false, seen = false, cdN = 0, ghostMesh, st = null, stageObj = null, state = 'menu', time = 0, cd = 0, pen = 0, prog = 0, acc = 0, splitI = 0, splits = [], rec = [], ghost = null, noteI = 0, camMode = 0, shake = 0, mini, wrong = 0, sel = 0, auto = false, msgT = 0, endT = 0, offT = 0, camH = 0, crowd = [], xProg = 0;
  const keys = {}, inp = { gas: 0, brake: 0, steer: 0, hand: 0 };

  // Graphics levels. "Auto" starts at high and steps down until this machine holds about 45 frames a second.
  const LEVELS = [{ ratio: .75, samples: 1, fx: 0, shadow: 1024, block: 4, soft: 6, lod: .4 }, { ratio: 1.1, samples: 4, fx: 2, shadow: 2048, block: 6, soft: 9, lod: .8 }, { ratio: 1.6, samples: 4, fx: 2, shadow: 3072, block: 8, soft: 14, lod: 1 }];
  let gfx = store.get('gfx') || 'auto', level = 2, ratio = 1, slowT = 0, slowN = 0;
  function setLevel(n) { const L = LEVELS[level = n]; ratio = Math.min(devicePixelRatio, L.ratio); post.samples = L.samples; post.quality = L.fx; sun.shadow.mapSize.set(L.shadow, L.shadow); NR.shadowQ(L.block, L.soft); NR.lodScale = L.lod; NR.mirrorQ(n); X.level = n; slowT = slowN = 0; resize(); }
  function setGfx(v) { gfx = ['low', 'medium', 'high'].includes(v) ? v : 'auto'; store.set('gfx', gfx); for (const e of document.querySelectorAll('.gfx')) e.value = gfx; setLevel(gfx === 'auto' ? 2 : ['low', 'medium', 'high'].indexOf(gfx)); }
  for (const e of document.querySelectorAll('.gfx')) e.onchange = () => { setGfx(e.value); e.blur(); };
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); renderer.setPixelRatio(ratio); post.size(Math.max(2, Math.floor(w * ratio)), Math.max(2, Math.floor(h * ratio))); } addEventListener('resize', resize);

  // Times used to be kept for each weather: those of the other dry ones join the dry times, the best wins
  function oldTimes() { try { for (const k of Object.keys(localStorage)) { const m = /^nr2:best:(\w+):(overcast|mist|evening|night)$/.exec(k); if (!m) continue; const [, id, w] = m, get = (n) => store.get(n + ':' + id + ':' + w), a = get('best'), b = store.get('best:' + id), l = [...(store.get('list:' + id) || []), ...(get('list') || [])].sort((p, q) => p.t - q.t).slice(0, 5);
    if (l.length) store.set('list:' + id, l); if (a && (!b || a.t < b.t)) { store.set('best:' + id, a); store.set('ghost:' + id, get('ghost')); } for (const n of ['best', 'list', 'ghost']) localStorage.removeItem('nr2:' + n + ':' + id + ':' + w); } } catch (e) { } } oldTimes();

  // Weather, picked on the title screen. The light is baked again, which takes about half a second.
  const askedCar = new URLSearchParams(location.search).get('car'); NR.cars.use(NR.cars.list[askedCar] ? askedCar : store.get('car'));
  const KEY = (k, d = st.def) => k + ':' + X.key(d.id) + NR.cars.now.key, medals = (d) => { const k = X.now().medal, m = (k ? k[d.id] || 1 : 1) * NR.cars.medal(d.id, X.now().road); return m === 1 ? d : { ...d, gold: Math.round(d.gold * m), silver: Math.round(d.silver * m), bronze: Math.round(d.bronze * m) }; };
  // The car, picked on the title screen. Its model is built when it is first needed.
  const showCar = () => { const c = NR.cars.now; for (const b of document.querySelectorAll('[data-car]')) b.setAttribute('aria-pressed', b.dataset.car === c.id); dial(c.drive.dial || 140); };
  function setCar(id) { NR.cars.use(id); mesh.visible = ghostMesh.visible = false; [mesh, ghostMesh] = NR.cars.meshes(scene); NR.phys.car(); car.reset(car.x, car.z, car.h); showCar(); warm(); }
  for (const b of document.querySelectorAll('[data-car]')) b.onclick = (e) => { if (e.detail) b.blur(); const id = b.dataset.car; if (busy || !mesh || id === NR.cars.now.id) return; store.set('car', id); setCar(id); menu(); };
  let busy = false; function setWeather(id) { X.use(id); setAir(X.airOf(X.id)); $('#wx').value = X.id; }
  X.follow('sound', (c) => { A.rain = c.rain; A.snow = c.snow; });
  $('#wx').innerHTML = Object.values(X.list).map(c => `<option value="${c.id}">${T('wx_' + c.id)}</option>`).join(''); $('#wx').value = X.id;
  $('#wx').onchange = (e) => { const id = e.target.value; e.target.blur(); store.set('wx', id); if (busy) return; busy = true; $('#busy').className = 'on'; const drawn = (f) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(f, 0))); drawn(() => { setWeather($('#wx').value); post.cut(); menu(); drawn(() => { $('#busy').className = ''; busy = false; }); }); }; // the notice is on the screen before the work starts, and stays until the new picture is there


  // ---------- dust ----------
  const dust = NR.dust(scene, 160);

  // ---------- stage dressing ----------
  function banner(p, txt, col) {
    const g = new THREE.Group(), w = Math.min(7, Math.max(3.4, W.streetSD(p.x, p.z) - .25)), y = W.height(p.x, p.z), wood = new THREE.MeshStandardNodeMaterial({ ...NR.tex.set('wood'), color: 0x8a7560 });
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.1, .13, 5.6, 8), wood); m.position.set(0, 2.4, s * w); m.castShadow = true; g.add(m); }
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 1024, 128); x.strokeStyle = '#f1e4c3'; x.lineWidth = 6; x.strokeRect(10, 10, 1004, 108); x.fillStyle = '#f6ebd0'; x.font = 'bold 78px Georgia'; x.textAlign = 'center'; const fit = Math.min(78, 78 * 900 / x.measureText(txt).width); x.font = `bold ${fit}px Georgia`; x.fillText(txt, 512, 64 + fit * .355); // long stage names get smaller letters
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const ge = new THREE.PlaneGeometry(w * 2, 1.05), mt = new THREE.MeshStandardNodeMaterial({ map: t, roughness: .95 });
    for (const s of [-1, 1]) { const m = new THREE.Mesh(ge, mt); m.position.set(s * .03, 4.6, 0); m.rotation.y = s * Math.PI / 2; m.castShadow = true; g.add(m); }
    g.position.set(p.x, y, p.z); g.rotation.y = -p.h; return g;
  }
  // Blue-black-white bunting on a rope. Each end is hooked to a house wall, or tied to a pole where there is none.
  function bunting() {
    const H = 6.6, v = [], cl = [], hold = [], C3 = [[0x2a, 0x5c, 0x9c], [0x18, 0x17, 0x15], [0xf0, 0xea, 0xda]].map(a => a.map(u => (u / 255) ** 2.2)), V = (x, y, z) => new THREE.Vector3(x, y, z);
    const end = (p, k) => { // walk sideways from the road centre to whatever can hold the rope
      const dx = -Math.sin(p.h) * k, dz = Math.cos(p.h) * k, at = (u) => [p.x + dx * u, p.z + dz * u], y = W.height(p.x, p.z); let u = 0; while (u < 9 && W.streetSD(...at(u)) > -.12) u += .04; if (u >= 9) return null;
      for (let q = u - .1; q < u + 1; q += .02) { const h = W.houseAt(...at(q)); if (h) return h.ey > y + H + .5 ? { p: at(q), y: y + H, dx, dz } : null; }
      if (W.surface(p.x, p.z) === W.SURFACE.plank) u += 1.45; // bridge: on the railing
      return { p: at(u), y: y + H, pole: W.height(...at(u)) };
    };
    for (let s = st.start + 55; s < st.finish; s += 92) {
      let e = null; for (let d = 0; d <= 36 && !e; d += 4) for (const o of d ? [d, -d] : [0]) { const p = st.at(s + o), w = W.streetSD(p.x, p.z); if (w < 3 || w > 7) continue; const a = end(p, -1), b = end(p, 1); if (a && b) { e = [a, b]; break; } } if (!e) continue;
      const [a, b] = e, L = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]), n = Math.round(L / .75), f = (t) => V(U.lerp(a.p[0], b.p[0], t), a.y - .9 * (1 - (2 * t - 1) ** 2), U.lerp(a.p[1], b.p[1], t));
      hold.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => f(i / 16))), 32, .018, 5)]);
      for (const q of e) if (q.pole !== undefined) { const h = q.y + .25 - q.pole + .6; hold.push([new THREE.CylinderGeometry(.055, .085, h, 9).translate(q.p[0], q.pole - .6 + h / 2, q.p[1])], [new THREE.SphereGeometry(.09, 9, 7).translate(q.p[0], q.y + .28, q.p[1])], [new THREE.TorusGeometry(.07, .025, 5, 10).rotateX(Math.PI / 2).translate(q.p[0], q.y, q.p[1])]); } else hold.push([new THREE.SphereGeometry(.06, 8, 6).translate(q.p[0], q.y, q.p[1])]);
      for (let i = 0; i < n; i++) { const c = f((i + .08) / n), d = f((i + .92) / n), m = f((i + .5) / n); v.push(c.x, c.y, c.z, d.x, d.y, d.z, m.x, m.y - .72, m.z); for (let k = 0; k < 3; k++) cl.push(...C3[i % 3]); }
    }
    if (!v.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals();
    const flags = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .95 })), rope = new THREE.Mesh(NR.merge(hold), new THREE.MeshStandardNodeMaterial({ color: 0x5d4a35, roughness: .9 })); flags.castShadow = rope.castShadow = rope.receiveShadow = true; stageObj.add(flags, rope);
  }
  function dress() {
    if (stageObj) { scene.remove(stageObj); NR.lodDrop(stageObj); X.drop(stageObj); stageObj.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } stageObj = new THREE.Group(); const rnd = U.rng(st.bales.length + 7);
    const ppl = []; st.bales.forEach(([x, z, a]) => { for (let k = 0; k < 3; k++) { const d = 1.2 + k * 1 + rnd() * .5, px = x + Math.cos(a) * d + (rnd() - .5) * 1.2, pz = z + Math.sin(a) * d + (rnd() - .5) * 1.2; if (rnd() < .72 && W.streetSD(px, pz) > .5 && st.sd(px, pz) < -.9 && ppl.length < 420) ppl.push([px, pz, a + Math.PI]); } });
    const loose = [...NR.bales(stageObj, st.bales, W.height), ...NR.clutter(stageObj, st, W)]; if (loose.length) NR.phys.stage(loose); NR.crowd(stageObj, ppl, W.height, true); W.life(stageObj, st); crowd = ppl.concat(W.town.cheer || []);
    stageObj.add(banner(st.at(st.start), 'START · NARVA 1939', '#6d1f1b'), banner(st.at(st.finish), 'FINIŠ · ' + st.def.name.toUpperCase(), '#23405a')); st.splits.forEach((s, i) => stageObj.add(banner(st.at(s), 'VAHEAEG ' + (i + 1), '#4d4a35')));
    bunting();
    scene.add(stageObj); NR.still(stageObj);
  }
  function drawMini() {
    const c = $('#map'), n = 200, d = Math.min(devicePixelRatio, 2); c.width = c.height = n * d; const g = c.getContext('2d'); g.scale(d, d); const xs = st.line.map(p => p.x), zs = st.line.map(p => p.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), k = (n - 28) / Math.max(x1 - x0, z1 - z0), T = (x, z) => [n / 2 + (x - (x0 + x1) / 2) * k, n / 2 + (z - (z0 + z1) / 2) * k];
    const ln = (p, w, s) => { g.lineWidth = w; g.strokeStyle = s; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...T(...q))); g.stroke(); };
    ln(NR.RIVER.map(NR.toWorld).concat([NR.toWorld(NR.RIVER[0])]), 1, 'rgba(60,90,95,.6)'); if (st.def.south) for (const u of NR.south.upper) ln([...u, u[0]], 1, 'rgba(60,90,95,.6)'); W.streets.forEach(s => ln(s.pts, 1.2, 'rgba(70,55,35,.3)')); if (st.def.south) ln(NR.south.rail, 1.6, 'rgba(30,30,30,.55)'); const L = st.line.map(p => [p.x, p.z]); ln(L, 5, '#3d2c1c'); ln(L, 2.6, '#f4e3b8'); for (const s of [st.start, ...st.splits, st.finish]) { const p = T(st.at(s).x, st.at(s).z); g.fillStyle = s === st.finish ? '#23405a' : '#7d231d'; g.beginPath(); g.arc(...p, s === st.start || s === st.finish ? 4.5 : 3, 0, 7); g.fill(); }
    if (st.def.tour) for (const s of sights) if (!s.o.south) { const p = T(s.fx, s.fz); g.fillStyle = '#c08a2b'; g.strokeStyle = '#3d2c1c'; g.lineWidth = 1; g.beginPath(); g.rect(p[0] - 3, p[1] - 3, 6, 6); g.fill(); g.stroke(); }
    mini = { img: g.getImageData(0, 0, c.width, c.height), g, T, d };
  }
  const dot = (o, col, r) => { const { g, T } = mini; g.fillStyle = col; g.beginPath(); g.arc(...T(o.x, o.z), r, 0, 7); g.fill(); };

  // ---------- the real buildings: captions on the tour stage, and views for its title screen ----------
  let sights = null, shown = null, viewI = -1, viewT = 0, since = 0;
  function findSights() {
    sights = [...W.keyList, ...NR.south.marks].filter(o => NR.SIGHTS[o.name]).map(o => { const nx = -Math.sin(o.h), nz = Math.cos(o.h), fx = o.south ? o.x : o.x + nx * o.d / 2, fz = o.south ? o.z : o.z + nz * o.d / 2, want = 9 + o.w * .62; let best = null, bs = -1e9;
      if (!o.south) for (let r = 7; r < 44; r += 1.5) for (let a = -1.3; a <= 1.3; a += .1) { // the best open spot in the street to see the front from
        const c = Math.cos(a), q = Math.sin(a), dx = nx * c - nz * q, dz = nz * c + nx * q, x = fx + dx * r, z = fz + dz * r; if (W.streetSD(x, z) < 1.2) continue; const score = -Math.abs(r - want) * .06 - Math.abs(a) * 1.1; if (score <= bs) continue;
        let clear = true; for (let u = 3; u < r && clear; u += .6) { const h = W.houseAt(fx + dx * u, fz + dz * u); if (h && h !== o || u > 7 && W.streetSD(fx + dx * u, fz + dz * u) < -.8) clear = false; } if (clear) { bs = score; best = [x, z]; } }
      return { o, fx, fz, text: NR.SIGHTS[o.name], y: W.height(fx, fz), view: best }; });
  }
  const caption = (el, s) => { el.innerHTML = ''; const b = document.createElement('b'); b.textContent = s.text[0]; el.append(b, (NR.lang === 'et' || s.text[0] === s.text[1] ? '' : s.text[1] + ' · ') + NR.sightNote(s.text)); el._s = s; };
  function nearSight() {
    let b = null, bd = 26; for (const s of sights) { const dx = s.fx - car.x, dz = s.fz - car.z, ahead = dx * Math.cos(car.h) + dz * Math.sin(car.h), d0 = Math.hypot(dx, dz) - s.o.w * .25 + (ahead < -4 ? 14 : 0) - (s === shown ? 3 : 0), d = s.o.reach ? d0 * 26 / s.o.reach : d0; if (d < bd) { bd = d; b = s; } }
    if (b === shown || shown && time - since < 1.4 && time >= since) return; shown = b; since = time; if (b) NR.tour.saw(b.o.name); // long enough to read
    const el = $('#sight'); if (b) caption(el, b); el.className = b ? 'on' : '';
  }

  // ---------- flow ----------
  // The first time a surface is drawn, the browser prepares it for the graphics card, which can stop the picture for a second or more.
  // So one object of every kind is drawn here, out of sight or not, before anybody drives.
  const warmed = new Set(); let warmLevel = -1;
  function warm() {
    if (warmLevel !== level) { warmed.clear(); warmLevel = level; } const back = [], rest = []; let n = 0;
    scene.traverse(o => { if (o.isLight) return; if (!o.visible) { back.push([o, 'visible', false]); } if (!o.geometry || !o.material) return; const k = [].concat(o.material).map(m => m.uuid).join() + o.type + Object.keys(o.geometry.attributes) + !!o.instanceColor + o.castShadow + o.receiveShadow; if (warmed.has(k)) rest.push([o, o.layers.mask]); else { warmed.add(k); back.push([o, 'frustumCulled', o.frustumCulled]); n++; } });
    if (!n) return; for (const [o, k] of back) o[k] = k === 'visible'; for (const [o] of rest) o.layers.mask = 0;
    try { renderer._nodes.nodeFrame.update(); post.render(scene, cam, 0, false); } finally { for (const [o, k, v] of back) o[k] = v; for (const [o, m] of rest) o.layers.mask = m; }
    post.cut(); NR.lodTick(cam); renderer._nodes.nodeFrame.update(); post.render(scene, cam, 0, false);
  }
  function load(i) { sel = i; seen = false; viewI = -1; viewT = 0; $('#mcap').innerHTML = '';  st = W.stage(NR.STAGES[i]); { const [a, b] = NR.rail.crossing; let m = 1e9; for (const p of st.line) { const d = Math.hypot(p.x - a, p.z - b); if (d < m) { m = d; xProg = p.s; } } } dress(); drawMini(); warm(); }
  function begin() {
    if (busy) return; A.start(); A.reset(); post.cut(); const p = st.at(9); car.reset(p.x, p.z, p.h); NR.phys.reset(); NR.rail.reset(); time = pen = acc = splitI = noteI = prog = wrong = offT = 0; splits = []; rec = []; warped = false; inp.gas = inp.brake = inp.steer = 0; camH = car.h; prog = 9; intro = !!st.def.intro && !seen; seen = true; cd = intro ? 4 + INTRO : 4; cdN = 0; state = 'count'; ghost = store.get(KEY('ghost')); ghostMesh.visible = false;
    document.body.className = 'race'; msg(''); $('#notes').innerHTML = ''; split = null; delta(); best(); NR.tour.saw(null); $('#street').textContent = ''; shown = null; $('#sight').className = '';
  }
  const best = () => { const b = store.get(KEY('best')); $('#best').textContent = (b ? T('best') + ' ' + U.fmt(b.t) : T('none')) + ' · ' + X.road(); return b; };
  function menu() {
    state = 'menu'; document.body.className = 'menu'; $('#mcap').innerHTML = ''; viewT = 0; viewI = -1; ghostMesh.visible = false; if (window.speechSynthesis) speechSynthesis.cancel(); cards(); }
  function cards() {
    $('#stages').innerHTML = NR.STAGES.map((s, i) => { const b = store.get(KEY('best', s)); return `<button class="card" data-i="${i}" aria-pressed="${i === sel}"><small>${T('stage')} ${i + 1}</small><b>${s.name}</b>${NR.lang === 'et' ? '' : `<i>${s.en}</i>`}<p>${T(s.id)}</p><span>${b ? T('best') + ' ' + U.fmt(b.t) : T('gold') + ' ' + U.fmt(medals(s).gold)} · ${X.road()}</span></button>`; }).join('');
    $('#stages').querySelectorAll('button').forEach(b => b.onclick = () => { if (+b.dataset.i !== sel) load(+b.dataset.i); menu(); }); NR.tour.card($('#stages')); $('#len').textContent = T('len', NR.num((st.finish - st.start) / 1000), st.notes.length);
  }
  function msg(t, s = 1.6, c = '') { $('#msg').textContent = t; $('#msg').className = c; msgT = s; }
  function finish() {
    state = 'done'; endT = 0; const total = time + pen, d = medals(st.def), old = store.get(KEY('best')), rekord = !old || total < old.t, list = (store.get(KEY('list')) || []).concat([{ t: total, p: pen, d: new Date().toISOString().slice(0, 10) }]).sort((a, b) => a.t - b.t).slice(0, 5);
    if (!auto && !warped) { store.set(KEY('list'), list); if (rekord) { store.set(KEY('best'), { t: total, s: splits }); store.set(KEY('ghost'), rec); } }
    ran = { total, d, old, rekord, list, pen }; result(); A.beep(880, .5); A.cheer(); setTimeout(() => { if (state === 'done') document.body.className = st.def.outro ? 'done side' : 'done'; }, 1400);
  }
  function result() {
    const { total, d, old, rekord, list, pen } = ran, medal = total <= d.gold ? 'm_gold' : total <= d.silver ? 'm_silver' : total <= d.bronze ? 'm_bronze' : '';
    $('#rtime').textContent = U.fmt(total); $('#rline').textContent = [medal && T(medal), X.road(), rekord ? (old ? T('record', NR.num(old.t - total)) : T('first')) : T('off', NR.num(total - old.t)), pen && T('penalty', pen)].filter(Boolean).join(' · ');
    $('#rlist').innerHTML = list.map(x => `<li${x.t === total ? ' class="me"' : ''}><b>${U.fmt(x.t)}</b><span>${NR.day(x.d)}${x.p ? ' · +' + x.p + ' s' : ''}</span></li>`).join('');
  }
  // The language was changed: draw again whatever is on screen
  function words() {
    for (const o of $('#wx').options) o.textContent = T('wx_' + o.value); if (!st) return; for (const e of [$('#sight'), $('#mcap')]) if (e.firstChild) caption(e, e._s);
    cards(); best(); delta(); if (up) notes(); if (ran) result(); $('#time').textContent = U.fmt(time + pen); if (!/^\d/.test($('#msg').textContent)) msg(''); NR.tour.words();
  }
  NR.onLang(words);
  function recover(why) { if (state !== 'run') { car.tumble = false; return; } post.cut(); const p = st.at(Math.max(6, prog - 3)); car.reset(p.x, p.z, p.h); pen += 5; camH = car.h; msg(why || T('back'), 1.6, 'bad'); }

  addEventListener('keydown', (e) => {
    const k = e.code; if (e.repeat) { if (/Arrow|Space/.test(k)) e.preventDefault(); return; } keys[k] = 1; if (/Arrow|Space/.test(k)) e.preventDefault();
    if (k === 'KeyC') camMode = (camMode + 1) % 3; if (k === 'KeyM') msg(T(A.mute() ? 'sound0' : 'sound1'), 1); if (k === 'KeyN') { A.voice = !A.voice; msg(T(!A.voice ? 'voice0' : A.canSay() ? 'voice1' : 'voiceless'), A.voice && !A.canSay() ? 2 : 1); }
    if (k === 'KeyG') { post.quality = post.quality ? 0 : 2; msg(T(post.quality ? 'fx1' : 'fx0'), 1); } if (k === 'KeyR') recover(); if (k === 'Backspace' && state !== 'menu') begin(); if (k === 'Enter' && document.activeElement.tagName !== 'BUTTON') { if (state === 'menu' || state === 'done') begin(); }
    if (k === 'Escape' || k === 'KeyP') { if (state === 'run' || state === 'count') { NR._was = state; state = 'pause'; document.body.className = 'pause'; A.hold(); } else if (state === 'pause') { state = NR._was; document.body.className = 'race'; } else if (state === 'done') menu(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) A.hold(); }); // a hidden tab draws no frames, so the engine would drone on
  addEventListener('keyup', (e) => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; if (state === 'run' && !auto) { NR._was = 'run'; state = 'pause'; document.body.className = 'pause'; A.hold(); } });
  $('#go').onclick = begin; $('#again').onclick = begin; $('#tomenu').onclick = $('#quit').onclick = menu; $('#resume').onclick = () => { state = NR._was; document.body.className = 'race'; }; $('#restart').onclick = begin;

  function readInput(dt) {
    const k = (...a) => a.some(q => keys[q]) ? 1 : 0; let s = k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA'), g = k('ArrowUp', 'KeyW'), b = k('ArrowDown', 'KeyS'), h = k('Space');
    const p = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (p) { const x = p.axes[0] || 0; if (Math.abs(x) > .12) s = Math.sign(x) * (Math.abs(x) - .12) / .88; g = Math.max(g, p.buttons[7] ? p.buttons[7].value : 0); b = Math.max(b, p.buttons[6] ? p.buttons[6].value : 0); h = h || (p.buttons[0] && p.buttons[0].pressed); }
    inp.steer = s; inp.gas = g; inp.brake = b; inp.hand = h;
  }
  // Test driver: follows the smoothed line. Used for ?auto and NR.sim(), never saves times.
  function autopilot(o = inp, k = .5 * X.slow() * NR.CAR.grip) {
    const v = car.speed, t = st.at(prog + 5 + v * .42), a = U.wrap(Math.atan2(t.z - car.z, t.x - car.x) - car.h); o.steer = U.clamp(a * 2.6, -1, 1); let lim = 40; for (let d = 0; d < 90; d += 2) { const c = Math.abs(st.at(prog + d).k); if (c > .004) lim = Math.min(lim, Math.sqrt(9.81 * k / c + 2 * 4.2 * d)); } o.gas = v < lim - .6 ? 1 : 0; o.brake = v > lim + .8 ? U.clamp((v - lim) / 3, .3, 1) : 0; o.hand = 0;
  }
  function track() { let b = 1e9, bi = 0; const i0 = Math.max(0, Math.round(prog / 2) - 12), i1 = Math.min(st.line.length - 1, i0 + 32); for (let i = i0; i <= i1; i++) { const p = st.line[i], d = (p.x - car.x) ** 2 + (p.z - car.z) ** 2; if (d < b) { b = d; bi = i; } } prog = bi * 2; return bi; }

  const drive = (dt, o) => { const sd = NR.phys.ready ? st.sdCar : st.sd; if (!car.tumble) car.step(dt, o, sd); NR.phys.step(dt, car, sd); };
  function tick(dt) { // one physics step
    if (state === 'run') { auto ? autopilot() : readInput(dt); } else if (state === 'done') { inp.gas = 0; inp.steer *= .98; if (auto || car.vx > 1) autopilot(); inp.gas = 0; inp.brake = car.vx > .7 ? .8 : 0; inp.hand = car.vx < 1 && car.vx > -.5; } else return;
    drive(dt, inp); track();
    if (car.tumble && car.still > 1.2) { recover(T('rolled')); return; }
    if (state !== 'run') return; time += dt;
    if (rec.length / HZ * 1 <= time) rec.push([car.x, car.y, car.z, car.h, car.pitch, car.roll].map(v => Math.round(v * 1000) / 1000));
    if (splitI < 3 && prog >= st.splits[splitI]) { const t = time + pen, b = store.get(KEY('best')); splits.push(t); const d = b && b.s ? t - b.s[splitI] : null; split = { n: splitI + 1, t, d }; delta(); A.beep(660); splitI++; }
    if (prog >= st.finish) finish();
  }
  let split = null, ran = null, up = null; // the last split time, the last result and the next corners, as shown
  function delta() { const { n, t, d } = split || {}; $('#delta').textContent = split ? T('split') + ' ' + n + '  ' + U.fmt(t) + (d == null ? '' : '  ' + (d < 0 ? '−' : '+') + NR.num(Math.abs(d))) : ''; $('#delta').className = d == null ? '' : d < 0 ? 'good' : 'bad'; }
  function notes() { $('#notes').innerHTML = up.map((q, i) => `<div class="note s${q.sev}${i ? '' : ' now'}"><svg viewBox="0 0 40 40" style="transform:scaleX(${q.dir === 'R' ? 1 : -1})"><path d="${q.sev === 0 ? 'M10 37V17a9 9 0 0 1 18 0v11' : q.sev < 3 ? 'M12 37V20q0-6 6-6h10' : q.sev < 5 ? 'M12 37V26q0-6 5-10l8-7' : 'M15 37V24q0-8 6-16'}"/><path d="${q.sev === 0 ? 'M22 24l6 7 6-7' : q.sev < 3 ? 'M24 7l7 7-7 7' : q.sev < 5 ? 'M17 8l9 0 0 9' : 'M14 11l8-5 3 9'}"/></svg><b>${q.sev || T('hair')}</b></div>`).join(''); }
  const call = (q) => T(q.dir === 'R' ? 'right' : 'left') + ' ' + T('turn')[q.sev]; // a corner, as the co-driver reads it
  function hud(dt) {
    $('#time').textContent = U.fmt(time + pen); $('#kmh').textContent = Math.round(car.speed * 3.6); $('#gear').textContent = car.vx < -.5 ? 'R' : car.gear; $('#needle').style.transform = `rotate(${-120 + Math.min(NR.CAR.dial || 140, car.speed * 3.6) / (NR.CAR.dial || 140) * 240}deg)`; $('#bar').style.width = U.clamp((prog - st.start) / (st.finish - st.start), 0, 1) * 100 + '%';
    const s = W.streetAt(car.x, car.z); if (s && $('#street').textContent !== s) $('#street').textContent = s; if (!intro) nearSight(); if (state === 'run') A.pass(crowd, car, camMode === 2 ? car.h : camH); A.inside = camMode === 2 && !NR.CAR.open;
    { const u = st.notes.filter(q => q.e > prog + 2).slice(0, 3); if (!up || up[0] !== u[0] || !$('#notes').children.length) { up = u; notes(); } }
    const nx = st.notes[noteI]; if (nx && state === 'run' && prog > nx.s - Math.max(28, car.speed * (NR.lang === 'et' ? 4 : 3.1))) { let t = call(nx); const n2 = st.notes[noteI + 1]; if (nx.gap === 0 && n2) { t += T('into') + call(n2); noteI++; } else if (nx.gap >= 50) t += ', ' + nx.gap; A.say(t); noteI++; }
    const L = st.at(prog), back = Math.cos(car.h - L.h) < -.4 && car.vx > 3; wrong = back ? wrong + dt : 0; if (wrong > .8) msg(T('wrong'), .3, 'bad'); if (state === 'run' && car.speed < 1 && time > 4) { offT += dt; if (offT > 3) msg(T('stuck'), .3); } else offT = 0;
    const { g, img, d } = mini; g.putImageData(img, 0, 0); if (ghostMesh.visible) dot(ghostMesh.position, '#8d8468', 4); dot(car, '#fff8e4', 6); dot(car, '#b3261c', 4.2); if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('#msg').textContent = ''; }
  }
  const cp = new THREE.Vector3();
  function camera(dt, t) {
    if (NR.tour.on) return NR.tour.view(dt);
    if (state === 'menu' && st.def.tour) return tourView(dt);
    if (state === 'menu') { const [ox, oy, R, H, Y] = st.def.orbit || [2520, 2190, 270, 131, 24], a = t * .035 + 2.2, c = NR.toWorld([ox, oy]); cam.fov = 48; cam.updateProjectionMatrix(); cp.set(c[0] + Math.cos(a) * R, H, c[1] + Math.sin(a) * R); cam.position.copy(cp); cam.lookAt(c[0], Y, c[1]); sun.target.position.set(c[0], 20, c[1]); return; }
    const v = car.speed, dir = v > 3 && car.vx > 0 ? car.h + Math.atan2(car.vy, car.vx) * .55 : car.h, end = state === 'done' && camMode < 2 && st.def.outro; if (end) { const e = NR.toWorld(end); camH += U.wrap(Math.atan2(e[1] - car.z, e[0] - car.x) - camH) * Math.min(1, dt * 1.6); } else camH += U.wrap(dir - camH) * Math.min(1, dt * 5.5); /* after some finishes the camera turns to a sight */ shake = Math.max(0, shake - dt * 2.2); const f = Math.min(92, Math.max(62, 2 * 57.3 * Math.atan(.72 / cam.aspect))) + Math.min(14, v * .4), sh = () => (Math.random() - .5) * (shake * .3 + (v > 5 && !car.air ? .012 : 0));
    if (Math.abs(cam.fov - f) > .1) { cam.fov += (f - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
    if (camMode === 2) { const c = Math.cos(car.h), s = Math.sin(car.h); const [ex, ey] = NR.cars.now.eye; cam.position.set(car.x + c * ex + sh(), car.y + ey + sh(), car.z + s * ex); cam.lookAt(car.x + c * 20, car.y + 1.2 + Math.tan(car.pitch) * 20, car.z + s * 20); }
    else { let D = camMode ? 9 : 6.6; const H = camMode ? 3.7 : 2.55, c = Math.cos(camH), s = Math.sin(camH); while (D > 2.6 && W.streetSD(car.x - c * D, car.z - s * D) < .35) D -= .3; NR._D = U.lerp(NR._D || D, D, Math.min(1, dt * (D < (NR._D || D) ? 14 : 3))); D = NR._D; const x = car.x - c * D, z = car.z - s * D; cam.position.set(x + sh(), Math.max(U.lerp(cam.position.y, car.y + H, Math.min(1, dt * 9)), W.height(x, z) + .9) + sh(), z + sh()); cam.lookAt(car.x + c * 3.5, car.y + 1.1, car.z + s * 3.5); }
    sun.target.position.set(car.x + Math.cos(car.h) * 32, car.y, car.z + Math.sin(car.h) * 32); if (intro) opening();
  }
  function opening() { // the shot before the countdown: a sight that waits further on, then a cut to the car
    const o = st.def.intro, u = (INTRO - cd + 4) / (INTRO - 1), over = () => { intro = false; $('#sight').className = ''; post.cut(); }; if (u >= 1 || state !== 'count' && state !== 'pause') return over(); if (['ArrowUp', 'KeyW', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'Space'].some(k => keys[k])) { cd = 4; return over(); }
    const a = NR.toWorld(o.from), b = NR.toWorld(o.look), y = W.height(...a) + o.from[2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = (u - .5) * 5; cam.position.set(a[0] - (b[1] - a[1]) / l * k, y, a[1] + (b[0] - a[0]) / l * k); cam.lookAt(b[0], y - 3, b[1]); sun.target.position.set(b[0], y - 3, b[1]);
    const g = sights.find(q => q.o.name === o.sight); if (g && $('#sight').className !== 'on') { caption($('#sight'), g); $('#sight').className = 'on'; }
  }
  function tourView(dt) { // six seconds in front of each building, drifting slowly past it
    viewT -= dt; const list = sights.filter(s => s.view && !s.o.south && !s.o.spot); if (viewT <= 0) { viewT = 6; viewI = (viewI + 1) % list.length; caption($('#mcap'), list[viewI]); post.cut(); }
    const s = list[viewI], [x, z] = s.view, k = (viewT / 6 - .5) * 1.6, l = Math.hypot(s.fx - x, s.fz - z), ux = (s.fx - x) / l, uz = (s.fz - z) / l, y = W.height(x, z), wide = innerWidth > 1000 ? l * .30 : 0; cam.fov = Math.min(74, 34 + s.o.w * 1.3); cam.updateProjectionMatrix();
    cam.position.set(x - uz * k, y + 2.6, z + ux * k); cam.lookAt(s.fx + uz * wide, s.y + (s.o.ey ? (s.o.ey - s.y) * .52 : 3), s.fz - ux * wide); sun.target.position.set(s.fx, s.y, s.fz); // aims left of the building, clear of the menu
  }
  let last = 0;
  function frame(now) { requestAnimationFrame(frame); if (NR.freeze) return; if (NR.thaw > 0) NR.thaw--; const raw = (now - last) / 1000 || 0, dt = Math.min(.05, raw); last = now; adapt(raw); update(dt, now / 1000); }
  function adapt(raw) { if (gfx !== 'auto' || raw > .25 || document.hidden) { slowT = slowN = 0; return; } slowT += raw; if (++slowN < 100) return; if (slowT / slowN > .0225) { if (level) setLevel(level - 1); else if (ratio > .5) { ratio = Math.max(.5, ratio * .82); resize(); } } slowT = slowN = 0; }
  function update(dt, t) {
    if (state === 'count') { const n = Math.ceil(cd - 1); cd -= dt; const m = Math.ceil(cd - 1); if (m !== cdN) { cdN = m; if (m > 3) { /* opening shot */ } else if (m > 0) { msg(String(m), 1.1, 'big'); A.beep(440); } else { msg('Läks!', 1, 'big'); A.beep(880, .5); state = 'run'; } } }
    if (state === 'run' || state === 'done') { acc += dt; while (acc >= STEP) { tick(STEP); acc -= STEP; }
      if (car.impact > 1.2) { A.crash(Math.min(1, car.impact / 9)); shake = Math.min(1, shake + car.impact / 8); } car.impact = 0; if (NR.phys.thud > .05) { A.bump(Math.min(1, NR.phys.thud * 1.6)); shake = Math.min(1, shake + NR.phys.thud * .4); } NR.phys.thud = 0; NR.phys.draw(); if (car.landed > .15) { A.bump(car.landed * .8); shake = Math.min(1, shake + car.landed * .5); } car.landed = 0;
      if (X.wet.value < .1 && !X.snow.value && car.speed > 4 && !car.air && Math.random() < (car.grav ? .8 : car.slip)) { const c = Math.cos(car.h), s = Math.sin(car.h); for (const k of [-.7, .7]) dust.puff(car.x - c * 1.4 - s * k, car.y, car.z - s * 1.4 + c * k, car.grav ? .3 : .12 + car.slip * .16); }
      if (ghost && state === 'run') { const u = time * HZ, i = u | 0, a = ghost[i], b = ghost[i + 1]; ghostMesh.visible = !!b; if (b) { const f = u - i, l = (q) => U.lerp(a[q], b[q], f); NR.poseCar(ghostMesh, { x: l(0), y: l(1), z: l(2), h: a[3] + U.wrap(b[3] - a[3]) * f, pitch: l(4), roll: l(5), spin: time * 40 }); } } }
    if (state !== 'menu') { NR.poseCar(mesh, car); for (const b of mesh.userData.brake) b.emissiveIntensity = car.braking ? 3 : X.lamp.value ? 1.3 : .35; if (state !== 'pause') hud(dt); } mesh.visible = state !== 'menu'; dust.tick(dt); NR.tour.on ? A.update(NR.tour.still, true) : A.update(car, state === 'run' || state === 'count' || state === 'done');
    if (state !== 'pause') camera(dt, t); { const q = sun.target.position, e = 130 / sun.shadow.mapSize.x; for (const a of SX) q.addScaledVector(a, Math.round(q.dot(a) / e) * e - q.dot(a)); sun.target.updateMatrixWorld(); sun.position.copy(q).addScaledVector(SUN, 190); } // moves in whole shadow texels, so edges don't crawl
    NR.south.tick(cam); if (state !== 'pause') { NR.rail.tick(dt, state === 'menu' || !st.def.south || prog > xProg + 150); const q = NR.rail.info(), d = Math.hypot(q.x - cam.position.x, q.z - cam.position.z), f = NR.kreenholm.noise(cam.position.x, cam.position.z); A.falls = f < 900 ? Math.min(1, 34 / Math.max(34, f)) * U.smooth(900, 500, f) : 0; A.train = q.on ? Math.min(1, 26 / Math.max(26, d)) * U.smooth(900, 500, d) : 0; A.trainV = q.v; if (q.whistle && state !== 'menu') A.whistle(Math.min(1, 160 / Math.max(160, d)) * U.smooth(1500, 900, d)); }
    if (state !== 'pause' && state !== 'menu') A.town(dt, cam.position.x, cam.position.z, camMode === 2 ? car.h : camH);
    sky.mesh.position.copy(cam.position); if (state !== 'pause') NR.air.tick(dt); NR.carAt.value.set(car.x, car.y, car.z); X.tick(state === 'pause' ? 0 : dt, t, car, state !== 'menu', cam, camMode === 2 && state !== 'menu' && !intro); W.ambient(t); W.river(t); NR.lodTick(cam); post.car.set(car.x, car.y + .7, car.z); post.render(scene, cam, t, state === 'run' || state === 'done');
  }

  // Headless run for tuning: NR.sim(0) drives stage 1 with the autopilot as fast as it can compute.
  NR.sim = (i, grip = .5 * X.slow() * NR.CAR.grip) => { load(i); const p = st.at(9); car.reset(p.x, p.z, p.h); prog = 9; let t = 0, hits = 0, air = 0, vmax = 0, slow = [], last = 0; const o = { gas: 0, brake: 0, steer: 0, hand: 0 }; while (t < 500 && prog < st.finish) { autopilot(o, grip); drive(STEP, o); track(); t += STEP; if (car.impact > 1.5) { hits++; slow.push([Math.round(prog), +car.impact.toFixed(1)]); } car.impact = 0; if (car.air) air += STEP; vmax = Math.max(vmax, car.speed); } const r = { stage: st.def.id, time: +t.toFixed(1), done: prog >= st.finish, prog, len: Math.round(st.len), hits, where: slow.slice(0, 12), air: +air.toFixed(2), vmax: Math.round(vmax * 3.6), notes: st.notes.length, bales: st.bales.length, minSD: +Math.min(...st.line.map(q => st.sd(q.x, q.z))).toFixed(2) }; menu(); return r; };
  NR.debug = { oldTimes, car, setCar, cam, scene, renderer, post, sun, sky, setAir, weather: setWeather, get mesh() { return mesh; }, get ratio() { return ratio; }, get level() { return level; }, setGfx, setLevel, render: () => { renderer._nodes.nodeFrame.update(); post.render(scene, cam, 0, false); }, get st() { return st; }, get state() { return state; }, auto: (v) => { auto = v; }, advance: (s) => { for (let i = 0; i < s * 60; i++) { renderer._nodes.nodeFrame.update(); update(1 / 60, last / 1000); }; }, begin, load, menu, warp: (s) => { const p = st.at(s); car.reset(p.x, p.z, p.h); prog = s; camH = p.h; warped = true; } }; // a run moved along by warp is never saved

  setTimeout(async () => { const say = (k) => { loading(k); return new Promise(r => setTimeout(r, 30)); }; try { await joltReady; NR.mark("start"); await say('load_town'); W.build(scene, sun); NR.mark("town"); await say('load_light'); setAir(); NR.mark("light"); [mesh, ghostMesh] = NR.cars.meshes(scene); showCar(); setGfx(gfx); findSights(); NR.still(scene); NR.tour.init({ cam, sun, post, scene, W, audio: A, menu, dress: () => stageObj }); await say('load_crowd'); try { NR.phys.town(W); } catch (e) { NR.phys.ready = false; console.warn('Physics engine off, loose objects stay put', e); } NR.mark("physics"); load(0); NR.mark("stage"); auto = /[?&]auto/.test(location.search); menu(); A.prepare(); requestAnimationFrame((n) => { frame(n); NR.mark("first frame"); }); } catch (e) { console.error(e); loading('no_start'); } }, 60);
})();
