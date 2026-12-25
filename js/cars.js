// The two cars: driving figures of the second one, the choice on the title screen, times and medals kept apart.
(function () {
  // Every text a player can see, in English and Estonian
  const TEXT = {
    label: { en: 'Car', et: 'Auto' },
    big: { en: 'Eight-cylinder saloon', et: 'Kaheksasilindriline sedaan' }, bigTip: { en: 'Heavy and strong, rear-wheel drive.', et: 'Raske ja võimas, tagaveoga.' },
    dkw: { en: 'DKW F8, 20 hp', et: 'DKW F8, 20 hj' }, dkwTip: { en: 'Light two-stroke with front-wheel drive. It gains speed slowly, so keep what you have. Lift off to tighten a corner.', et: 'Kerge kahetaktiline esiveoga auto. Kogub hoogu aeglaselt, nii et hoia kiirust. Kui auto kurvist välja kandub, tõsta jalg gaasilt.' },
  };
  const say = (k) => TEXT[k][NR.lang] || TEXT[k].en;

  // DKW F8 Meisterklasse, 1939. Documented: 750 kg, wheelbase 2.60 m, track 1.19 and 1.25 m, 692 cc, 20 PS at 3500 rpm, 49 Nm at 2500,
  // three gears, front-wheel drive, freewheel with a lock, 85 km/h. All else is worked out from these or guessed: 140 kg of crew, share of weight
  // on the front, inertia, springs, tyres 5.00-16, gear ratios (third set so that 3500 rpm is 85 km/h, first so that
  // it climbs the steepest ramp, 26 %), torque curve between the known points, brakes, a little more grip than the heavy car, and chains on the front wheels in snow.
  const DKW = {
    m: 890, a: 1.17, b: 1.43, t: .61, hcg: .56, Iz: 1330, Ix: 270, Iy: 1200,
    R: .33, Iw: .75, Ie: .045, cda: .68, roll: .017,
    k: [22500, 18000], bump: 1550, reb: 2450, arb: [1800, 6500],
    gears: [4.2, 2.0, 1.0], rev: 4.4, final: 5.1, shift: .20, idle: 750, red: 4300,
    brake: 1300, bias: .60, hand: 1200, C: 1.45, B: 1.885, load: .09, grip: 1.08,
    up: [2700, 4150], down: [1700, 3550], launch: 1700, drag: [8, .006], lsd: 25, fwd: true, free: true, chains: 1.4,
    wheels: [[1.17, .595], [1.17, -.595], [-1.43, .625], [-1.43, -.625]],
    torque: [[0, 20], [600, 32], [1200, 42], [1800, 47], [2500, 49], [3000, 45.5], [3500, 40.1], [4000, 32], [4400, 18], [4800, 0]],
    points: [[1.78, .68], [1.78, -.68], [-2.18, .60], [-2.18, -.60], [0, .73], [0, -.73]],
    hull: { body: [-.15, .54, 1.85, .22, .68], cabin: [-.65, .98, .90, .26, .54], wheel: [.33, .065] },
    spray: [[-1.68, .62], [-1.68, -.62], [.88, .70], [.88, -.70]], lamp: [1.30, .84], sound: true,
  };

  const list = {
    big: { id: 'big', key: '', drive: NR.V8, make: NR.carModel, eye: [.75, 1.42] }, // its times keep the names they always had
    dkw: { id: 'dkw', key: ':dkw', drive: DKW, make: NR.dkw, eye: [.36, 1.30],
      // Medal times against those of the first car on a dry road. A proposal: silver lies a few per cent above the test driver's time; no person has driven for them yet
      medal: { dry: { forts: 1.43, town: 1.50, joad: 1.37, station: 1.43 }, wet: { forts: 1.52, town: 1.59, joad: 1.48, station: 1.52 }, snow: { forts: 1.51, town: 1.63, joad: 1.57, station: 1.57 } } },
  };
  let smoke = null, puff = 0;
  const C = NR.cars = {
    list, now: list.big, text: TEXT,
    use(id) { C.now = list[id] || list.big; NR.useCar(C.now.drive); },
    medal: (stage, road) => C.now.medal && C.now.medal[road][stage],
    meshes(scene) { // [the car, its ghost]
      const c = C.now; if (!c.meshes) { c.meshes = [c.make(), c.make(true)]; for (const m of c.meshes) { m.visible = false; m.userData.moves = true; scene.add(m); } } return c.meshes;
    },
    menu(box, pick) {
      box.textContent = ''; C.words = () => C.menu(box, pick); // called again when the language changes
      const s = document.createElement('select'); s.id = 'car'; box.append(say('label') + ' ', s); s.innerHTML = Object.keys(list).map(k => `<option value="${k}">${say(k)}</option>`).join(''); s.value = C.now.id;
      const tip = () => { box.title = say(s.value + 'Tip'); }; tip(); s.onchange = () => { tip(); s.blur(); pick(s.value); };
    },
    tick(dt, car, scene, on) { // blue haze of the oil in a two-stroke's petrol, thick when it pulls away
      if (!C.now.drive.sound) { if (smoke) smoke.tick(dt); return; } if (!smoke) smoke = NR.dust(scene, 48, { color: [.42, .46, .54], rise: .35, fade: .75, size: .12, grow: 1.5, alpha: .30 });
      puff += on && dt ? dt * (5 + car.load * 16) : 0; while (puff > 1) { puff--; const c = Math.cos(car.h), s = Math.sin(car.h); smoke.puff(car.x - c * 2.1 - s * .36, car.y + .05, car.z - s * 2.1 + c * .36, .35 + car.load * .65); } smoke.tick(dt);
    },
  };
})();
