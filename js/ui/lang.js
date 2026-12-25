// The words of the game in Estonian and English, and the switch between them. Loaded first. Estonian is the default; ?lang=en or the switch changes it, and the choice is remembered.
// Elsewhere: about.js, tour.js and stories.js keep their own words in both languages. Signs, banners and posters in the town are always Estonian.
(function () {
  const NR = window.NR = window.NR || {}, d = document;
  // Each text: [Estonian, English]. In index.html data-t="key" takes the text, data-ta="key" the label read out by screen readers.
  const TX = NR.text = {
    title: ['Narva 1939: kiiruskatsed vanalinnas', 'Narva 1939: Old Town time trials'], sub: ['Kiiruskatsed vanalinnas, 1939', 'Old Town time trials, 1939'], lang: ['Keel', 'Language'],
    lead: ['Ralli, mida kunagi ei toimunud, tänavatel, mida enam ei ole. Teedevõrk on joonistatud 1929. aasta linnaplaani järgi.', 'A rally that never happened, on streets that no longer exist. The road plan is traced from the 1929 city map.'],
    go: ['Alusta katset', 'Start the stage'], len: [(km, n) => `${km} km, ${n} kurvi`, (km, n) => `${km} km, ${n} corners`],
    touch: ['Sõitmiseks on vaja klaviatuuri või mängupulti. Ringkäiku saab vaadata ka puuteekraanil.', 'Driving needs a keyboard or a gamepad. The guided tour also works on a touch screen.'],
    car: ['Auto', 'Car'], car_big: ['Sedaan · 100 hj', 'Saloon · 100 hp'], car_racer: ['Võidusõiduauto · 130 hj', 'Racing roadster · 130 hp'],
    controls: ['<h3>Juhtimine</h3><dl><div><dt><kbd>W A S D</kbd> <kbd>← ↑ ↓ →</kbd></dt><dd>sõitmine</dd></div><div><dt><kbd>tühik</kbd></dt><dd>käsipidur</dd></div><div><dt><kbd>R</kbd></dt><dd>tagasi teele (+5 s)</dd></div><div><dt><kbd>Backspace</kbd></dt><dd>uuesti algusest</dd></div><div><dt><kbd>C</kbd></dt><dd>kaamera</dd></div><div><dt><kbd>G</kbd></dt><dd>kaameraefektid</dd></div><div><dt><kbd>N</kbd></dt><dd>kaardilugeja</dd></div><div><dt><kbd>M</kbd></dt><dd>heli</dd></div><div><dt><kbd>Esc</kbd> <kbd>P</kbd></dt><dd>paus ja jätkamine</dd></div></dl><p>Mängupult: parem päästik on gaas, vasak pidur, A käsipidur.</p>',
      '<h3>Controls</h3><dl><div><dt><kbd>W A S D</kbd> <kbd>← ↑ ↓ →</kbd></dt><dd>drive</dd></div><div><dt><kbd>Space</kbd></dt><dd>handbrake</dd></div><div><dt><kbd>R</kbd></dt><dd>back on the road (+5 s)</dd></div><div><dt><kbd>Backspace</kbd></dt><dd>restart</dd></div><div><dt><kbd>C</kbd></dt><dd>camera</dd></div><div><dt><kbd>G</kbd></dt><dd>camera effects</dd></div><div><dt><kbd>N</kbd></dt><dd>co-driver</dd></div><div><dt><kbd>M</kbd></dt><dd>sound</dd></div><div><dt><kbd>Esc</kbd> <kbd>P</kbd></dt><dd>pause and resume</dd></div></dl><p>Gamepad: right trigger drives, left trigger brakes, A is the handbrake.</p>'], // on the pause screen
    keys: ['<kbd>W A S D</kbd> või <kbd>nooled</kbd> sõitmine, <kbd>tühik</kbd> käsipidur, <kbd>R</kbd> tagasi teele (+5 s), <kbd>Backspace</kbd> uuesti algusest, <kbd>C</kbd> kaamera, <kbd>G</kbd> kaameraefektid, <kbd>N</kbd> kaardilugeja, <kbd>M</kbd> heli, <kbd>Esc</kbd> paus. Sõita saab ka mängupuldiga.',
      '<kbd>W A S D</kbd> or <kbd>arrows</kbd> drive, <kbd>Space</kbd> handbrake, <kbd>R</kbd> reset (+5 s), <kbd>Backspace</kbd> restart, <kbd>C</kbd> camera, <kbd>G</kbd> camera effects, <kbd>N</kbd> co-driver, <kbd>M</kbd> sound, <kbd>Esc</kbd> pause. Gamepads work too.'],
    gfx: ['Graafika', 'Graphics'], auto: ['Automaatne', 'Auto'], low: ['Madal', 'Low'], medium: ['Keskmine', 'Medium'], high: ['Kõrge', 'High'],
    weather: ['Ilm', 'Weather'], wx_clear: ['Selge päev', 'Clear day'], wx_overcast: ['Pilves', 'Overcast'], wx_rain: ['Vihm', 'Rain'], wx_mist: ['Hommikune udu', 'Morning mist'], wx_evening: ['Õhtu', 'Evening'], wx_night: ['Suveöö', 'Summer night'], wx_winter: ['Talv (lisa)', 'Winter (extra)'],
    road_dry: ['kuiv tee', 'dry road'], road_wet: ['märg tee', 'wet road'], road_snow: ['lumine tee', 'snow'],
    busy: ['Ilm muutub…', 'Changing the weather…'], load: ['Laome munakive…', 'Laying cobblestones…'], load_town: ['Ehitame linna…', 'Building the town…'], load_light: ['Laseme päikese sisse…', 'Letting the sun in…'], load_crowd: ['Kutsume rahva tänavale…', 'Calling out the crowd…'],
    no_gpu: ['Mäng vajab WebGPU või WebGL 2 tuge. Proovi Chrome’i, Edge’i, Firefoxi või Safari uusimat versiooni ja lülita riistvarakiirendus sisse.', 'This game needs WebGPU or WebGL 2. Try a current Chrome, Edge, Firefox or Safari, with hardware acceleration switched on.'],
    no_start: ['Mäng ei käivitunud selles arvutis. Proovi Chrome’i, Edge’i, Firefoxi või Safari uusimat versiooni.', 'The game could not start on this computer. Try a current Chrome, Edge, Firefox or Safari.'],
    stage: ['Katse', 'Stage'], best: ['Parim aeg', 'Best'], none: ['Aega veel pole', 'No time set'], gold: ['Kuld', 'Gold'], split: ['Vaheaeg', 'Split'], map: ['Katse kaart', 'Map of the stage'],
    forts: ['Kiire ja avar: Jaanilinnast üle silla, piki jõeäärt ja ümber vanalinna serva Hermanni linnuse juurde.', 'Fast and open: from Ivangorod over the bridge, along the river, and round the edge of the Old Town to Hermann castle.'],
    town: ['Kitsad munakivitänavad: tuntuimad majad, mõlemad suured kirikud ja finiš Raekoja platsil.', 'Tight and cobbled: the best-known houses, both big churches, and a finish on the Town Hall square.'],
    joad: ['Aleksandri kiriku juurest üle raudtee, täie hooga mööda puiesteed, suurte vabrikute alt ja üle kanjoni jugade juurde.', 'From the Alexander church over the railway, flat out down the avenue, under the great mills, and across the gorge to the waterfalls.'],
    station: ['Joaoru rohelised tänavad ja kaks kirikut, Peetri turg, siis linnuste vahelt üle jõe.', 'Garden streets and two churches in Joaorg, Peter’s market, then between the castles and over the river.'],
    paused: ['Paus', 'Paused'], resume: ['Jätka', 'Resume'], restart: ['Alusta uuesti', 'Restart'], stages: ['Katsed', 'Stages'],
    done: ['Katse aeg', 'Stage time'], again: ['Sõida uuesti', 'Run it again'], m_gold: ['Kuldmedal', 'Gold medal'], m_silver: ['Hõbemedal', 'Silver medal'], m_bronze: ['Pronksmedal', 'Bronze medal'],
    record: [(s) => `Uus parim aeg, ${s} s kiirem`, (s) => `New best by ${s} s`], first: ['Esimene kirja pandud aeg', 'First time on the board'], off: [(s) => `+${s} s parimast ajast`, (s) => `+${s} s off your best`], penalty: [(s) => `koos ajakaristusega ${s} s`, (s) => `includes ${s} s penalty`],
    back: ['Tagasi teel, +5 s', 'Back on the road, +5 s'], rolled: ['Auto käis üle katuse, +5 s', 'Rolled over, +5 s'], wrong: ['Vale suund', 'Wrong way'], stuck: ['Vajuta R, et teele tagasi saada (+5 s)', 'Press R to reset (+5 s)'],
    sound1: ['Heli sees', 'Sound on'], sound0: ['Heli väljas', 'Sound off'], voice1: ['Kaardilugeja räägib', 'Co-driver on'], voice0: ['Kaardilugeja vaikib', 'Co-driver off'], voiceless: ['Eestikeelset häält pole, kurvid on ekraanil', 'No voice found, the corners are on screen'], fx1: ['Kaameraefektid sees', 'Camera effects on'], fx0: ['Kaameraefektid väljas', 'Camera effects off'],
    // Spoken pace notes, and the letter for a hairpin on the written ones
    hair: ['J', 'H'], left: ['vasak', 'left'], right: ['parem', 'right'], into: [', kohe ', ' into '], turn: [['juuksenõel', 'üks', 'kaks', 'kolm', 'neli', 'viis', 'kuus'], ['hairpin', 'one', 'two', 'three', 'four', 'five', 'six']],
  };

  const known = (l) => l === 'et' || l === 'en', ask = () => { try { return JSON.parse(localStorage.getItem('nr2:lang')); } catch (e) { return null; } }, url = new URLSearchParams(location.search).get('lang'), kept = ask(), told = [];
  NR.lang = known(url) ? url : known(kept) ? kept : 'et';
  NR.t = (k, ...a) => { const v = TX[k] && TX[k][NR.lang === 'et' ? 0 : 1]; if (v == null) { console.error('No text for ' + k); return k; } return typeof v === 'function' ? v(...a) : v; };
  NR.num = (x, n = 2) => { const s = x.toFixed(n); return NR.lang === 'et' ? s.replace('.', ',') : s; };
  NR.day = (iso) => NR.lang === 'et' ? iso.split('-').map(Number).reverse().join('.') : iso; // 25.12.2026
  NR.sightNote = (s) => NR.lang === 'et' && s[4] || s[2]; // address, year or place of a sight, see NR.SIGHTS
  NR.onLang = (f) => told.push(f); // called after every change
  function apply() {
    d.documentElement.lang = NR.lang; for (const e of d.querySelectorAll('[data-t]')) e.innerHTML = NR.t(e.dataset.t); for (const e of d.querySelectorAll('[data-ta]')) e.setAttribute('aria-label', NR.t(e.dataset.ta));
    for (const b of d.querySelectorAll('.lang button')) b.setAttribute('aria-pressed', b.dataset.lang === NR.lang); if (NR.about) NR.about.refresh(); for (const f of told) f();
  }
  NR.setLang = (l) => { if (!known(l) || l === NR.lang) return; NR.lang = l; apply(); };
  for (const b of d.querySelectorAll('.lang button')) b.onclick = (e) => {
    NR.setLang(b.dataset.lang); if (e.detail) b.blur(); try { localStorage.setItem('nr2:lang', JSON.stringify(NR.lang)); } catch (x) { }
    try { const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.set('lang', NR.lang); history.replaceState(null, '', u); } } catch (x) { } // so that a reload keeps the choice
  };
  apply();
})();
