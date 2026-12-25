// The guided tour: a calm camera trip from sight to sight, with the stories from stories.js. No car, no clock, no rally dressing.
// All words are in TX, YEAR and AREAS below, in English and Estonian; NR.lang picks one, see lang.js.
(function () {
  const U = NR.U, el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const TX = {
    en: { kick: 'Guided tour', name: 'Ringkäik', sub: 'The guided tour', blurb: (n) => `No driving: a calm flight past ${n} sights, with the story of each. The camera goes on by itself.`, len: (m, k) => `About ${m} min · ${k} more to choose`, stop: (i, n, a) => `Stop ${i} of ${n} · ${a}`, extra: (a) => 'Beside the tour · ' + a, prev: 'Back', pause: 'Pause', play: 'Go on', next: 'Next', leave: 'Leave', map: 'Map', list: 'Sights by district', areas: 'Districts', src: 'Sources', keys: '← → sights · Space pause · L list · M sound · Esc leave · drag to look around', passed: 'Sights you passed', open: 'Click a sight to read its story', mapAlt: 'Map of the sights in this district; the list below has the same sights',
      ev: { photo: ['Documented', 'The shape follows photos or drawings.'], partial: ['Partly guessed', 'Photos show only part of the front.'], text: ['Partly guessed', 'Described in the sources; part of the look is guessed.'], plan: ['Look guessed', 'Only the place is known, from the plan of 1929.'] } },
    et: { kick: 'Ilma sõitmata', name: 'Ringkäik', sub: '', blurb: (n) => `Rahulik lend ${n} vaatamisväärsuse juurde, igaühel oma lugu. Kaamera liigub ise edasi.`, len: (m, k) => `Umbes ${m} min · lisaks valida ${k}`, stop: (i, n, a) => `Peatus ${i}/${n} · ${a}`, extra: (a) => 'Väljaspool ringkäiku · ' + a, prev: 'Tagasi', pause: 'Peata', play: 'Jätka', next: 'Edasi', leave: 'Lõpeta', map: 'Kaart', list: 'Vaatamisväärsused linnaosade kaupa', areas: 'Linnaosad', src: 'Allikad', keys: '← → vaatamisväärsused · tühik peatab · L nimekiri · M heli · Esc lõpetab · lohista, et ringi vaadata', passed: 'Teele jäänud vaatamisväärsused', open: 'Vajuta nimele ja loe lugu', mapAlt: 'Linnaosa vaatamisväärsuste kaart; samad kohad on allpool nimekirjas',
      ev: { photo: ['Dokumenteeritud', 'Kuju järgib fotosid või jooniseid.'], partial: ['Osalt oletuslik', 'Fotodel on näha vaid osa fassaadist.'], text: ['Osalt oletuslik', 'Allikates kirjeldatud, osa välimusest on oletuslik.'], plan: ['Välimus oletuslik', 'Teada on ainult asukoht 1929. aasta plaanilt.'] } },
  };
  // Years as the stories give them: one text for both languages, or [English, Estonian]
  const NOY = ['year not known', 'aasta teadmata'], YEAR = {
    'Raekoda': '1668–71', 'Börs': '1695–1704', 'Vaekoda': ['1740s', '1740. aastad'], 'Vana apteek': '1671', 'Suur 21': ['portal 1697', 'portaal 1697'], 'Suur 19': ['portal 1662', 'portaal 1662'], 'Poorteni maja': ['begun 1693', 'alustatud 1693'], 'Peeter I maja': '1676–84', 'Lavretsovi maja': NOY, 'Hotell Peterburg': '1652', 'Suur 1': '1688–93', 'Kiriku rida': NOY, 'Kiriku värav': '1692–94',
    'Peakirik': ['first mentioned 1442', 'esmamainimine 1442'], 'Jaani kirik': '1641–51', 'Rüütli 12': '1684', 'Suur 2': ['about 1690', 'umbes 1690'], 'Suur 4': NOY, 'Suur 20': NOY, 'Rüütli 13': ['late 17th century', '17. sajandi lõpp'], 'Rüütli 26': '1667', 'Rüütli 19': '1667', 'Vahe 3': '1668', 'Vaestemaja 21': '1691', 'Kraavi 12': NOY, 'Koidu 3': ['about 1670', 'umbes 1670'], 'Hahni trepp': '1875',
    'Peetri turg': ['as described in 1927', '1927. aasta kirjelduse järgi'], 'Pimeaed': ['bastion late 17th century', 'bastion 17. sajandi lõpust'], 'Ivangorod': ['founded 1492', 'rajatud 1492'], 'Hermanni linnus': ['stone castle from the early 14th century', 'kivilinnus 14. sajandi algusest'], 'Narva sild': '1822–29', 'Joala vabrik': '1884', 'Georgi vabrik': '1899', 'Kreenholmi vana vabrik': ['begun 1857', 'alustatud 1857'], 'Läänejuga': ['60 m wide', '60 m lai'], 'Idajuga': ['over 100 m wide', 'üle 100 m lai'], 'Kellatorn': '1897',
    'Kasarmud': ['about 1901', 'umbes 1901'], 'Haigla': '1913', 'Direktori villa': '1893', 'Peakontor': '1901', 'Raudteejaam': '1922', 'Raudteesild': ['repaired 1919', 'parandatud 1919'], 'Aleksandri kirik': '1881–84', 'Issanda Ülestõusmise peakirik': '1890–96' };
  // Every sight by district, in the order of the list
  const AREAS = [
    [['Old Town', 'Vanalinn'], ['Raekoda', 'Börs', 'Vaekoda', 'Vana apteek', 'Suur 21', 'Suur 19', 'Suur 20', 'Hotell Peterburg', 'Peakirik', 'Kiriku värav', 'Kiriku rida', 'Suur 4', 'Suur 2', 'Suur 1', 'Jaani kirik', 'Koidu 3', 'Hahni trepp', 'Rüütli 12', 'Rüütli 13', 'Poorteni maja', 'Rüütli 19', 'Rüütli 26', 'Peeter I maja', 'Lavretsovi maja', 'Pimeaed', 'Vahe 3', 'Vaestemaja 21', 'Kraavi 12']],
    [['Castles', 'Linnused'], ['Hermanni linnus', 'Narva sild', 'Ivangorod']],
    [['Joaorg', 'Joaorg'], ['Peetri turg', 'Issanda Ülestõusmise peakirik', 'Aleksandri kirik', 'Raudteejaam', 'Raudteesild']],
    [['Kreenholm', 'Kreenholm'], ['Kellatorn', 'Haigla', 'Kasarmud', 'Direktori villa', 'Peakontor', 'Joala vabrik', 'Georgi vabrik', 'Läänejuga', 'Kreenholmi vana vabrik', 'Idajuga']],
  ];
  const MAIN = ['Raekoda', 'Börs', 'Vaekoda', 'Vana apteek', 'Poorteni maja', 'Peeter I maja', 'Pimeaed', 'Hahni trepp', 'Jaani kirik', 'Peakirik', 'Hotell Peterburg', 'Suur 1', 'Hermanni linnus', 'Narva sild', 'Ivangorod', 'Peetri turg', 'Issanda Ülestõusmise peakirik', 'Aleksandri kirik', 'Raudteejaam', 'Raudteesild', 'Kellatorn', 'Joala vabrik', 'Läänejuga', 'Kreenholmi vana vabrik', 'Idajuga'];
  // Where the camera stands: middle of the sight x, z; the slow move round it from one bearing to another (degrees, 0 east, 90 south); distance; heights of eye and aim above the sea; angle of view
  const V = {
    'Raekoda': [-12.6, -42.1, -10, 12, 40, 32.4, 39.4, 60], 'Börs': [26.9, -18.3, -93, -81, 47.6, 31.8, 34.2, 50], 'Vaekoda': [18.7, -74.6, 78, 108, 22.1, 32.1, 33.2, 50], 'Vana apteek': [41.4, -74.2, 112, 128, 39.8, 32, 32.4, 50],
    'Suur 21': [78.2, -79.1, -233, -210, 31.3, 31.8, 32.4, 50], 'Suur 19': [68.6, -43.2, -182, -152, 25.9, 31.8, 32.1, 50], 'Poorteni maja': [154.2, -61.4, 47, 55, 27.4, 29, 31.3, 66], 'Peeter I maja': [232.5, -14.3, -114, -98, 23, 27.3, 27.1, 66],
    'Lavretsovi maja': [235.5, -43.8, 125, 126, 26.4, 26.8, 27.7, 56], 'Hotell Peterburg': [62.2, 116.1, -164, -151, 32, 29.7, 30.9, 56], 'Suur 1': [59, 220, -197, -182, 17, 26.4, 28.4, 70], 'Rüütli 12': [-20.7, -76.3, 64, 80, 17.9, 32.2, 31.2, 50],
    'Suur 2': [34.3, 257, 25, 43, 21.7, 23.5, 23.7, 50], 'Suur 4': [33, 228.3, 36, 51, 25.4, 26.6, 26.7, 50], 'Suur 20': [31.7, 42, 1, 6, 23.3, 30, 30.6, 50], 'Rüütli 13': [133.2, -42.2, -129, -113, 15.8, 29.5, 30.4, 66],
    'Rüütli 26': [200.3, -50.8, 139, 155, 16.9, 28.2, 28.1, 66], 'Rüütli 19': [210.6, -26, -118, -101, 15.1, 27.3, 27.5, 66], 'Vahe 3': [100.5, -127, -120, -112, 14, 30.7, 32.9, 76], 'Vaestemaja 21': [139.6, -255.3, -153, -139, 22.2, 27.1, 24.9, 66],
    'Kraavi 12': [-29.6, -195.8, 132, 146, 27.9, 38.6, 34, 66], 'Koidu 3': [192.2, 150.2, 145, 163, 15.7, 33.7, 27.8, 66], 'Kiriku rida': [50.4, 63.2, 103, 118, 25.3, 30.9, 28.5, 65], 'Kiriku värav': [59.5, 98.8, 140, 158, 14, 28.4, 28.4, 50],
    'Peakirik': [88, 67, 118, 138, 88, 52, 48, 56], 'Jaani kirik': [168, 77, 112, 134, 95, 55.2, 52.2, 58], 'Peetri turg': [-215, 353, -6, 6, 64, 37.4, 25.9, 52], 'Pimeaed': [300, -220, 58, 76, 115, 41.2, 27.2, 50],
    'Hahni trepp': [228, 163, -35, -15, 44, 22, 15, 50], 'Narva sild': [290, 281, 88, 112, 95, 17, 9.8, 50], 'Ivangorod': [400, 440, 172, 192, 215, 36, 20, 50], 'Hermanni linnus': [45, 398, 95, 125, 140, 42.3, 40.3, 50],
    'Aleksandri kirik': [161, 918, 150, 170, 105, 46.5, 41.9, 56], 'Issanda Ülestõusmise peakirik': [-307.7, 873.6, 60, 76, 76, 32.2, 34.2, 50], 'Joala vabrik': [-405, 2330, 158, 176, 200, 54.5, 31.9, 50], 'Georgi vabrik': [-295, 2346, 118, 134, 135, 40.8, 29.3, 52],
    'Kreenholmi vana vabrik': [-92, 2291, 178, 192, 138, 32.9, 24.9, 50], 'Kasarmud': [-245, 1725, 118, 138, 180, 49.2, 23.5, 50], 'Direktori villa': [-236.3, 1972.5, -209, -195, 56, 25.2, 23.4, 50], 'Peakontor': [-282.1, 2053.1, 126, 134, 38.6, 22.8, 24.3, 65],
    'Haigla': [-425, 1853, 30, 52, 120, 38.6, 26.2, 50], 'Kellatorn': [7.3, 1884.6, 200, 228, 59.7, 22.2, 29.3, 50], 'Raudteesild': [423, 1340, 106, 122, 125, 11, 17, 58], 'Raudteejaam': [42.1, 1153.8, 140, 162, 46, 31.5, 23.5, 50],
    'Läänejuga': [-171.2, 2236.3, 257, 270, 92, 19, 13.5, 50], 'Idajuga': [112.6, 2359.9, 229, 244, 89.8, 15.5, 12.2, 50],
  };
  const BELL = { 'Raekoda': [392, .5], 'Jaani kirik': [262, 1], 'Peakirik': [220, 1], 'Aleksandri kirik': [247, 1], 'Issanda Ülestõusmise peakirik': [196, 1], 'Kellatorn': [330, .7] };
  const T = () => TX[NR.lang] || TX.en, two = (a) => Array.isArray(a) ? a[NR.lang === 'et' ? 1 : 0] : a, story = (n) => NR.STORIES[n][NR.lang === 'et' ? 'et' : 'en'], areaOf = (n) => AREAS.findIndex(a => a[1].includes(n)), dwell = (n) => 6 + story(n).length / 15, hop = (a, b) => Math.hypot(V[a][0] - V[b][0], V[a][1] - V[b][1]);
  const minutes = () => Math.round(MAIN.reduce((s, n, i) => s + dwell(n) + (i ? 4 + .42 * Math.sqrt(hop(n, MAIN[i - 1])) : 6), 0) / 60);
  const R = NR.tour = { on: false, get now() { return cur; }, main: MAIN, views: V, still: { quiet: true, speed: 0, rpm: 600, load: 0, slip: 0, gear: 1, air: false, surf: null } }; // still: a silent car for sound.js
  let K, box, q = {}, cur = null, main = 0, paused = false, wait = 0, fly = null, pose, look = [0, 0], area = 0, full = 1, thin = 0, tops = null, bells = [], maps = {}, drawn = '';

  // ---------- heights of everything seen from straight above, so that no flight goes through a roof, a tree or a spire ----------
  const C = 1.25, NX = 1408, NZ = 2560, X0 = -760, Z0 = -460;
  async function scan() {
    const G = NR.renderer, top = new THREE.NodeMaterial(), s = new THREE.Scene(), sx = NX * C, sz = NZ * C; top.side = THREE.DoubleSide; top.fog = false; top.fragmentNode = TSL.vec4(TSL.positionWorld.y, 0, 0, 1);
    const go = (o) => { if (o.userData.moves || o === K.dress()) return; if (o.isMesh && !o.material.transparent) { let k; if (o.isInstancedMesh) { k = new THREE.InstancedMesh(o.geometry, top, 1); k.instanceMatrix = o.instanceMatrix; k.count = o.count; } else k = new THREE.Mesh(o.geometry, top); k.matrixAutoUpdate = false; k.matrix.copy(o.matrixWorld); k.frustumCulled = false; s.add(k); } for (const c of o.children) go(c); }; go(K.scene);
    const t = new THREE.RenderTarget(NX, NZ, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), c = new THREE.OrthographicCamera(-sx / 2, sx / 2, sz / 2, -sz / 2, 1, 600); c.up.set(0, 0, -1); c.position.set(X0 + sx / 2, 300, Z0 + sz / 2); c.lookAt(X0 + sx / 2, 0, Z0 + sz / 2); c.updateMatrixWorld();
    const sh = G.shadowMap.enabled; G.shadowMap.enabled = false; G.setRenderTarget(t); G.render(s, c); G.setRenderTarget(null); G.shadowMap.enabled = sh; const h = await G.readRenderTargetPixelsAsync(t, 0, 0, NX, NZ); t.dispose(); top.dispose(); if (h.length < NX * NZ) throw new Error('no heights'); return h;
  }
  const topAt = (x, z) => { const i = (x - X0) / C | 0; let j = (z - Z0) / C | 0; if (i < 0 || j < 0 || i >= NX || j >= NZ) return 0; if (!NR.webgpu) j = NZ - 1 - j; /* WebGL reads from the bottom up */ return tops[j * NX + i]; };
  const topNear = (x, z, r) => { let m = -9; for (let a = -r; a <= r; a += 1.2) for (let b = -r; b <= r; b += 1.2) m = Math.max(m, topAt(x + a, z + b)); return m; };
  R.topAt = topAt; R.topNear = topNear;

  // ---------- camera ----------
  const ease = (t) => t * t * t * (t * (6 * t - 15) + 10), quiet = (t) => t < .15 ? t * t / .3 / .85 : t > .85 ? 1 - (1 - t) * (1 - t) / .3 / .85 : (t - .075) / .85; // quiet: starts and stops softly, even in between
  function at(n, u) { // the pose at a sight, u = 0..1 along its slow move. The sight stands clear of the card: to the right of the middle, or above it on tall screens
    const [x, z, a, b, d, eye, aim, fov] = V[n], w = (a + (b - a) * u) / 57.29578, A = K.cam.aspect, tv = Math.tan(fov / 114.59) * U.clamp(1.55 / A, 1, 1.9), px = x + Math.cos(w) * d, pz = z + Math.sin(w) * d;
    return { x: px, y: eye, z: pz, yaw: Math.atan2(z - pz, x - px) - (A > 1.15 ? Math.atan(tv * A * (innerHeight < 560 ? .3 : .12)) : 0), pitch: Math.atan2(aim - eye, d) - (A > 1.15 ? 0 : Math.atan(tv * .36)), fov: Math.atan(tv) * 114.59 };
  }
  R.at = at;
  function route(a, b) { // a line over everything in between: up, along and down again
    const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(24, Math.ceil(L / 2)), need = [], cruise = L < 60 ? 0 : Math.min(62, L * .13); let line;
    for (let i = 0; i <= n; i++) { const t = i / n, x = U.lerp(a.x, b.x, t), z = U.lerp(a.z, b.z, t), e = Math.min(t, 1 - t) * L, r = Math.min(7, 1.6 + e * .22); need.push(Math.max(topNear(x, z, r), K.W.height(x, z) + cruise * Math.min(1, 5 * t * (1 - t)))); }
    for (const [soft, lift] of [[90, 4], [50, 5], [25, 6], [10, 8], [3, 9], [0, 10]]) { // softer bends first, sharper ones where walls stand close
      const P = [[0, a.y]]; for (let i = 1; i < n; i++) P.push([L * i / n, need[i] + Math.min(lift, Math.min(i, n - i) * L / n * .5 + .8)]); P.push([L, b.y]);
      const hull = []; for (const p of P) { while (hull.length > 1) { const [q, o] = [hull[hull.length - 2], hull[hull.length - 1]]; if ((o[0] - q[0]) * (p[1] - q[1]) >= (o[1] - q[1]) * (p[0] - q[0])) hull.pop(); else break; } hull.push(p); }
      const even = (l, m) => { const s = [0]; for (let i = 1; i < l.length; i++) s.push(s[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); const T = s[s.length - 1], o = []; let k = 1; for (let i = 0; i <= m; i++) { const w = T * i / m; while (k < l.length - 1 && s[k] < w) k++; const f = (w - s[k - 1]) / Math.max(1e-6, s[k] - s[k - 1]); o.push([U.lerp(l[k - 1][0], l[k][0], f), U.lerp(l[k - 1][1], l[k][1], f)]); } o.len = T; return o; };
      const m = Math.max(60, Math.ceil(even(hull, 1).len / 2)); line = even(hull, m); for (let k = 0; k < soft; k++) line = line.map((p, i) => i && i < m ? [(line[i - 1][0] + 2 * p[0] + line[i + 1][0]) / 4, (line[i - 1][1] + 2 * p[1] + line[i + 1][1]) / 4] : p); line = even(line, m);
      if (line.every(([s, y]) => { const k = Math.round(s / Math.max(L, .01) * n); return k < 1 || k >= n || y > need[k] + .8; })) break;
    }
    line.span = Math.max(L, .01); return line;
  }
  function depart(to) {
    const a = pose, b = at(to, 0); look = [0, 0]; wait = 0; if (!tops) { fly = null; pose = b; K.post.cut(); arrive(); return; }
    const line = route(a, b), L = line.span, peak = Math.max(...line.map(p => p[1])) - Math.max(a.y, b.y), way = Math.atan2(b.z - a.z, b.x - a.x), far = U.smooth(90, 260, L), d = U.wrap(b.yaw - a.yaw); let d1 = U.wrap(way - a.yaw), d2 = U.wrap(b.yaw - way); if (Math.abs(d1 + d2) > Math.PI * 1.2) far > .5 || (d1 = d / 2, d2 = d / 2);
    const turn = far > .5 ? Math.abs(d1) + Math.abs(d2) : Math.abs(d), T = Math.max(3.5 + .40 * Math.sqrt(line.len), 3 + turn * 2.1); fly = { a, b, line, t: 0, T, d, d1, d2, turns: far > .5, dip: U.clamp(peak / 45, 0, 1) };
  }
  function along(f, t) {
    const e = ease(t), m = f.line.length - 1, i = Math.min(m - 1, e * m | 0), k = e * m - i, p = f.line[i], q = f.line[i + 1], s = U.lerp(p[0], q[0], k) / f.line.span, w = Math.sin(Math.PI * t) ** 2 * f.dip;
    return { x: U.lerp(f.a.x, f.b.x, s), y: U.lerp(p[1], q[1], k), z: U.lerp(f.a.z, f.b.z, s), yaw: f.a.yaw + (f.turns ? f.d1 * ease(U.clamp(t / .5, 0, 1)) + f.d2 * ease(U.clamp((t - .5) / .5, 0, 1)) : f.d * ease(t)), pitch: U.lerp(U.lerp(f.a.pitch, f.b.pitch, ease(t)), -.47, w), fov: U.lerp(f.a.fov, f.b.fov, ease(t)) };
  }
  R.check = (a, b) => { // for tests: the least height above whatever stands below, on the flight from a to b and on the slow move at b
    const A = at(a, 1), B = at(b, 0), l = route(A, B); let f = 99, m = 99; for (const [s, y] of l) { const t = s / l.span; f = Math.min(f, y - topNear(U.lerp(A.x, B.x, t), U.lerp(A.z, B.z, t), .8)); } for (let u = 0; u <= 1; u += .1) { const p = at(b, u); m = Math.min(m, p.y - topNear(p.x, p.z, 1.2)); } return [f, m, l.len, Math.max(...l.map(p => p[1]))].map(v => +v.toFixed(1));
  };
  function arrive() { wait = 0; bells = []; const b = BELL[cur]; if (b) for (let i = 0; i < 4; i++) bells.push([1 + i * 2.6, ...b]); }
  R.view = (dt) => { // called every frame in place of the game's own camera
    if (fly) { fly.t += dt / fly.T; if (fly.t >= 1) { fly = null; arrive(); } else pose = along(fly, fly.t); }
    if (!fly && cur && tops !== null) { if (!paused) wait += dt; while (bells.length && wait > bells[0][0]) { const [, f, g] = bells.shift(); K.audio.toll(f, g); } const D = dwell(cur); pose = at(cur, quiet(Math.min(1, wait / D))); if (wait > D + .5) go(1); }
    if (NR.lodScale !== thin) full = NR.lodScale; thin = NR.lodScale = full * (1 - .6 * U.smooth(34, 62, pose.y)); // seen from high up, near models are not near
    const c = K.cam, yaw = pose.yaw + look[0], pt = U.clamp(pose.pitch + look[1], -1.2, .9), cp = Math.cos(pt), g = K.W.height; if (Math.abs(c.fov - pose.fov) > .01) { c.fov = pose.fov; c.updateProjectionMatrix(); }
    c.position.set(pose.x, pose.y, pose.z); c.lookAt(pose.x + Math.cos(yaw) * cp, pose.y + Math.sin(pt), pose.z + Math.sin(yaw) * cp); const sx = pose.x + Math.cos(yaw) * 52, sz = pose.z + Math.sin(yaw) * 52; K.sun.target.position.set(sx, g(sx, sz), pose.y > 66 ? sz - 6000 : sz); hud(); // high up the baked shade is enough: the fine shadows are sent where nothing stands
  };

  // ---------- going from sight to sight ----------
  function go(k) { main = (main + k + MAIN.length) % MAIN.length; if (k < 0 && !MAIN.includes(cur)) main = (main + 1) % MAIN.length; to(MAIN[main]); } // back from a sight beside the tour returns to the last stop
  function to(n) { if (!V[n]) return; cur = n; const i = MAIN.indexOf(n); if (i >= 0) main = i; if (tops !== null) depart(n); area = areaOf(n); fill(); }
  function hold(v) { paused = v; q.pause.textContent = v ? T().play : T().pause; q.pause.setAttribute('aria-pressed', v); }
  R.go = go; R.to = to; R.jumpTo = (u) => { fly = null; bells = []; wait = u * dwell(cur); }; // jumpTo: for tests
  R.start = async (n) => {
    if (R.on) return; build(); R.on = true; K.audio.start(); K.audio.crowd = 0; if (K.dress()) K.dress().visible = false; document.body.className = 'tour'; q.side.classList.toggle('shut', innerWidth < 900 || innerHeight < 560);
    pose = { x: 330, y: 96, z: 250, yaw: -2.42, pitch: -.27, fov: 50 }; fly = null; cur = null; paused = false; hold(false); K.post.cut(); main = 0; to(n || MAIN[0]); q.pause.focus({ preventScroll: true });
    if (!tops) { try { await new Promise(r => setTimeout(r, 120)); tops = await scan(); } catch (e) { console.warn('No height map, the tour cuts from sight to sight', e); tops = false; } if (!R.on) return; } depart(cur);
  };
  R.stop = () => { if (!R.on) return; R.on = false; fly = null; if (NR.lodScale === thin) NR.lodScale = full; thin = 0; bells = []; if (K.dress()) K.dress().visible = true; K.audio.hold(); K.post.cut(); K.menu(); };

  // ---------- the card, the map and the list ----------
  const CSS = `#tour{z-index:3}.tour #tour{display:block}#tour>*{position:absolute;pointer-events:auto}
#tcard{left:22px;bottom:22px;width:min(440px,calc(100vw - 44px));max-height:calc(100vh - 44px);display:flex;flex-direction:column;padding:16px 20px 14px}#tcard>*{flex:none}#tcard>.read{flex:0 1 auto;min-height:0;overflow:auto}#tour .read,#tlist{scrollbar-width:thin;scrollbar-color:#a8916a #0000}#tcard small{color:#6d5a44;font-size:14.5px}#tcard h2{font:400 34px/1.05 var(--num);margin:2px 0 4px}#tcard .yr{color:var(--red)}#tcard p{margin:9px 0 10px;font-size:17px}
#tour .ev{font-size:14.5px;color:#5c4a37;margin:0 0 3px}#tour .ev b{color:var(--ink)}#tour .ev::before{content:"";display:inline-block;width:10px;height:10px;border:1.5px solid var(--ink);margin-right:7px}#tour .ev.photo::before{background:var(--ink)}#tour .ev:is(.partial,.text)::before{background:linear-gradient(90deg,var(--ink) 50%,#0000 50%)}#tour .src{font-size:13.5px;color:#6d5a44}#tour .src a{color:var(--blue)}
#tline{height:4px;background:#2b201822;margin:11px 0 10px}#tline div{height:4px;background:var(--red);width:0}#tcard .bt{display:flex;gap:8px;flex-wrap:wrap}#tour .plain{padding:7px 13px;font-size:16.5px}#tour .plain:hover{background:#fff6}#tour [aria-pressed=true],#tour [aria-expanded=true]:not(.quiet){background:var(--blue);color:#f6ecd2;border-color:var(--blue)}
#tkeys{font-size:13.5px;color:#6d5a44;margin-top:9px}@media(hover:none){#tkeys{display:none}}
#tside{right:22px;top:20px;width:292px;max-height:calc(100vh - 44px);display:flex;flex-direction:column;padding:10px}#tside.shut{display:none}#tabs{display:flex;gap:4px;margin-bottom:8px}#tabs button{flex:1 1 auto;padding:4px 3px;border:1.5px solid #2b201866;background:none;border-radius:2px;font-size:13.5px}#tmap{width:272px;height:272px;display:block;cursor:pointer;flex:none;background:#e6d8b6}
#tlist{list-style:none;margin:8px 0 0;padding:0;overflow:auto;min-height:90px}#tlist button{width:100%;text-align:left;border:0;background:none;padding:5px 6px;font-size:15.5px;line-height:1.2;display:flex;gap:8px}#tlist button:hover{background:#fff6}#tlist i{color:#6d5a44;font-style:normal;font-size:13.5px;display:block}#tlist b{font:400 17px/1.1 var(--num);min-width:20px;text-align:right;color:var(--red)}#tlist [aria-current]{background:var(--blue)!important;color:#f6ecd2}#tlist [aria-current] :is(i,b){color:#cdd3cf}
.card.trip{background:var(--red);border-color:var(--red);color:#fbf1d8}.card.trip :is(small,i){color:#f0d9c0}.card.trip:hover{background:#a23226}
.passed{margin-top:16px}.passed small{display:block;color:#5c4a37;font-size:14.5px;margin:-1px 0 7px}.passed h3{font:400 21px/1 var(--num);margin:0 0 6px}.passed div{max-height:30vh;overflow:auto}.passed button{display:block;width:100%;text-align:left;border:0;border-top:1px solid #2b201833;background:none;padding:7px 8px;font-size:16px;color:var(--blue)}.passed button:before{content:'▸';display:inline-block;width:1.1em;color:var(--red);transition:transform .15s}.passed button[aria-expanded=true]:before{transform:rotate(90deg) translate(.1em,.12em)}.passed button:hover{background:#2b201814;text-decoration:underline}.passed i{color:#6d5a44}.passed p{margin:0 0 8px;font-size:15.5px;padding:0 8px 0 26px}
@media(max-width:899px),(max-height:559px){#tcard{left:8px;right:8px;bottom:8px;width:auto;max-height:48vh;padding:11px 14px}#tcard h2{font-size:26px}#tcard p{font-size:15px;line-height:1.32;margin:6px 0}#tcard .bt{gap:6px}#tcard .plain{flex:1 1 auto;padding:9px 4px;font-size:15px}#tkeys{display:none}#tline{margin:8px 0}#tside{right:8px;top:8px;max-height:calc(52vh - 24px);width:min(292px,calc(100vw - 16px))}#tmap{height:200px}}
@media(max-height:559px) and (min-width:700px){#tcard{right:auto;width:46vw;max-height:calc(100vh - 16px)}#tside{max-height:calc(100vh - 16px)}#tmap{height:150px}}`;
  { const s = el('style'); s.textContent = CSS; document.head.append(s); }
  const btn = (cls, txt, f) => { const b = el('button', cls, txt); b.type = 'button'; b.onclick = (e) => { f(); if (e.detail) b.blur(); }; return b; }; // a click with the mouse leaves the keys free
  function build() {
    if (box) box.remove(); const t = T(); drawn = ''; maps = {}; box = el('div', 'ui panel'); box.id = 'tour'; q = { card: el('div', 'paper'), side: el('div', 'paper') }; q.card.id = 'tcard'; q.side.id = 'tside'; const live = el('div'); live.setAttribute('aria-live', 'polite');
    q.kick = el('small'); q.name = el('h2'); q.sub = el('div'); q.text = el('p'); q.ev = el('div', 'ev'); q.src = el('div', 'src'); live.append(q.kick, q.name, q.sub, q.text, q.ev); const line = el('div'); line.id = 'tline'; line.append(q.bar = el('div')); const row = el('div', 'bt'), keys = el('div', '', t.keys); keys.id = 'tkeys';
    q.pause = btn('plain', t.pause, () => hold(!paused)); q.list = btn('plain', t.map, toggle); row.append(btn('plain', t.prev, () => go(-1)), q.pause, btn('plain', t.next, () => go(1)), q.list, btn('plain', t.leave, R.stop)); q.read = el('div', 'read'); q.read.append(live, q.src); q.card.append(q.read, line, row, keys);
    const tabs = el('div'); tabs.id = 'tabs'; tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', t.areas); q.tabs = AREAS.map((a, i) => { const b = btn('', two(a[0]), () => { area = i; list(); }); tabs.append(b); return b; }); q.map = el('canvas'); q.map.id = 'tmap'; q.map.setAttribute('role', 'img'); q.map.setAttribute('aria-label', t.mapAlt); q.ol = el('ul'); q.ol.id = 'tlist'; q.ol.setAttribute('aria-label', t.list); q.side.append(tabs, q.map, q.ol); box.append(q.card, q.side); document.body.append(box);
    const hit = (e) => { const b = q.map.getBoundingClientRect(), m = maps[area]; let r = null, bd = 24; for (const n of AREAS[area][1]) { const [x, y] = m.T(V[n][0], V[n][1]), d = Math.hypot(x - e.clientX + b.left, y - e.clientY + b.top); if (d < bd) { bd = d; r = n; } } return r; };
    q.map.onclick = (e) => { const n = hit(e); if (n) to(n); }; q.map.onpointermove = (e) => { const n = maps[area] && hit(e); q.map.title = n ? NR.SIGHTS[n][0] : ''; };
  }
  function toggle() { const s = q.side.classList.toggle('shut'); q.list.setAttribute('aria-expanded', !s); drawn = ''; }
  const names = (n) => { const s = NR.SIGHTS[n]; return [s[0], NR.lang === 'et' ? '' : s[1], /1[4-9]\d\d|wide|steps|over|bank/.test(s[2]) || s[0].includes(s[2]) ? '' : NR.sightNote(s)]; };
  function fill() {
    const t = T(), n = cur, s = names(n), a = two(AREAS[areaOf(n)][0]), i = MAIN.indexOf(n), ev = t.ev[NR.SIGHTS[n][3]]; q.kick.textContent = i < 0 ? t.extra(a) : t.stop(i + 1, MAIN.length, a); q.name.textContent = s[0]; q.sub.textContent = ''; q.sub.append(el('span', 'yr', two(YEAR[n])), [s[1], s[2]].filter(Boolean).map(x => ' · ' + x).join('')); q.text.textContent = story(n);
    q.ev.className = 'ev ' + NR.SIGHTS[n][3]; q.ev.textContent = ''; q.ev.append(el('b', '', ev[0] + '. '), ev[1]); q.src.textContent = t.src + ': '; NR.STORIES[n].src.forEach((k, j) => { const [w, h, e] = NR.SOURCES[k], l = el('a', '', NR.lang === 'et' ? e : w); l.href = h; l.target = '_blank'; l.rel = 'noopener'; q.src.append(j ? '; ' : '', l); }); q.read.scrollTop = 0; list(); q.list.setAttribute('aria-expanded', !q.side.classList.contains('shut'));
  }
  function list() {
    drawn = ''; q.tabs.forEach((b, i) => b.setAttribute('aria-pressed', i === area)); if (q.ol.dataset.a !== String(area)) { q.ol.dataset.a = area; q.ol.textContent = ''; for (const n of AREAS[area][1]) { const s = names(n), i = MAIN.indexOf(n), b = btn('', null, () => to(n)), d = el('div', '', s[0]); d.append(el('i', '', [s[1], two(YEAR[n])].filter(Boolean).join(' · '))); b.dataset.n = n; b.append(el('b', '', i < 0 ? '·' : i + 1), d); const li = el('li'); li.append(b); q.ol.append(li); } }
    for (const b of q.ol.querySelectorAll('button')) { const on = b.dataset.n === cur; on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); if (on) { const l = q.ol, y = b.offsetTop - l.offsetTop; if (y < l.scrollTop || y + b.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = y - l.clientHeight / 2 + b.offsetHeight / 2; } }
  }
  function plan(i, w, h, d) { // the map of a district: streets, houses, river, railway
    const c = el('canvas'); c.width = w * d; c.height = h * d; const g = c.getContext('2d'); g.scale(d, d); const P = AREAS[i][1].map(n => V[n]), x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), z0 = Math.min(...P.map(p => p[1])), z1 = Math.max(...P.map(p => p[1])), k = Math.min((w - 40) / Math.max(120, x1 - x0), (h - 40) / Math.max(120, z1 - z0)), X = (x) => w / 2 + (x - (x0 + x1) / 2) * k, Z = (z) => h / 2 + (z - (z0 + z1) / 2) * k;
    const path = (p) => { g.beginPath(); p.forEach((a, j) => g[j ? 'lineTo' : 'moveTo'](X(a[0]), Z(a[1]))); }, water = [NR.RIVER.map(NR.toWorld), ...NR.south.upper]; g.fillStyle = '#e6d8b6'; g.fillRect(0, 0, w, h); g.fillStyle = '#a9bdb8'; for (const p of water) { path(p); g.fill(); } g.lineCap = g.lineJoin = 'round'; for (const s of K.W.streets) { g.strokeStyle = '#f6edd3'; g.lineWidth = Math.max(1.5, s.w * 2 * k); path(s.pts); g.stroke(); }
    g.fillStyle = '#c3ab84'; for (const o of [...K.W.solidClaims, ...K.W.southClaims]) { const x = X(o.x), y = Z(o.z); if (x < -20 || y < -20 || x > w + 20 || y > h + 20) continue; g.save(); g.translate(x, y); g.rotate(o.h); g.fillRect(-o.w / 2 * k, -o.d / 2 * k, o.w * k, o.d * k); g.restore(); } g.strokeStyle = '#4a4038'; g.lineWidth = 1.4; g.setLineDash([5, 3]); path(NR.south.rail); g.stroke();
    return { img: c, T: (x, z) => [X(x), Z(z)] };
  }
  function hud() {
    q.bar.style.width = fly ? 0 : U.clamp(wait / dwell(cur), 0, 1) * 100 + '%'; if (q.side.classList.contains('shut')) return; const w = q.map.clientWidth, h = q.map.clientHeight, d = Math.min(devicePixelRatio, 2), key = [area, w, h, d, pose.x | 0, pose.z | 0, pose.yaw.toFixed(2), look[0].toFixed(2), cur].join(); if (key === drawn || !w) return; drawn = key;
    if (!maps[area] || maps[area].w !== w || maps[area].h !== h) maps[area] = Object.assign(plan(area, w, h, d), { w, h }); const m = maps[area], c = q.map; if (c.width !== w * d || c.height !== h * d) { c.width = w * d; c.height = h * d; } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(m.img, 0, 0); g.scale(d, d);
    { const [x, y] = m.T(pose.x, pose.z), a = pose.yaw + look[0]; g.fillStyle = '#23405a55'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 34, a - .5, a + .5); g.fill(); g.fillStyle = '#23405a'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } // the camera and where it looks
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '11px Georgia'; for (const n of [...AREAS[area][1].filter(n => n !== cur), cur]) { if (areaOf(n) !== area) continue; const [x, y] = m.T(V[n][0], V[n][1]), i = MAIN.indexOf(n), r = n === cur ? 11 : i < 0 ? 4.5 : 8.5; g.fillStyle = n === cur ? '#23405a' : i < 0 ? '#efe3c6' : '#8c2a20'; g.strokeStyle = n === cur ? '#fff8e4' : '#2b2018'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); if (i >= 0) { g.fillStyle = '#fbf1d8'; g.fillText(i + 1, x, y + .5); } }
  }

  // ---------- keys, looking around ----------
  addEventListener('keydown', (e) => { // before the game's own keys
    if (!R.on) return; e.stopImmediatePropagation(); if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code, b = document.activeElement && /^(BUTTON|A)$/.test(document.activeElement.tagName); if ((k === 'Space' || k === 'Enter') && b) return; const f = { ArrowRight: () => go(1), PageDown: () => go(1), ArrowLeft: () => go(-1), PageUp: () => go(-1), Space: () => hold(!paused), KeyL: toggle, KeyM: () => K.audio.mute(), Escape: R.stop }[k]; if (f) { e.preventDefault(); if (!e.repeat) f(); }
  }, true);
  R.init = (o) => { K = o; let from = null; const c = document.querySelector('#view'); c.style.touchAction = 'none'; // o: cam, sun, post, scene, W, audio, menu(), dress()
    c.addEventListener('pointerdown', (e) => { if (R.on && !fly) from = [e.clientX, e.clientY, ...look]; }); addEventListener('pointermove', (e) => { if (!from || !R.on || fly) return; const k = K.cam.fov / 57.3 / innerHeight; look = [U.clamp(from[2] - (e.clientX - from[0]) * k, -1.6, 1.6), U.clamp(from[3] + (e.clientY - from[1]) * k, -.7, .7)]; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { from = null; });
  };
  R.card = (row) => { const t = T(), b = el('button', 'card trip'); b.type = 'button'; b.append(el('small', '', t.kick), el('b', '', t.name), el('i', '', t.sub), el('p', '', t.blurb(MAIN.length)), el('span', '', t.len(minutes(), Object.keys(V).length - MAIN.length))); b.onclick = () => R.start(); row.append(b); }; // beside the stages on the title screen

  // ---------- after a stage or in the pause: the stories of the sights passed ----------
  let seen = [];
  R.words = () => { const s = seen; R.saw(null); for (const n of s) R.saw(n); if (R.on) { const shut = q.side.classList.contains('shut'); build(); q.side.classList.toggle('shut', shut); hold(paused); fill(); } }; // the language was changed
  R.text = { TX, YEAR, AREAS }; R.spot = (n) => { const m = maps[area], b = q.map.getBoundingClientRect(), [x, y] = m.T(V[n][0], V[n][1]); return [b.left + x, b.top + y]; }; // for the test: where a sight is on the page
  R.saw = (n) => { // null: a new run
    if (n && (seen.includes(n) || !NR.STORIES[n])) return; seen = n ? [...seen, n] : []; for (const s of document.querySelectorAll('#pause .sheet,#done .sheet')) { let p = s.querySelector('.passed'); if (!p) { p = el('div', 'passed'); p.addEventListener('keydown', (e) => { if (e.code === 'Enter' || e.code === 'Space') e.stopPropagation(); }); s.append(p); } if (!n) { p.textContent = ''; continue; }
      if (!p.firstChild) p.append(el('h3', '', T().passed), el('small', '', T().open), el('div')); const b = el('button'), m = names(n), txt = el('p', '', story(n)); b.type = 'button'; txt.hidden = true; b.setAttribute('aria-expanded', 'false'); b.append(m[0], el('i', '', ' · ' + two(YEAR[n]))); b.onclick = () => { txt.hidden = !txt.hidden; b.setAttribute('aria-expanded', !txt.hidden); }; p.lastChild.append(b, txt); }
  };
})();
