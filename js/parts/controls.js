import {PI, sides, X, Y, profile, radial} from './kit.js';

// Pour les compétences, l’atelier montre le matériel utilisé par le pilote ou son équipe.
export function controls(k, id, l) {
  const {m, block, at, box, disk, ring, ball, plate, round, patch, turn, bore, loft, rod, pipe, screw, flange, union} = k,
    n = l / 5;
  if (id === 'maps' || id === 'push') {
    const push = id === 'push';
    block(0, 0, -0.483);
    disk(m.graphite, 0, 0, -0.238, 0.39, 0.273);
    bore(m.gold, 0, 0, -0.443, 0.29, 0.166, 0.216);
    flange(0, 0, -0.374, 0.338, 6, [0, PI, 0]);
    block(0, 0, 0);
    const side = [
      [0, 0.806],
      [0.796, 0.806],
      [1.04, 0.68],
      [1.39, 0.721],
      [1.524, 0.438],
      [1.158, 0.391],
      [1.026, 0.218],
      [1.018, -0.179],
      [1.291, -0.543],
      [1.496, -0.444],
      [1.341, -0.708],
      [0.994, -0.715],
      [0.771, -0.623],
      [0.508, -0.804],
      [0, -0.81],
    ];
    plate(
      m.cf,
      [0, 0, 0],
      side.concat(
        side
          .slice(1, -1)
          .reverse()
          .map(([x, y]) => [-x, y])
      ),
      0.177,
      null,
      0.034
    );
    for (const s of sides) {
      block(s * 0.357, 0, 0);
      pipe(
        m.grip,
        0.151,
        [
          [1.127 * s, 0.557, 0],
          [1.421 * s, 0.617, 0],
          [1.536 * s, 0.427, 0.011],
          [1.521 * s, 0.157, -0.025],
          [1.491 * s, -0.351, 0],
          [1.348 * s, -0.609, 0],
          [1.165 * s, -0.53, 0],
        ],
        42,
        20
      );
      ball(m.rubber, s * 1.418, 0.374, 0.066, 0.176, 0.198, 0.13);
      for (let j = 0; j < 4; j++) ball(m.rubber, s * 1.441, 0.246 - 0.165 * j, -0.083, 0.112, 0.104, 0.13);
      block(0, 0.381, -0.582);
      at(
        [s * 0.948, 0.071, -0.338],
        null,
        () => {
          plate(
            m.cf,
            [0, 0, 0],
            [
              [-0.682, -0.171],
              [0.145, -0.113],
              [0.253, -0.02],
              [0.322, 0.399],
              [0.223, 0.505],
              [-0.011, 0.362],
              [-0.112, 0.059],
              [-0.67, 0.071],
            ],
            0.071,
            null,
            0.017,
            [[0.12, 0.192, 0.076]]
          );
          screw(0.183, 0.376, 0.052, 0.043);
          screw(-0.424, -0.037, 0.052, 0.046);
        },
        [s, 1, 1]
      );
      block(0, -0.243, 0.42);
      for (let j = 0; j < 3; j++) {
        const x = s * (j === 0 ? 0.97 : 0.823),
          y = 0.561 - j * 0.256,
          r = push && j === 0 && s === 1 ? 0.107 + 0.029 * n : 0.093;
        disk(m.dark, x, y, 0.121, r + 0.025, 0.067);
        ring(m.steel, x, y, 0.153, r + 0.01, 0.011);
        disk(j === 0 ? (s === 1 ? m.red : m.blue) : j === 1 ? m.white : m.gold, x, y, 0.182, r * 0.867, 0.076);
      }
      at([s * 0.904, -0.292, 0.154], [0.073, 0, 0.387 * s], () => {
        disk(m.dark, 0, 0, 0, 0.096, 0.311, Y);
        for (let i = 0; i < 6; i++) ring(i === 2 ? m.gold : m.ti, 0, i * 0.044 - 0.117, 0, 0.102, 0.008, Y, 24);
      });
    }
    block(0, 0.367, 0.227);
    round(m.dark, 0, 0.141, 0.114, 1.311, 0.78, 0.062, 0.062);
    round(m.screen, 0, 0.137, 0.157, 1.188, 0.655, 0.017, 0.024);
    for (let i = -7; i <= 7; i++) {
      disk(m.rubber, i * 0.092, 0.652, 0.116, 0.044, 0.026);
      disk(i > 3 ? m.cyan : i >= -2 ? m.led : m.green, i * 0.092, 0.652, 0.132, 0.029, 0.017);
    }
    // Afficheur à segments, jauge de déploiement et témoins de changement de rapport.
    for (const y of [-0.098, 0.124, 0.345]) box(m.white, 0, y, 0.178, 0.182, 0.027, 0.014);
    for (const s of sides) for (const y of [0.014, 0.234]) if (s < 0 || y < 0.1) box(m.white, s * 0.108, y, 0.178, 0.027, 0.182, 0.014);
    for (const s of sides) {
      for (let i = 0; i < 4; i++) box(i === 0 ? m.cyan : m.ti, 0.372 * s, 0.226 - 0.084 * i, 0.181, 0.303 - 0.031 * i, 0.024, 0.017);
      for (let i = 0; i < 4 + l; i++) box(push ? m.green : m.cyan, (0.187 + 0.04 * i) * s, 0.341, 0.18, 0.027, 0.086, 0.016);
    }
    block(0, -0.336, 0.565);
    for (let j = -1; j <= 1; j++) {
      const x = j * 0.467,
        y = j === 0 ? -0.538 : -0.424,
        c = j === 0 ? m.gold : j < 0 ? m.red : m.blue;
      disk(m.dark, x, y, 0.13, 0.224, 0.059);
      ring(c, x, y, 0.173, 0.207, 0.014);
      radial(16 + l, (a, b, t) => box(m.white, x + a * 0.174, y + b * 0.174, 0.173, 0.039, 0.014, 0.021, [0, 0, t]));
      disk(m.graphite, x, y, 0.198, 0.123, 0.123, null, 12);
      round(c, x, y, 0.266, 0.073, 0.286, 0.07, 0.029, [0, 0, j * 0.461 + 0.515 * n]);
    }
    return push
      ? 'Commande rouge de dépassement et jauge de déploiement au volant'
      : 'Graduations et position des sélecteurs de cartographie au volant';
  }
  if (id === 'radio') {
    const a = 1.061 + 0.071 * n;
    block(0, 0.463, 0);
    const band = (u, v) => [a * Math.cos(PI * u), 1.378 * Math.sin(PI * u), v * 0.51 - 0.255];
    patch(m.cf, 48, 3, band);
    for (const v of [0, 1])
      pipe(
        m.grip,
        0.041,
        profile(39, (u) => band(u, v))
      );
    pipe(
      m.rubber,
      0.151,
      profile(29, (t) => {
        const [x, y, z] = band(0.189 + t * 0.622, 0.5);
        return [x, y - 0.122, z];
      })
    );
    for (const s of sides) {
      block(s * 0.523, 0, 0);
      at([a * s, -0.196, 0], [0, (s * PI) / 2, -0.103], () => {
        ball(m.cf, 0, 0, 0.034, 0.459, 0.6, 0.293);
        ball(m.rubber, 0, 0, -0.209, 0.416, 0.567, 0.156);
        for (const z of [-0.286, -0.334]) ring(m.grip, 0, 0, z, 0.403, 0.094);
        disk(m.dark, 0, 0, 0.313, 0.281, 0.107);
        ring(m.red, 0, 0, 0.366, 0.261, 0.017);
        disk(m.edge, 0, 0, 0.374, 0.226, 0.034);
        pipe(m.ti, 0.026, [
          [-0.376, 0, 0.126],
          [-0.366, 0.378, 0.21],
          [0, 0.656, 0.134],
          [0.386, 0.377, 0.219],
          [0.386, 0, 0.123],
        ]);
        for (const t of sides) screw(t * 0.36, 0, 0.162, 0.061);
      });
    }
    block(0, -0.228, 0.438);
    const x = -a - 0.292;
    disk(m.dark, x, -0.485, 0.227, 0.14, 0.164, X);
    pipe(m.grip, 0.047, [
      [x, -0.482, 0.245],
      [x, -0.55, 0.61],
      [-1.017, -0.678, 1.072],
      [-0.644, -0.701, 1.363],
      [-0.061, -0.679, 1.501],
    ]);
    ball(m.rubber, 0.037, -0.676, 1.508, 0.293 - 0.061 * n, 0.161, 0.157);
    return 'Profil de l’arceau du casque et bonnette du micro de l’ingénieur';
  }
  if (id === 'pitcrew') {
    block(0, 0, 0);
    at([0, 0, 0], [0, -1.62, 0], () => {
      turn(
        m.ti,
        0,
        0,
        0,
        [
          [0.272, -0.874],
          [0.37, -0.81],
          [0.389, -0.714],
          [0.389, -0.178],
          [0.443, -0.12],
          [0.437, 0.301],
          [0.281, 0.514],
          [0.227, 0.585],
        ],
        null,
        48
      );
      disk(m.dark, 0, 0, -0.802, 0.358, 0.191);
      for (let i = 0; i < 4 + l; i++) ring(m.graphite, 0, 0, -0.674 + (i * 0.503) / (3 + l), 0.392, 0.014);
      ring(m.red, 0, 0, -0.111, 0.44, 0.027);
      for (const s of sides) {
        round(m.dark, s * 0.419, 0.017, 0.063, 0.078, 0.394, 0.156, 0.036);
        for (const t of sides) screw(0.467 * s, 0.106 * t, 0.072, 0.036, [0, (s * PI) / 2, 0]);
      }
      block(0, -0.437, 0);
      plate(
        m.graphite,
        [0, 0, -0.217],
        [
          [-0.412, -0.321],
          [0.146, -0.331],
          [0.207, -0.481],
          [0.128, -0.657],
          [0.301, -1.233],
          [0.203, -1.374],
          [-0.139, -1.381],
          [-0.29, -0.594],
        ],
        0.314,
        X,
        0.033
      );
      for (let i = 0; i < 5; i++) box(m.grip, 0, -0.749 - i * 0.107, -0.246 - i * 0.026, 0.354, 0.047, 0.372);
      round(m.red, 0, -0.611, -0.023, 0.194, 0.211, 0.12, 0.038);
      union(0, -1.5, -0.443, 0.136, [PI / 2, 0, 0]);
      block(-0.493, 0, 0.532);
      disk(m.steel, 0, 0, 0.639, 0.178, 0.249, null, 12);
      disk(m.rubber, 0, 0, 0.773, 0.24, 0.051);
      bore(m.gold, 0, 0, 0.84, 0.334, 0.244, 0.326, null, 12);
      ring(m.dark, 0, 0, 0.927, 0.338, 0.023);
      ring(m.ti, 0, 0, 0.739, 0.331, 0.017);
    });
    return 'Nervures du corps pneumatique et douille de l’écrou central';
  }
  if (id === 'simu') {
    block(0, -0.487, 0);
    for (const s of sides) {
      box(m.graphite, s * 0.453, -0.628, 0, 0.093, 0.132, 3.126);
      rod(m.ti, 0.052, [s * 0.711, -0.622, -0.962], [s * 0.888, 0.616, -1.081]);
    }
    for (const z of [-1.242, 0.992]) box(m.ti, 0, -0.613, z, 1.511, 0.086, 0.118);
    block(0, 0.21, 0.478);
    loft(m.cf, [
      [-0.994, 0, -0.224, 0.359, 0.243],
      [-0.491, 0, -0.141, 0.435, 0.307],
      [0.266, 0, -0.351, 0.498, 0.175],
      [0.772, 0, -0.209, 0.519, 0.313],
      [1.201, 0, 0.036, 0.419, 0.501],
      [1.243, 0, 0.262, 0.315, 0.405],
    ]);
    for (const s of sides) {
      pipe(m.red, 0.043, [
        [s * 0.21, 0.473, 1.07],
        [s * 0.19, 0.128, 0.788],
        [s * 0.074, -0.134, 0.363],
      ]);
      pipe(m.edge, 0.064, [
        [s * 0.38, 0.41, 1.138],
        [s * 0.525, 0.064, 0.691],
        [s * 0.473, -0.135, 0.038],
        [s * 0.402, 0.121, -0.506],
      ]);
    }
    round(m.grip, 0, 0.543, 1.141, 0.471, 0.417, 0.197, 0.089);
    round(m.rubber, 0, 0.113, -0.229, 0.633, 0.424, 0.105, 0.119);
    round(m.screen, 0, 0.149, -0.167, 0.442, 0.249, 0.043);
    for (let j = -3; j <= 3; j++) disk(j < 0 ? m.green : m.led, 0.058 * j, 0.272, -0.141, 0.012, 0.021);
    block(0, 0.496, -0.52);
    for (let j = -1; j <= 1; j++) {
      const a = j * (0.42 + 0.357 * n),
        w = 1.37;
      at([(j * w * (1 + Math.cos(a))) / 2, 0.791, -1.283 + 0.5 * w * j * Math.sin(a)], [0, -a, 0], () => {
        round(m.graphite, 0, 0, 0, w, 0.922, 0.076, 0.034);
        box(m.screen, 0, 0, 0.047, w - 0.045, 0.877, 0.02);
        box(m.glass, 0, 0.229, 0.061, 1.296, 0.369, 0.008);
        box(m.grip, 0, -0.149, 0.061, 1.296, 0.397, 0.008);
        for (let i = 0; i < 8; i++) {
          const h = 0.058 + 0.036 * Math.cos((i + j) * 4);
          box(m.graphite, i * 0.16 - 0.565, 0.032 + h / 2, 0.067, 0.16, h, 0.012);
        }
        if (!j)
          for (const s of sides) {
            const c = s * 0.61;
            plate(
              m.white,
              [0, 0, 0.069],
              [
                [c, -0.33],
                [c + 0.024, -0.33],
                [0.047 * s, 0.036],
              ],
              0.006,
              null,
              0
            );
            for (let i = 0; i < 4; i++) box(m.red, s * (0.493 - 0.061 * i), -0.198 + i * 0.039, 0.071, 0.115, 0.023, 0.009);
          }
        else {
          box(m.steel, 0, -0.024, 0.071, 1.3, 0.092, 0.012);
          for (let i = 0; i < 6; i++) box(m.red, -0.595 + i * 0.217, -0.024, 0.081, 0.109, 0.092, 0.011);
        }
      });
    }
    return 'Angle des panneaux latéraux du simulateur autour du baquet';
  }
}
