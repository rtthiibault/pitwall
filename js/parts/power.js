import {PI, TAU, sides, X, Y, profile, radial} from './kit.js';

export function power(k, id, l) {
  const {m, block, at, box, disk, ring, ball, plate, round, patch, turn, bore, loft, rod, pipe, collar, screw, flange, union} = k,
    n = l / 5;
  const bank = [-0.727, 0, 0.727];
  // Soudures des tronçons et colliers de raccordement du collecteur.
  function runner(r, path) {
    const c = pipe(m.hot, r, path, 44, 20);
    for (const t of [0.09, 0.29, 0.492, 0.71, 0.955]) {
      collar(m.violet, c, t, r + 0.004, 0.058);
      collar(m.steel, c, t, r + 0.008, 0.017);
    }
    collar(m.ti, c, 0.023, r + 0.024, 0.072);
    return c;
  }
  function trumpet(x, y, z, r, h) {
    turn(
      m.al,
      x,
      y,
      z,
      [
        [r * 0.626, 0],
        [r * 0.67, h * 0.631],
        [r * 0.731, h * 0.81],
        [r * 0.829, h * 0.922],
        [r, h * 0.978],
        [r, h],
        [r * 0.915, h],
        [r * 0.76, h * 0.95],
        [r * 0.679, h * 0.822],
        [r * 0.574, h * 0.582],
        [r * 0.536, 0],
      ],
      Y
    );
    disk(m.dark, x, y + 0.01, z, r * 0.56, 0.02, Y);
    ring(m.ti, x, y + 0.09, z, r * 0.632, 0.021, Y);
  }
  if (id === 'ice') {
    block(0, -0.48, 0);
    round(m.graphite, 0, -0.459, 0, 2.52, 0.88, 0.57, 0.057, Y);
    round(m.ti, 0, -0.156, 0, 2.51, 1.04, 0.105, 0.043, Y);
    for (const x of [-1.079, -0.706, -0.346, 0, 0.346, 0.706, 1.079]) {
      box(m.ti, x, -0.444, 0, 0.054, 0.497, 0.948);
      for (const s of sides) screw(x, -0.377, s * 0.479, 0.043);
    }
    disk(m.ti, -1.27, -0.32, 0, 0.358, 0.208, X);
    bore(m.steel, -1.404, -0.32, 0, 0.266, 0.109, 0.137, X);
    flange(-1.489, -0.32, 0, 0.197, 8, [0, -PI / 2, 0]);
    for (const s of sides) {
      block(0, 0.224, s * 0.484);
      at([s * 0.06, -0.305, 0], [(s * PI) / 4, 0, 0], () => {
        round(m.ti, 0, 0.628, 0, 2.399, 0.851, 0.668, 0.067, Y);
        round(m.steel, 0, 1.01, 0, 2.48, 0.985, 0.18, 0.085, Y);
        round(m.graphite, 0, 1.188, 0, 2.392, 0.934, 0.208, 0.11, Y);
        for (const x of bank) {
          disk(m.steel, x, 0.571, 0, 0.398, 0.661, Y);
          disk(m.graphite, x, 0.758, s * 0.105, 0.351, 0.398, Y);
          disk(m.dark, x, 1.381, 0, 0.1, 0.211, Y);
          for (const j of sides) screw(x + j * 0.192, 1.466, s * 0.291, 0.036, Y);
        }
        for (const j of sides) {
          disk(m.cf, 0, 1.298, j * 0.245, 0.178 - 0.051 * n, 2.399, X);
          disk(m.al, -1.204, 1.298, j * 0.245, 0.126, 0.024, X);
        }
        pipe(
          m.rubber,
          0.036,
          bank.map((x) => [x, 1.479, 0])
        );
        disk(m.steel, 0, 1.19, 0.483 * s, 0.047, 2.127, X);
        for (const x of bank) {
          disk(m.gold, x, 1.19, 0.483 * s, 0.068, 0.084, X, 6);
          rod(m.ti, 0.043, [x, 1.19, 0.483 * s], [x, 1.082, 0.364 * s]);
          pipe(m.grip, 0.023, [
            [x, 1.459, 0],
            [x - 0.108, 1.506, 0.241 * s],
            [x - 0.093, 1.379, 0.488 * s],
            [x, 1.215, 0.493 * s],
          ]);
        }
        pipe(m.steel, 0.033, [
          [-1.064, 1.19, 0.482 * s],
          [-1.25, 1.148, 0.457 * s],
          [-1.294, 0.829, 0.341 * s],
          [-1.11, 0.714, 0.304 * s],
        ]);
        union(1.251, 1.254, 0.13, 0.086, X);
      });
      block(-0.36, -0.18, 0.881 * s);
      for (const [i, x] of bank.entries()) {
        const z = s * (1.598 - 0.189 * n);
        runner(0.129, [
          [x, 0.093, 0.897 * s],
          [x, -0.017, 1.269 * s],
          [x - 0.16, -0.211 - i * 0.152, z],
          [x - 0.58, -0.313 - i * 0.16, z],
          [-1.571, -0.492 + (0.14 - i * 0.14), s * (1.316 + i * 0.127)],
        ]);
      }
      disk(m.hot, -1.577, -0.492, s * 1.438, 0.29, 0.321, X);
      bore(m.violet, -1.837, -0.492, s * 1.438, 0.244, 0.191, 0.266, X);
    }
    block(0, 0.82, 0);
    for (const x of bank) for (const s of sides) trumpet(x, 0.422, 0.298 * s, 0.289, 0.596 + 0.121 * n);
    at([0, 1.339, 0], X, () => {
      loft(m.cf, [
        [-1.279, 0, 0, 0.233, 0.268],
        [-0.936, 0, 0.013, 0.545, 0.369],
        [-0.336, 0, 0.035, 0.583, 0.412],
        [0.856, 0, -0.03, 0.572, 0.338],
        [1.257, 0, -0.148, 0.331, 0.24],
      ]);
      bore(m.ti, 0, 0, -1.329, 0.269, 0.216, 0.127);
      round(m.edge, 0, -0.309, 0, 1.203, 0.107, 2.237);
    });
    pipe(m.red, 0.02, [
      [-1.121, 1.654, 0],
      [-0.336, 1.792, 0],
      [0.871, 1.649, 0],
      [1.182, 1.491, 0],
    ]);
    return 'Couvre-culasses des deux bancs de trois cylindres et collecteurs resserrés';
  }
  if (id === 'engine_life') {
    block(0, 0.541, 0);
    const h = 0.68 - 0.131 * n;
    turn(
      m.steel,
      0,
      0.77,
      0,
      [
        [0.338, -h],
        [0.444, -h],
        [0.464, -h + 0.055],
        [0.464, -0.248],
        [0.483, -0.22],
        [0.483, -0.028],
        [0.458, 0],
        [0.341, 0],
        [0.271, -0.018],
        [0.178, 0.026],
        [0, 0.028],
      ],
      Y
    );
    for (let i = 0; i < 3; i++) ring(i === 0 ? m.hot : m.dark, 0, 0.71 - i * 0.066, 0, 0.479, 0.013, Y);
    for (const s of sides) {
      for (const t of sides) ball(m.ti, s * 0.223, 0.759, t * 0.188, 0.131, 0.011, 0.106);
      bore(m.ti, 0, 0.353, s * 0.436, 0.121, 0.073, 0.054);
    }
    block(0.52, 0, 0);
    disk(m.ti, 0, 0.353, 0, 0.078, 0.86);
    block(0, -0.171, 0);
    const web = 0.11 + 0.038 * n;
    plate(
      m.steel,
      [0, 0, 0],
      [
        [-0.183, 0.35],
        [-web, 0.111],
        [-web, -0.416],
        [-0.264, -0.797],
        [0.264, -0.797],
        [web, -0.416],
        [web, 0.111],
        [0.182, 0.35],
      ],
      0.166
    );
    for (const s of sides)
      plate(
        m.ti,
        [0, 0, s * 0.088],
        [
          [-0.078, 0.115],
          [-0.05, -0.444],
          [-0.109, -0.602],
          [0.109, -0.602],
          [0.05, -0.444],
          [0.078, 0.115],
        ],
        0.02
      );
    bore(m.ti, 0, 0.292, 0, 0.202, 0.078, 0.216);
    bore(m.ti, 0, -0.859, 0, 0.324, 0.219, 0.248);
    bore(m.gold, 0, -0.859, 0, 0.233, 0.203, 0.262);
    block(0, -0.538, 0);
    for (const s of sides) {
      disk(m.steel, s * 0.292, -0.906, 0, 0.071, 0.29, Y);
      disk(m.graphite, s * 0.292, -1.051, 0, 0.093, 0.064, Y, 6);
    }
    return 'Jupe du piston, segments et section en I de la bielle';
  }
  if (id === 'turbo') {
    // Deux volutes à section évolutive. La veine d’air débouche tangentiellement au carter.
    function housing(hot) {
      const z = hot ? -0.756 : 0.578,
        mat = hot ? m.hot : m.steel,
        s = hot ? -1 : 1;
      block(0, 0, 0.643 * s);
      at([0, 0, z], hot ? [0, PI, -1.03, 'YXZ'] : null, () => {
        const radius = 0.198 + 0.071 * n;
        patch(
          mat,
          32,
          84,
          (u, v) => {
            const a = v * TAU,
              b = u * TAU,
              r = (0.74 + 0.28 * v) * radius;
            const rho = 0.497 + v * 0.211 + r * Math.cos(b);
            return [rho * Math.cos(a), rho * Math.sin(a), r * Math.sin(b)];
          },
          true
        );
        disk(mat, 0, 0, 0, 0.599, 0.346);
        const outlet = pipe(
          mat,
          radius,
          [
            [0.676, -0.161, 0],
            [0.707, 0.088, 0],
            [0.702, 0.491, 0],
            [0.702, 1.15, 0],
          ],
          33,
          32
        );
        collar(m.ti, outlet, 0.891, radius + 0.029, 0.059);
        disk(m.rubber, 0.702, 1.15, 0, radius * 0.92, 0.012, Y);
        bore(mat, 0.702, 1.231, 0, radius, radius * 0.897, 0.172, Y);
        ring(m.ti, 0.702, 1.302, 0, radius, 0.021, Y);
        bore(mat, 0.702, 1.253, 0, radius + 0.046, radius * 0.924, 0.087, Y);
        bore(mat, 0, 0, 0.169, 0.575, 0.369, 0.109);
        flange(0, 0, 0.239, 0.524, 9);
        turn(mat, 0, 0, 0, [
          [0.528, 0.214],
          [0.446, 0.315],
          [0.433, 0.517],
          [0.47, 0.549],
          [0.467, 0.59],
          [0.373, 0.59],
          [0.359, 0.565],
          [0.36, 0.231],
        ]);
        ring(m.ti, 0, 0, 0.523, 0.442, 0.016);
      });
    }
    housing(false);
    housing(true);
    block(0, 0, 0);
    disk(m.graphite, 0, 0, -0.056, 0.368, 0.834);
    for (const s of sides) ring(m.gold, 0, 0, 0.283 * s, 0.37, 0.025);
    union(0, 0.428, 0, 0.097, Y);
    block(0, 0, 0.153);
    disk(m.steel, 0, 0, 0, 0.068, 2.208);
    for (const s of sides) {
      at([0, 0, s === 1 ? 0.79 : -0.956], s === 1 ? null : [0, PI, 0], () => {
        disk(m.graphite, 0, 0, 0, 0.356, 0.039);
        radial(14, (c, b, a, j) => {
          patch(j % 2 ? m.ti : m.al, 9, 12, (u, v) => {
            const r = 0.073 + 0.277 * u,
              t = a + (0.731 + 0.39 * n) * v - 0.27 * u;
            return [r * Math.cos(t), r * Math.sin(t), 0.012 + v * (j % 2 ? 0.179 : 0.336) * (1 - 0.423 * u * u)];
          });
        });
        disk(m.steel, 0, 0, 0.192, 0.086, 0.339);
        disk(m.graphite, 0, 0, 0.373, 0.077, 0.049, null, 6);
      });
    }
    return 'Courbure des aubes du compresseur et section des deux volutes';
  }
  if (id === 'plenum') {
    block(0, -0.473, 0);
    round(m.graphite, 0, -0.491, 0, 2.49, 1.546, 0.159, 0.186, Y);
    for (const s of sides) {
      block(0, 0.177, s * 0.194);
      for (const x of bank) {
        trumpet(x, -0.416, s * 0.377, 0.31 + 0.032 * n, 0.514 + 0.203 * n);
        for (const j of sides) screw(x + j * 0.238, -0.405, s * 0.638, 0.043, Y);
      }
    }
    block(0, 0.783, -0.419);
    // Demi-coque en coupe pour laisser les six cornets visibles.
    patch(m.cf, 32, 24, (u, v) => {
      const r = 1.026 - 0.189 * u ** 6;
      return [(u - 0.5) * 2.442, r * Math.sin(v * 1.72) - 0.322, -r * Math.cos(v * 1.72)];
    });
    round(m.edge, 0, -0.342, -0.941, 2.482, 0.107, 0.166);
    bore(m.cf, -1.301, -0.059, -0.11, 0.426, 0.348, 0.391, X);
    ring(m.steel, -1.492, -0.059, -0.11, 0.403, 0.029, X);
    return 'Longueur et évasement des six cornets sous le plénum en coupe';
  }
  if (id === 'injection') {
    for (const s of sides) {
      block(0, 0.196, s * 0.502);
      at([0, 0, 0.419 * s], [s * 0.28, 0, 0], () => {
        disk(m.steel, 0, 0.529, 0, 0.119, 2.433, X);
        union(1.221, 0.529, 0, 0.148, X);
        for (const x of bank) {
          turn(
            m.ti,
            x,
            0.342,
            0,
            [
              [0.046, -1.01],
              [0.046, -0.916],
              [0.077, -0.865],
              [0.089, -0.526],
              [0.135, -0.471],
              [0.144, -0.189],
              [0.118, -0.134],
              [0.118, 0.211],
            ],
            Y
          );
          ring(m.copper, x, -0.526, 0, 0.081, 0.013, Y);
          ring(m.blue, x, 0.271, 0, 0.136, 0.021, Y);
          for (let i = 0; i < 3 + l; i++) ring(m.steel, x, -0.082 + i * 0.029, 0, 0.144, 0.012, Y, 24);
          round(m.dark, x, 0.105, 0.155, 0.184, 0.174, 0.196, 0.028);
          for (const t of sides) box(m.gold, x + 0.046 * t, 0.105, 0.261, 0.027, 0.09, 0.028);
        }
      });
    }
    block(-0.48, 0, 0);
    pipe(m.ti, 0.046, [
      [-1.11, 0.491, -0.57],
      [-1.46, 0.45, -0.49],
      [-1.47, 0.42, 0.49],
      [-1.108, 0.491, 0.57],
    ]);
    return 'Bagues de maintien des injecteurs sur les deux rampes haute pression';
  }
  if (id === 'exhaust' || id === 'manifolds') {
    if (id === 'manifolds') {
      for (const [i, x] of bank.entries()) {
        const h = 0.676 - 0.28 * i - 0.164 * n;
        block(0.272 * (i - 1), 0.403 * (1 - i), 0.184 * i);
        const inlet = [x - 0.411, 0.116, -0.777];
        round(m.ti, ...inlet, 0.526, 0.492, 0.084, 0.144);
        for (const s of sides) screw(inlet[0] + s * 0.182, inlet[1] + 0.151 * s, -0.72, 0.035);
        runner(0.141, [
          inlet,
          [x - 0.405, 0.126, -0.239],
          [x - 0.273, h, 0.302 + i * 0.14],
          [x + 0.153, h, 0.771],
          [0.918, h - 0.05, 0.681 + i * 0.15],
          [1.381, 0.191 - i * 0.079, 0.706 + i * 0.111],
        ]);
      }
      block(0.681, 0, 0);
      at([1.37, 0.104, 0.828], X, () => {
        turn(m.hot, 0, 0, 0, [
          [0.341, -0.171],
          [0.33, 0.047],
          [0.247, 0.317],
          [0.243, 0.597],
          [0.22, 0.597],
          [0.219, 0.298],
          [0.297, 0.03],
        ]);
        ring(m.steel, 0, 0, 0.549, 0.244, 0.033);
      });
      return 'Courbure des trois primaires et raccord au collecteur commun';
    }
    block(-0.467, 0, 0);
    at([0, 0, 0], [0, 0.696, 0], () => {
      const r = 0.394 + 0.073 * n;
      turn(m.hot, 0, 0, 0, [
        [0.268, -1.53],
        [0.34, -1.212],
        [r, 0.082],
        [r, 1.56],
        [r - 0.025, 1.56],
        [r - 0.025, 0.082],
        [0.302, -1.228],
        [0.241, -1.53],
      ]);
      for (const z of [0.054, 0.655, 1.341, 1.513]) {
        ring(m.violet, 0, 0, z, r, 0.021);
        ring(m.steel, 0, 0, z - 0.017, r, 0.009);
      }
      bore(m.ti, 0, 0, -1.478, 0.361, 0.239, 0.133);
      flange(0, 0, -1.554, 0.303, 8, [0, PI, 0]);
      block(0.512, 0.34, 0);
      patch(m.graphite, 32, 8, (u, v) => [1.18 * r * Math.cos(u * PI), 1.18 * r * Math.sin(u * PI), -1.11 + v * 1.849]);
      for (const z of [-0.857, 0.513]) {
        const lower = z > 0 ? r : 0.34 + (r - 0.34) * 0.27;
        pipe(
          m.steel,
          0.02,
          profile(49, (t) => [1.194 * r * Math.cos(t * TAU), (t > 0.5 ? lower : 1.194 * r) * Math.sin(t * TAU), z]),
          60
        );
      }
      block(0.351, -0.462, 0.236);
      runner(0.127, [
        [0.68, -0.166, -1.484],
        [0.576, -0.396, -1.07],
        [0.28, -0.603, -0.316],
        [0, -0.657, 0.582],
        [0, -0.667, 1.269],
      ]);
      bore(m.ti, 0, -0.667, 1.266, 0.136, 0.116, 0.093);
    });
    return 'Section de la sortie centrale et dégagement de la protection thermique';
  }
  if (id === 'wastegate') {
    block(0, -0.44, 0);
    disk(m.hot, 0, -0.413, 0, 0.432, 0.774, Y);
    for (const z of [-0.659, 0.659]) {
      bore(m.ti, 0, -0.391, z, 0.398, 0.267, 0.116);
      flange(0, -0.391, z + Math.sign(z) * 0.072, 0.337, 6, z < 0 ? [0, PI, 0] : null);
      bore(m.hot, 0, -0.391, z * 0.683, 0.321, 0.266, 0.402);
    }
    block(0, 0.12, 0);
    disk(m.steel, 0, 0.204, 0, 0.08, 0.712, Y);
    disk(m.steel, 0, 0.036, 0, 0.331, 0.074, Y);
    pipe(
      m.hot,
      0.047,
      profile(127, (t) => [0.232 * Math.sin(t * TAU * (4 + n)), 0.078 + 0.39 * t, 0.232 * Math.cos(t * TAU * (4 + n))]),
      151
    );
    block(0, 0.63, 0);
    disk(m.graphite, 0, 0.513, 0, 0.531, 0.117, Y);
    turn(
      m.ti,
      0,
      0,
      0,
      [
        [0.464, 0.559],
        [0.47, 0.794],
        [0.39, 0.928],
        [0.181, 1.013],
        [0, 1.023],
      ],
      Y
    );
    flange(0, 0.587, 0, 0.493, 10, Y);
    ring(m.red, 0, 0.591, 0, 0.457, 0.016, Y);
    union(0, 1.072, 0, 0.103, Y);
    return 'Pas du ressort de rappel de la soupape sous la capsule';
  }
  if (id === 'mguk' || id === 'regen') {
    const regen = id === 'regen',
      length = regen ? 0.492 : 0.791,
      count = 18;
    at([0, 0, 0], [0, regen ? -0.289 : 0.315, 0], () => {
      block(-0.66, 0, -0.39);
      bore(m.graphite, 0, 0, 0, 0.867, 0.697, length * 2);
      for (const s of sides) {
        bore(m.steel, 0, 0, s * length, 0.931, 0.686, 0.093);
        flange(0, 0, s * (length + 0.053), 0.845, 12, s < 0 ? [0, PI, 0] : null);
      }
      for (let j = 0; j < 5 + l; j++) ring(m.ti, 0, 0, length * (1 - ((j + 1) * 2) / (6 + l)), 0.876, 0.022);
      block(0.057, 0.316, 0.291);
      // Têtes de bobines en épingle, paquet de tôles et entrefer autour du rotor.
      radial(count, (x, y, a) => {
        at([0, 0, 0], [0, 0, a], () => {
          box(m.graphite, 0.57, 0, 0, 0.182, 0.123, 2 * length);
          for (const j of sides) {
            const h = length + 0.074 + 0.088 * n;
            pipe(
              m.copper,
              0.041,
              [
                [0.542, -0.076, j * (length - 0.037)],
                [0.542, -0.076, j * h],
                [0.596, 0, j * (h + 0.047)],
                [0.632, 0.078, j * h],
                [0.632, 0.078, j * (length - 0.033)],
              ],
              14,
              8
            );
          }
        });
      });
      block(0.676, 0, 0.856);
      disk(m.steel, 0, 0, 0, 0.438, 2 * length);
      radial(12, (x, y, a) => box(m.graphite, x * 0.437, y * 0.437, 0, 0.021, 0.111, 2 * length, [0, 0, a]));
      disk(m.ti, 0, 0, 0, 0.141, 2 * length + 0.94);
      for (const s of sides) {
        disk(m.graphite, 0, 0, s * (length + 0.036), 0.306, 0.092);
        bore(m.steel, 0, 0, s * (length + 0.099), 0.219, 0.136, 0.065);
      }
      block(0, 0.62, 0);
      for (const j of [-1, 0, 1]) {
        const z = j * 0.284;
        union(0, 0.924, z, 0.128, Y, m.ti);
        pipe(m.orange, 0.071, [
          [0, 0.991, z],
          [0, 1.137, z],
          [0.266, 1.266, z],
          [0.726, 1.391, z],
        ]);
      }
      if (regen) {
        block(0, 0, 0.598);
        bore(m.graphite, 0, 0, 0.903, 0.379, 0.146, 0.1);
        radial(28, (x, y, a) => box(m.al, x * 0.374, y * 0.374, 0.904, 0.078, 0.044, 0.094, [0, 0, a]));
        round(m.dark, -0.49, 0, 0.917, 0.146, 0.237, 0.194);
        pipe(m.rubber, 0.026, [
          [-0.557, 0, 0.922],
          [-0.834, 0.114, 0.839],
          [-0.924, 0.491, 0.519],
          [-0.527, 0.81, 0.21],
        ]);
      }
    });
    return regen
      ? 'Bobinages et couronne de mesure de la vitesse du rotor'
      : 'Têtes de bobines en cuivre et nervures de refroidissement du carter';
  }
  if (id === 'oil') {
    disk(m.steel, 0, 0, 0, 0.119, 3.239, X);
    for (let i = 0; i < 5; i++) {
      const x = 0.554 * (i - 2);
      block((i - 2) * 0.318, 0.038 * i, 0);
      round(i === 4 ? m.graphite : m.ti, x, 0, 0, 1.174, 0.841, 0.525, 0.182, X);
      round(m.dark, x - 0.25, 0, 0, 1.19, 0.855, 0.041, 0.19, X);
      union(x, 0.5, 0.129, 0.15, Y, i === 4 ? m.red : m.blue);
      union(x, -0.035, 0.689, 0.143, null, m.hot);
      for (const s of sides) screw(x, 0.266, s * 0.518, 0.041, [0, s > 0 ? 0 : PI, 0]);
      for (let j = 0; j < 2 + l; j++) box(m.steel, x, -0.242 + j * 0.026, 0.596, 0.365, 0.012, 0.014);
    }
    block(-0.96, 0, 0);
    disk(m.graphite, -1.53, 0, 0, 0.371, 0.167, X);
    radial(22, (x, y, a) => box(m.steel, -1.53, y * 0.389, -x * 0.389, 0.064, 0.053, 0.155, [0, PI / 2, a, 'YXZ']));
    flange(-1.628, 0, 0, 0.281, 6, [0, -PI / 2, 0]);
    return 'Nervures des étages de récupération et de mise en pression de l’huile';
  }
}
