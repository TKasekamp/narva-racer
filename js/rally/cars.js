// The two cars: the driving figures of the racing roadster, and which car is in use. Times, ghosts and medals are kept apart for each.
(function () {
  // An open two-seater of the late 1930s in race trim, in the manner of the BMW 328 but not a copy of it.
  // Documented for that car: 780 kg, wheelbase 2.40 m, track 1.15 and 1.22 m, two-litre straight six of 80 hp, 126 Nm, four gears.
  // The rest is worked out or guessed: 120 kg of crew and fuel, tuning to some 130 hp, gear ratios with a short hill-climb axle, springs, inertia, brakes, and a little more grip than the saloon, most of it behind, or it weaves at speed.
  const RACER = {
    m: 900, a: 1.22, b: 1.18, t: .595, hcg: .47, Iz: 1500, Ix: 260, Iy: 1050,
    R: .33, Iw: .80, Ie: .085, cda: .55, roll: .016,
    k: [24500, 23000], bump: 1750, reb: 2750, arb: [6500, 1800],
    gears: [3.10, 1.95, 1.36, 1.0], rev: 3.4, final: 4.1, shift: .18, idle: 850, red: 6000,
    brake: 1900, bias: .60, hand: 1450, C: 1.45, B: 1.885, load: .09, grip: 1.08, rear: 1.18,
    up: [3500, 5750], down: [2000, 3900], launch: 2300, drag: [10, .007], lsd: 110,
    wheels: [[1.22, .575], [1.22, -.575], [-1.18, .61], [-1.18, -.61]],
    torque: [[0, 40], [800, 110], [1500, 142], [2500, 165], [3500, 182], [4300, 187], [5000, 181], [5600, 166], [6000, 145], [6400, 60], [6800, 0]],
    points: [[1.80, .70], [1.80, -.70], [-2.02, .70], [-2.02, -.70], [0, .77], [0, -.77]],
    hull: { body: [-.1, .55, 1.86, .22, .68], cabin: [-.35, .95, .50, .22, .42], wheel: [.33, .08] },
    spray: [[-1.42, .61], [-1.42, -.61], [1.05, .70], [1.05, -.70]], lamp: [1.55, .72], engine: 'six', open: true, dial: 200,
  };
  const list = {
    big: { id: 'big', key: '', drive: NR.SALOON, make: NR.carModel, eye: [.75, 1.42] }, // its times keep the names they always had
    racer: { id: 'racer', key: ':racer', drive: RACER, make: NR.roadster, eye: [.45, 1.17],
      // Medal times against those of the saloon on the same road, from test runs with both
      medal: { dry: { forts: .92, town: .923, joad: .922, station: .916 }, wet: { forts: .936, town: .944, joad: .94, station: .944 }, snow: { forts: .942, town: .95, joad: .95, station: .949 } } },
  };
  const C = NR.cars = {
    list, now: list.big,
    use(id) { C.now = list[id] || list.big; NR.useCar(C.now.drive); },
    medal: (stage, road) => C.now.medal && C.now.medal[road][stage] || 1,
    meshes(scene) { // [the car, its ghost], built when first needed
      const c = C.now; if (!c.meshes) { c.meshes = [c.make(), c.make(true)]; for (const m of c.meshes) { m.visible = false; m.userData.moves = true; scene.add(m); } } return c.meshes;
    },
  };
})();
