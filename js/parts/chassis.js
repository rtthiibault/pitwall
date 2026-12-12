import {PI, TAU, sides, X, Y, profile, radial} from './kit.js';

export function chassis(k, id, l) {
  const {m, block, at, box, disk, ring, ball, plate, round, patch, turn, bore, loft, rod, pipe, screw, flange, union} = k,
    n = l / 5;
  if (id === 'mono' || id === 'halo') {
    const full = id === 'mono',
      width = 0.751 - 0.065 * n;
    at([0, 0, 0], [0, 0.66, 0], () => {
      block(0, -0.4, 0);
      if (full) {
        loft(m.cf, [
          [-1.78, 0, 0.03, 0.69, 0.65, 0.31],
          [-1.23, 0, 0.031, width, 0.643, 0.42],
          [-0.9, 0, -0.25, width, 0.37, 0.45],
          [0.58, 0, -0.23, 0.67, 0.39, 0.39],
          [1.33, 0, -0.035, 0.59, 0.471, 0.4],
          [2.43, 0, 0.12, 0.43 - 0.075 * n, 0.393, 0.35],
        ]);
        round(m.edge, 0, 0.121, 2.44, 0.819 - 0.15 * n, 0.746, 0.036, 0.105);
        for (const s of sides) for (const h of sides) screw(0.302 * s, 0.12 + 0.284 * h, 2.47, 0.038);
        loft(m.grip, [
          [-1.39, 0, 0.62, 0.47, 0.35],
          [-1, 0, 0.553, 0.413, 0.321],
          [-0.89, 0, 0.48, 0.366, 0.26],
        ]);
      }
      for (const s of sides) {
        loft(m.cf, [
          [-1.38, s * 0.551, 0.114, 0.19, 0.477],
          [-0.75, s * 0.581, 0.07, 0.131, 0.413],
          [0.022, s * 0.558, 0.025, 0.115 - 0.04 * n, 0.274],
          [0.816, s * 0.419, 0.031, 0.236, 0.32],
          [1.214, s * 0.24, 0.104, 0.34, 0.289],
        ]);
        pipe(m.edge, 0.068, [
          [s * 0.455, 0.54, -1.26],
          [s * 0.52, 0.356, -0.58],
          [s * 0.51, 0.261, 0.031],
          [s * 0.4, 0.285, 0.586],
          [0, 0.336, 0.886],
        ]);
        round(m.ti, s * 0.58, 0.456, -0.918, 0.244, 0.33, 0.043, 0.039, Y);
        for (const d of sides) screw(s * 0.643, 0.49, -0.918 + 0.107 * d, 0.027, Y);
      }
      block(0, 0.25, -0.28);
      loft(m.rubber, [
        [-1.061, 0, 0.431, 0.421, 0.273],
        [-0.799, 0, 0.237, 0.48, 0.274],
        [-0.382, 0, 0.032, 0.362, 0.146],
        [0.309, 0, 0.012, 0.444, 0.118],
      ]);
      for (const s of sides) {
        const belt = [
          [s * 0.223, 0.687, -1.03],
          [s * 0.231, 0.511, -0.722],
          [s * 0.207, 0.237, -0.358],
          [s * 0.039, 0.15, -0.034],
        ];
        patch(m.red, 1, 3, (u, v, i, j) => {
          const [x, y, z] = belt[j];
          return [x + 0.118 * (u - 0.5), y, z];
        });
        round(m.steel, s * 0.215, 0.392, -0.527, 0.146, 0.039, 0.079, 0.011, [0.56, 0, 0]);
      }
      disk(m.al, 0, 0.168, -0.034, 0.112, 0.053, Y);
      disk(m.dark, 0, 0.201, -0.034, 0.077, 0.034, Y);
      block(0, 0.61, 0);
      const hoop = [
        [0.58, 0.479, -0.927],
        [0.594, 0.793, -0.61],
        [0.588, 0.963, 0.065],
        [0.435, 0.977, 0.571],
        [0, 0.924, 0.783],
      ];
      const path = hoop.concat(
        hoop
          .slice(0, -1)
          .reverse()
          .map(([x, y, z]) => [-x, y, z])
      );
      pipe(m.edge, 0.091, path, 64, 24);
      pipe(
        m.cf,
        0.053,
        path.map(([x, y, z]) => [x, y + 0.062, z - 0.067 * n]),
        64
      );
      pipe(
        m.red,
        0.012,
        path.map(([x, y, z]) => [x * 1.135, y + 0.062, z + 0.053]),
        64
      );
      loft(m.cf, [
        [0.695, 0, 0.923, 0.111, 0.065],
        [0.771, 0, 0.89, 0.075, 0.103],
        [0.866, 0, 0.704, 0.053, 0.219],
        [0.967, 0, 0.476, 0.046, 0.16],
        [1.05, 0, 0.382, 0.116, 0.039],
      ]);
      round(m.ti, 0, 0.343, 1, 0.244, 0.242, 0.043, 0.034, Y);
    });
    return full ? 'Section du caisson avant et épaisseur des flancs du cockpit' : 'Carénage de l’arceau et raccord avec le montant central';
  }
  if (id === 'ballast' || id === 'balance') {
    const tray = id === 'balance',
      w = tray ? 0.86 : 1.04,
      d = tray ? 2.36 : 1.14;
    at([0, 0, 0], [0.15, 0.84, 0], () => {
      block(0, -0.23, 0);
      loft(m.edge, [
        [-d, 0, 0, w * 0.63, 0.074, 0.36],
        [0, 0, 0, w, 0.078, 0.3],
        [d, 0, 0, w * 0.72, 0.074, 0.38],
      ]);
      for (const s of sides) {
        pipe(m.ti, 0.03, [
          [s * w * 0.611, 0.078, -d],
          [s * w * 0.97, 0.08, 0],
          [s * w * 0.7, 0.078, d],
        ]);
        for (let i = 0; i < 3; i++) {
          const z = (i - 1) * d * 0.59 + (tray ? 0.36 * (n - 0.5) : 0);
          block(0.26 * s, 0.25 + 0.12 * i, 0);
          const x = s * w * 0.349;
          round(m.steel, x, 0.174, z, w * 0.55, d * 0.54, 0.167 - 0.046 * n, 0.073, Y);
          round(m.ti, x, 0.267 - 0.022 * n, z, w * (0.164 + 0.211 * n), d * 0.415, 0.026, 0.057, Y);
          for (const j of sides) screw(x, 0.29 - 0.022 * n, z + j * d * 0.14, 0.055, Y);
        }
      }
    });
    return tray ? 'Position longitudinale des masses dans le fond du châssis' : 'Usinage des blocs de lest et empreinte de fixation';
  }
  function eye(x, y, z, r, rot) {
    bore(m.ti, x, y, z, r, r * 0.49, r * 0.87, rot, 24);
    bore(m.al, x, y, z, r * 0.65, r * 0.35, r * 1.05, rot, 24);
  }
  function upright(x, y, z, drive) {
    at([x, y, z], [0, -PI / 2, 0], () => {
      plate(
        m.ti,
        [0, 0, 0],
        [
          [-0.22, -0.56],
          [0.122, -0.57],
          [0.31, -0.117],
          [0.247, 0.24],
          [0.084, 0.58],
          [-0.13, 0.561],
          [-0.307, 0.207],
          [-0.37, -0.195],
        ],
        0.183,
        null,
        0.015,
        [
          [0, 0, 0.225],
          [0, 0.391, 0.061],
          [0, -0.392, 0.07],
        ]
      );
      bore(m.al, 0, 0, 0.057, 0.322, 0.194, 0.255);
      bore(m.dark, 0, 0, 0.16, 0.253, 0.168, 0.126);
      bore(m.steel, 0, 0, 0.253, 0.183, 0.092, 0.402);
      bore(m.graphite, 0, 0, 0.318, 0.316, 0.134, 0.07);
      flange(0, 0, 0.361, 0.244, 5);
      if (drive) disk(m.gold, 0, 0, 0.397, 0.125, 0.061, null, 12);
    });
  }
  if (id === 'susp_f' || id === 'susp_r') {
    const rear = id === 'susp_r',
      h = rear ? -1 : 1;
    block(-0.52, 0, 0);
    upright(-1.3, 0, 0, rear);
    for (const s of sides) {
      const y = s * 0.53;
      block(0, 0.39 * s, 0);
      for (const t of sides) {
        const a = [-1.26, y, t * 0.028],
          b = [1.29, y * 0.824 + 0.21 * n * t, 0.972 * t];
        rod(m.cf, 0.114, a, b, 0.039 + 0.012 * (1 - n));
        eye(...b, 0.108, Y);
        disk(m.al, ...a, 0.07, 0.192, Y);
      }
    }
    block(0.23, 0.18 * h, 0.38);
    // Décalage vers l’arrière pour dégager le demi-arbre sur toute la diagonale.
    const pivot = [1.279, h * (0.71 + 0.179 * n), rear ? -0.372 : -0.163];
    const start = [-1.236, -h * 0.47, -0.103];
    rod(m.cf, 0.068, start, pivot, 0.047);
    eye(...start, 0.084);
    at(
      pivot,
      null,
      () => {
        const arm = [
          [-0.125, -0.041],
          [-0.046, -0.108],
          [0.321, -0.084],
          [0.358, 0.028],
          [0.217, 0.26],
          [0.122, 0.205],
        ];
        plate(m.ti, [0, 0, 0], arm, 0.144, null, 0.012, [[0.192, 0.067, 0.041]]);
        for (const [x, y, r] of [
          [0, 0, 0.088],
          [0.28, -0.022, 0.047],
          [0.191, 0.191, 0.047],
        ]) {
          disk(m.graphite, x, y, 0, r, 0.183);
          for (const t of sides) screw(x, y, t * 0.102, r * 0.733, t < 0 ? [0, PI, 0] : null);
        }
      },
      [1, h, 1]
    );
    rod(m.steel, 0.036, [-1.219, -0.152, 0.231], [1.316, -0.035, 0.44]);
    eye(1.316, -0.035, 0.44, 0.085, Y);
    eye(-1.219, -0.152, 0.231, 0.085, Y);
    if (rear) {
      block(0, 0, -0.51);
      rod(m.ti, 0.094, [-1.21, 0, 0], [1.5, 0, 0]);
      for (const s of sides) for (let i = 0; i < 4; i++) disk(m.rubber, 1.077 * s + i * 0.058, 0, 0, 0.189 - i * 0.015, 0.051, X);
    }
    return rear ? 'Tirant, ancrages des triangles et passage du demi-arbre' : 'Poussoir, basculeur et inclinaison des triangles superposés';
  }
  if (id === 'dampers') {
    block(-0.45, 0, 0);
    eye(-1.86, 0, 0, 0.194);
    disk(m.al, -1.451, 0, 0, 0.107, 0.628, X);
    turn(
      m.ti,
      0,
      0,
      0,
      [
        [0.121, -1.44],
        [0.226, -1.34],
        [0.236, -1.18],
        [0.218, -0.98],
        [0.218, 0.33],
        [0.185, 0.41],
      ],
      X
    );
    for (let i = 0; i < 10; i++) ring(m.steel, -1.278 + i * 0.036, 0, 0, 0.227, 0.011, X);
    block(0.57, 0, 0);
    disk(m.al, 0.92, 0, 0, 0.103, 1.667, X);
    eye(1.86, 0, 0, 0.189);
    for (const s of sides) {
      disk(m.gold, s * 0.998, 0, 0, 0.367, 0.109, X);
      ring(m.dark, s * 1.003, 0, 0, 0.369, 0.017, X);
    }
    block(0, 0.6, 0);
    pipe(
      m.graphite,
      0.053 + 0.013 * n,
      profile(185, (t) => [1.87 * t - 0.935, 0.293 * Math.sin(t * TAU * (9 - 2 * n)), 0.293 * Math.cos(t * TAU * (9 - 2 * n))]),
      260
    );
    block(0, -0.49, 0);
    disk(m.ti, -0.79, -0.528, 0, 0.18, 1.26, X);
    for (const s of sides) disk(m.blue, -0.79 + s * 0.573, -0.528, 0, 0.183, 0.071, X);
    union(-0.072, -0.528, 0, 0.1, X, m.gold);
    rod(m.ti, 0.087, [-1.25, 0, 0], [-1.25, -0.508, 0]);
    return 'Pas des spires autour de l’amortisseur central et diamètre du fil';
  }
  if (id === 'arb' || id === 'steering') {
    const rack = id === 'steering';
    disk(m.steel, 0, 0, 0, 0.086 + 0.022 * n, rack ? 3.68 : 3.202, X);
    for (const s of sides) {
      block(0.32 * s, 0, 0);
      if (rack) {
        disk(m.ti, 0.614 * s, 0, 0, 0.189, 1.242, X);
        for (let i = 0; i < 7; i++) disk(m.rubber, s * (1.231 + i * 0.059), 0, 0, 0.197 - i * 0.012, 0.051, X);
        eye(s * 1.942, 0, 0, 0.136, Y);
        union(s * 0.686, 0.221, 0, 0.085, Y);
      } else {
        round(m.ti, s * 1.128, 0, 0, 0.41, 0.437, 0.206, 0.088, X);
        bore(m.gold, 1.226 * s, 0, 0, 0.173, 0.09, 0.07, X);
        plate(
          m.cf,
          [s * 1.49, 0, 0],
          [
            [-1.16, 0.124],
            [-1.188, -0.04],
            [-0.074, -0.173],
            [0.132, -0.068],
            [0.106, 0.151],
            [-0.54, 0.038 + 0.125 * n],
          ],
          0.127,
          X
        );
        block(0.31 * s, 0.42, 0.23);
        rod(m.steel, 0.043, [s * 1.493, 0, 1.047], [s * 1.493, 0.783, 1.19]);
        for (const y of [0, 0.783]) eye(s * 1.493, y, 1.047 + y * 0.18, 0.109, X);
      }
    }
    if (rack) {
      block(0, 0.426, 0.379);
      const a = 0.531 + 0.23 * n;
      at([0, 0.076, 0], [-a, 0, 0], () => {
        disk(m.ti, 0, 0, 0.201, 0.276, 0.616);
        disk(m.al, 0, 0, 0.524, 0.245, 0.083);
        disk(m.steel, 0, 0, 0.867, 0.096, 0.633);
        flange(0, 0, 0.57, 0.181, 6);
        for (let i = 0; i < 3; i++) ring(m.gold, 0, 0, 0.858 + i * 0.086, 0.092, 0.012);
      });
      pipe(m.ti, 0.024, [
        [-0.677, 0.263, 0],
        [-0.576, 0.352, 0.176],
        [0, 0.342, 0.21],
        [0.591, 0.331, 0.174],
        [0.68, 0.27, 0],
      ]);
    }
    return rack
      ? 'Inclinaison du pignon de direction et section de la crémaillère'
      : 'Profil des lames de réglage et section de la barre de torsion';
  }
  function nut(z) {
    disk(m.dark, 0, 0, z, 0.18, 0.18, null, 12);
    bore(m.gold, 0, 0, z + 0.086, 0.173, 0.112, 0.083, null, 12);
    bore(m.ti, 0, 0, z + 0.121, 0.096, 0.071, 0.071);
    disk(m.dark, 0, 0, z + 0.131, 0.069, 0.013);
    for (const s of sides) box(m.red, s * 0.081, 0, z + 0.158, 0.033, 0.068, 0.015);
  }
  if (id === 'rims' || id === 'tyres') {
    const tyre = id === 'tyres';
    block(0, 0, -0.416);
    turn(
      m.graphite,
      0,
      0,
      0,
      [
        [0.942, -0.65],
        [1, -0.65],
        [1, -0.611],
        [0.947, -0.568],
        [0.921, -0.321],
        [0.882, -0.219],
        [0.89, 0.356],
        [0.949, 0.412],
        [0.951, 0.546],
        [1, 0.623],
        [1, 0.663],
        [0.931, 0.663],
        [0.915, 0.441],
        [0.856, 0.381],
        [0.842, -0.231],
        [0.902, -0.572],
        [0.942, -0.65],
      ],
      null,
      80
    );
    for (const s of sides) ring(m.steel, 0, 0, s * 0.64, 0.986, 0.017);
    block(0, 0, 0.175);
    radial(10, (c, s, a) => {
      at([0, 0, 0], [0, 0, a], () => {
        const t = 0.088 - 0.036 * n;
        plate(
          m.ti,
          [0, 0, 0.448],
          [
            [0.18, -0.088],
            [0.48, -t],
            [0.873, -t - 0.035],
            [0.94, t],
            [0.691, t],
            [0.218, 0.08],
          ],
          0.121,
          [0, 0.159, 0],
          0.014
        );
        plate(
          m.graphite,
          [0, 0, 0.522],
          [
            [0.21, -0.032],
            [0.908, -0.021],
            [0.898, 0.022],
            [0.218, 0.043],
          ],
          0.013,
          [0, 0.16, 0],
          0
        );
      });
    });
    disk(m.graphite, 0, 0, 0.423, 0.271, 0.217);
    flange(0, 0, 0.541, 0.226, 5);
    union(-0.532, 0.694, 0.509, 0.043, null, m.ti);
    block(0, 0, 0.662);
    nut(0.609);
    if (tyre) {
      block(0, 0, -1.061);
      const w = 0.686 + 0.073 * n;
      const half = [
        [0.978, 0.546],
        [0.957, 0.621],
        [1.039, 0.694],
        [1.241, w + 0.042],
        [1.38, w + 0.024],
        [1.46, w],
        [1.509, w - 0.058],
        [1.527, w - 0.186],
        [1.532, 0],
      ];
      turn(
        m.rubber,
        0,
        0,
        0,
        half
          .slice(0, -1)
          .map(([r, z]) => [r, -z])
          .concat(half.slice().reverse()),
        null,
        96
      );
      for (const s of sides) {
        ring(m.grip, 0, 0, s * (w + 0.034), 1.318, 0.011);
        ring(m.red, 0, 0, s * (w + 0.042), 1.215, 0.024);
        ring(m.grip, 0, 0, s * w, 1.44, 0.008);
        // Marquages vulcanisés sur le flanc, sans modifier la bande de roulement slick.
        for (const t of sides)
          for (let i = -6; i <= 6; i++) {
            const a = i * 0.078;
            box(i === -6 ? m.white : m.red, 1.344 * t * Math.sin(a), 1.344 * t * Math.cos(a), s * (w + 0.037), 0.074, 0.095, 0.017, [
              0,
              0,
              -a - 0.23,
            ]);
          }
      }
    }
    return tyre ? 'Profil des épaules du slick et déformation du flanc' : 'Amincissement des branches entre le moyeu et le voile de jante';
  }
  if (id === 'hubs') {
    upright(0, 0, 0, false);
    bore(m.steel, -0.586, 0, 0, 0.151, 0.093, 0.405, X);
    block(-0.52, 0, 0);
    radial(16, (c, s) => ball(m.ceramic, -0.521, c * 0.223, s * 0.223, 0.048 + 0.012 * n));
    for (const d of sides) {
      bore(m.steel, -0.521 + d * 0.093, 0, 0, 0.287, 0.159, 0.059, X);
    }
    block(-0.84, 0, 0);
    at([-0.82, 0, 0], [0, -PI / 2, 0], () => nut(0));
    return 'Diamètre des billes et pistes du roulement de moyeu';
  }
  if (id === 'brakes' || id === 'brake_life') {
    const endurance = id === 'brake_life',
      d = 0.077 + 0.023 * n;
    block(0, 0, -0.41);
    // Couronne carbone ventilée, deux pistes de friction et cloche flottante.
    bore(m.graphite, 0, 0, 0, 1.009, 0.677, d * 2, null, 96);
    for (const s of sides) {
      for (const r of [0.712, 0.737, 0.88, 0.953, 0.989]) ring(m.grip, 0, 0, s * d, r, 0.003, null, 72);
    }
    for (let i = 0; i < 4; i++)
      radial(
        84 + 6 * l,
        (c, s, a) => {
          disk(m.rubber, c * 1.009, s * 1.009, (i - 1.5) * d * 0.489, 0.015, 0.006, [0, PI / 2, a, 'ZXY'], 8);
        },
        i * 0.029
      );
    block(0, 0, 0.028);
    bore(m.ti, 0, 0, 0.017, 0.716, 0.544, 0.104);
    bore(m.dark, 0, 0, 0.07, 0.323, 0.167, 0.24);
    radial(12, (c, s, a) => {
      plate(
        m.ti,
        [0, 0, 0.064],
        [
          [0.25, -0.068],
          [0.511, -0.021],
          [0.62, -0.085],
          [0.667, 0.076],
          [0.47, 0.05],
          [0.241, 0.113],
        ],
        0.077,
        [0, 0, a],
        0.008
      );
      disk(m.steel, c * 0.675, s * 0.675, 0.086, 0.049, 0.043);
      screw(c * 0.675, s * 0.675, 0.117, 0.031);
    });
    flange(0, 0, 0.193, 0.267, 6);
    block(0, 0, 0.465);
    nut(0.279);
    const pad = [
      [0.553, 0.496],
      [0.693, 0.176],
      [0.693, -0.176],
      [0.553, -0.496],
      [0.815, -0.589],
      [1.022, -0.199],
      [1.022, 0.199],
      [0.815, 0.589],
    ];
    const edge = 0.036 + 0.062 * n;
    const cheek = [
      [0.66, 0],
      [0.658, 0.156],
      [0.565, 0.374],
      [0.586, 0.471],
      [0.719, 0.63],
      [0.813, 0.655],
      [0.944, 0.537],
      [0.984, 0.403],
      [1.066 - edge, 0.236],
      [1.119, 0.126],
    ];
    const shape = cheek.concat(
      cheek
        .slice(1)
        .reverse()
        .map(([x, y]) => [x, -y])
    );
    const ports = sides.map((t) => [
      [0.713, t * 0.209],
      [0.83, t * (0.175 - 0.04 * n)],
      [0.926, t * 0.224],
      [0.849, t * (0.248 + 0.046 * n)],
    ]);
    for (const s of sides) {
      block(0.42, 0, 0.38 * s);
      plate(m.graphite, [0, 0, (d + 0.044) * s], pad, 0.082);
      plate(m.hot, [0.009, 0, (d + 0.167) * s], shape, 0.169, null, 0.012, ports);
      for (let j = -1; j <= 1; j++) {
        const x = 0.899 - 0.093 * j * j,
          y = 0.369 * j,
          z = (d + 0.242) * s,
          r = 0.148 + 0.013 * j - 0.021 * n;
        disk(m.ti, x, y, z, r, 0.118);
        disk(m.hot, x, y, z + s * 0.068, r * 0.83, 0.051);
        screw(x, y, z + s * 0.099, 0.044);
        for (const t of sides) rod(m.hot, 0.024, [x, y + t * r * 0.56, z + s * 0.067], [x + 0.144, y + t * 0.114, z + s * 0.004]);
        if (endurance) for (let h = -2; h <= 2; h++) box(m.ti, x, y + h * 0.035, z + s * 0.098, 0.18, 0.015, 0.018);
        else ring(m.gold, x, y, z + s * 0.079, r * 0.838, 0.009);
      }
      for (const t of sides) {
        screw(0.774, 0.551 * t, s * (d + 0.264), 0.044, s < 0 ? [0, PI, 0] : null);
        for (let i = 0; i < 2 + l; i++)
          box(m.ti, 1.076 - 0.016 * i, t * (0.062 + 0.03 * i), s * (d + 0.26), 0.064, 0.014, 0.026, [0, 0, t * 0.314]);
      }
    }
    block(0.66, 0, 0);
    for (const i of [-2, -1, 1, 2]) {
      const x = Math.abs(i) === 1 ? 1.071 : 0.936,
        y = Math.sign(i) * (Math.abs(i) === 1 ? 0.193 : 0.503);
      round(m.hot, x, y, 0, 0.146, 0.11, 0.58, 0.035, [0, 0, 0.25 * i]);
      screw(x, y, 0.306, 0.045);
    }
    const hose = [
      [0.901, 0.61, 0.214],
      [1.109, 0.758, 0.251],
      [1.255, 0.442, 0.073],
      [1.29, -0.53, 0.014],
      [0.868, -0.589, 0.173],
    ];
    pipe(m.steel, 0.023, hose);
    union(...hose[0], 0.049, Y, m.gold);
    union(...hose.at(-1), 0.05, Y);
    return endurance
      ? 'Canaux de ventilation du disque et ailettes sur les pistons'
      : 'Épaisseur des pistes carbone et usinage de l’étrier à six pistons';
  }
}
